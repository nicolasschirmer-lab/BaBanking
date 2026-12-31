import json
from pathlib import Path
import tempfile
import unittest
import sqlite3

from corpus import Corpus, canonical, utc, VERSION
from sync import Sync,parse_index,process_lock,EVENT,MAX_INDEX,BASE
from test_corpus import CID,A,B,OLD,MID,END,xml,path,create_tar,N1,N2,N3,D1,D2,D3

def index(*names,title='Index of /OPENDATA/LEGI'):
    return ('<html><title>'+title+'</title><body>'+''.join('<a href="'+n+'">'+n+'</a>' for n in names)+'</body></html>').encode()
class SyncTest(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.root=Path(self.temp.name);self.db=self.root/'test.sqlite3'
        self.c=Corpus(self.db,create=True);self.s=Sync(self.c)
    def tearDown(self):
        self.c.close();self.temp.cleanup()
    def discover(self,*names,when=D3):
        return self.s.discover(lambda:index(*names),now=when)
    def plan(self,limit=2,now=D3,start='2026-12-29',end='2026-12-31'):
        return self.s.plan(start,end,limit,now=now)
    def download(self,name,directory):
        p=Path(directory)/name
        if name==N1:items=[(path(A),xml(A,OLD,MID,'MODIFIE','<p>Fictif 100</p>'))]
        else:items=[(path(B),xml(B,MID,END,'VIGUEUR','<p>Fictif 90</p>'))]
        create_tar(p,items)
        return p,{'origin':'SYNTHETIC_TEST'}
    def run_sync(self,names=(N1,N2,N3),limit=2,fetcher=None,downloader=None):
        return self.s.run('2026-12-29','2026-12-31',limit,fetcher=fetcher or (lambda:index(*names)),downloader=downloader or self.download,now=D3)
    def test_parse_dedup_sorted_and_global_not_selected(self):
        m=parse_index(index(N3,N1,N1,'Freemium_legi_global_20261229-000000.tar.gz','?C=M;O=A','https://bad.example/'+N2))
        self.assertEqual([x['name'] for x in m['deltas']],[N1,N3])
        self.assertEqual(len(m['globalArchivesListed']),1)
    def test_reject_wrong_title(self):
        with self.assertRaisesRegex(ValueError,'Titre'):parse_index(index(N1,title='Access denied'))
    def test_reject_index_without_deltas(self):
        with self.assertRaisesRegex(ValueError,'Aucun delta'):parse_index(index('index.html'))
    def test_reject_invalid_date(self):
        with self.assertRaises(ValueError):parse_index(index('LEGI_20260230-000000.tar.gz'))
    def test_reject_malformed_filename(self):
        with self.assertRaises(ValueError):parse_index(index(N1,'LEGI_bad.tar.gz'))
    def test_reject_oversized_index(self):
        with self.assertRaises(ValueError):parse_index(b'a'*(MAX_INDEX+1))
    def test_discovery_persisted_reopen(self):
        r=self.discover(N1,N2);self.assertEqual(r['status'],'OK');self.assertEqual(r['visibleDeltas'],2)
        self.c.close();self.c=Corpus(self.db);self.s=Sync(self.c)
        self.assertEqual(self.plan()['selected'],[N1,N2])
    def test_no_catalog_is_blocked(self):
        r=self.plan();self.assertEqual(r['catalogStatus'],'NO_CATALOG');self.assertEqual(r['selected'],[])
    def test_error_does_not_replace_last_success(self):
        self.discover(N1,when=D2)
        r=self.s.discover(lambda: (_ for _ in ()).throw(OSError('HTTP 503')),now=D3)
        p=self.plan();self.assertEqual(r['status'],'ERROR');self.assertEqual(p['catalogStatus'],'CATALOG_ERROR')
        self.assertEqual(p['visibleDeltasTotal'],1);self.assertEqual(p['selected'],[])
    def test_error_bad_body_recorded(self):
        r=self.s.discover(lambda:b'<html>Access denied</html>',now=D3)
        self.assertEqual(r['status'],'ERROR')
    def test_stale_catalog_blocks_selection(self):
        self.discover(N1,when=D1)
        p=self.plan();self.assertEqual(p['catalogStatus'],'STALE_CATALOG');self.assertEqual(p['selected'],[])
    def test_clock_reversal(self):
        self.discover(N1,when=D3)
        self.assertEqual(self.plan(now=D2)['catalogStatus'],'CLOCK_INVALID')
        with self.assertRaisesRegex(ValueError,'antérieure'):self.discover(N2,when=D2)
    def test_source_age_warning_does_not_infer_missing_publication(self):
        self.discover('LEGI_20261201-000000.tar.gz');p=self.plan()
        self.assertEqual(p['sourceFreshness'],'LAG_WARNING');self.assertEqual(p['coverage'],'NO_VISIBLE_DELTA')
    def test_selection_limit_and_order(self):
        self.discover(N3,N2,N1);p=self.plan(limit=2)
        self.assertEqual(p['selected'],[N1,N2]);self.assertEqual(p['counts']['PENDING'],3)
        self.assertEqual(p['coverage'],'PENDING')
    def test_plan_rejects_excess_window_or_limit(self):
        with self.assertRaises(ValueError):self.plan(limit=6)
        with self.assertRaises(ValueError):self.plan(start='2025-01-01')
    def test_days_without_listed_distinguished(self):
        self.discover(N1,N3);p=self.plan()
        self.assertEqual(p['daysWithoutListedArchive'],['2026-12-30'])
        self.assertEqual(p['counts']['PENDING'],2)
    def test_incremental_run_and_idempotence(self):
        r=self.run_sync(limit=2);self.assertEqual(r['status'],'PROGRESS')
        self.assertEqual([x['name'] for x in r['attempts']],[N1,N2])
        r2=self.run_sync(limit=2);self.assertEqual(r2['status'],'COMPLETED_WINDOW');self.assertEqual([x['name'] for x in r2['attempts']],[N3])
        r3=self.run_sync();self.assertEqual(r3['status'],'NO_WORK');self.assertEqual(r3['attempts'],[])
        self.assertEqual(self.c.stats()['archives'],3)
        self.assertFalse(r3['activatesRule']);self.assertEqual(r3['eventType'],EVENT)
    def test_error_download_preserved_then_retried(self):
        calls=[]
        def fail(name,d):
            calls.append(name);raise OSError('synthetic unavailable')
        r=self.run_sync((N1,),downloader=fail);self.assertEqual(r['status'],'PARTIAL');self.assertEqual(r['attempts'][0]['status'],'ERROR')
        self.assertEqual(self.c.stats()['archives'],0)
        r=self.run_sync((N1,));self.assertEqual(r['status'],'COMPLETED_WINDOW')
        self.assertEqual(self.c.stats()['archives'],1)
    def test_catalog_failure_blocks_any_download(self):
        def bad():raise OSError('unavailable')
        def never(*args):self.fail('download called')
        r=self.run_sync(fetcher=bad,downloader=never)
        self.assertEqual(r['status'],'BLOCKED');self.assertEqual(r['attempts'],[])
        self.assertEqual(self.s.recent_runs()[0]['status'],'BLOCKED')
    def test_partial_is_not_retried_as_pending(self):
        def partial(name,d):
            p=Path(d)/name;create_tar(p,[(path(A),b'<bad/>')]);return p,{'origin':'SYNTHETIC_TEST'}
        r=self.run_sync((N1,),downloader=partial)
        self.assertEqual(r['status'],'PARTIAL');self.assertEqual(r['finalPlan']['counts']['PARTIAL'],1)
        r2=self.run_sync((N1,),downloader=lambda *_:self.fail('retry unexpectedly'))
        self.assertEqual(r2['status'],'PARTIAL');self.assertEqual(r2['attempts'],[])
    def test_disappeared_unimported_archive_alert(self):
        self.discover(N1,N2,when=D2);self.discover(N2,N3)
        p=self.plan();self.assertEqual(p['historicalUnresolved'],[N1]);self.assertEqual(p['coverage'],'HISTORICAL_GAP')
        self.assertNotIn(N1,p['selected'])
    def test_disappeared_imported_archive_not_gap(self):
        self.run_sync((N1,));self.discover(N2)
        p=self.plan();self.assertEqual(p['retiredFromIndex'],[N1]);self.assertEqual(p['historicalUnresolved'],[])
        self.assertEqual(p['importedNotInCurrentIndex'],[N1])
    def test_archive_name_conflict_reported(self):
        for i,body in enumerate(('Fictif 90','Fictif 80')):
            d=self.root/str(i);d.mkdir();p=d/N2;create_tar(p,[(path(B),xml(B,MID,END,'VIGUEUR','<p>'+body+'</p>'))])
            self.c.ingest(p)
        self.discover(N2);p=self.plan()
        self.assertEqual(p['counts']['CONFLICT'],1);self.assertEqual(p['selected'],[]);self.assertEqual(p['coverage'],'REVIEW_REQUIRED')
    def test_catalog_tamper_detected(self):
        r=self.discover(N1);self.c.db.execute("UPDATE catalog_attempts SET raw=x'616263' WHERE id=?",(r['catalogAttemptId'],))
        with self.assertRaisesRegex(ValueError,'Empreinte'):self.plan()
    def test_manifest_tamper_detected(self):
        r=self.discover(N1);self.c.db.execute("UPDATE catalog_attempts SET manifest_json='{}' WHERE id=?",(r['catalogAttemptId'],))
        with self.assertRaisesRegex(ValueError,'Manifeste'):self.s.verify()
    def test_lock_excludes_concurrent_run(self):
        with process_lock(self.db):
            with self.assertRaisesRegex(ValueError,'déjà en cours'):self.run_sync()
    def test_interrupted_run_reconciles(self):
        self.discover(N1)
        rid='demo-interrupt';t=utc(D3);cat=self.plan()['catalogAttemptId']
        prior={'runId':rid,'catalogAttemptId':cat,'startedAt':t,'status':'RUNNING','activatesRule':False}
        self.c.db.execute('INSERT INTO sync_runs VALUES(?,?,?,?,?,?,?)',(rid,cat,t,None,'RUNNING',canonical({'from':'2026-12-29','to':'2026-12-31','limit':2}),canonical(prior)))
        self.run_sync((N1,));rows=self.s.recent_runs()
        self.assertEqual(next(x for x in rows if x['runId']==rid)['status'],'INTERRUPTED')
        self.assertEqual(self.s.verify()['status'],'INTEGRITY_OK')
    def test_integrity_backup_restores_catalog_and_runs(self):
        self.run_sync((N1,N2))
        p=self.root/'backup.sqlite3';self.c.backup(p)
        with Corpus(p) as restored:
            r=Sync(restored).verify(True);self.assertEqual(r['syncRuns'],1);self.assertEqual(r['catalogAttempts'],1);self.assertEqual(r['corpus']['observations'],2)
    def test_migration_explicit_preserves_data(self):
        other=self.root/'old.sqlite3'
        with Corpus(other,create=True) as db:
            f,_=self.download(N1,self.root);db.ingest(f)
            db.db.executescript('DROP TABLE sync_runs; DROP TABLE catalog_attempts; PRAGMA user_version=1;')
        with self.assertRaisesRegex(ValueError,'schéma inconnue'):Corpus(other)
        with Corpus(other,migrate=True) as db:
            self.assertEqual(db.db.execute('PRAGMA user_version').fetchone()[0],VERSION)
            self.assertEqual(db.stats()['versionIds'],1);self.assertEqual(Sync(db).verify(True)['catalogAttempts'],0)
    def test_run_journal_tamper_detected(self):
        r=self.run_sync((N1,));self.c.db.execute("UPDATE sync_runs SET status='FAKE' WHERE run_id=?",(r['runId'],))
        with self.assertRaisesRegex(ValueError,'Journal'):self.s.verify()

if __name__=='__main__':unittest.main()
