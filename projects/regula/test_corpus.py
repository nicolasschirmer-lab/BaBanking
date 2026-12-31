import copy
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import sqlite3

from corpus import Corpus,utc
from test_legi import CID,A,B,C,OLD,MID,END,LINKS,link,xml,path,create_tar
D1='2026-12-29T08:00:00Z';D2='2026-12-30T08:00:00Z';D3='2026-12-31T08:00:00Z'
NUMBER='R-DEMO'
N1='LEGI_20261229-000000.tar.gz';N2='LEGI_20261230-000000.tar.gz';N3='LEGI_20261231-000000.tar.gz'
class CorpusTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name);self.db=self.root/'corpus.sqlite3'
        self.corpus=Corpus(self.db,create=True)
    def tearDown(self):
        self.corpus.close();self.tmp.cleanup()
    def archive(self,name,items,subdir=''):
        p=self.root/subdir/name;p.parent.mkdir(parents=True,exist_ok=True)
        create_tar(p,items);return p
    def a(self,name=N1,subdir=''):
        return self.archive(name,[(path(A),xml(A,OLD,MID,'MODIFIE','<p>Fictif 100</p>'))],subdir)
    def b(self,name=N2,body='Fictif 90',subdir=''):
        return self.archive(name,[(path(B),xml(B,MID,END,'VIGUEUR','<p>'+body+'</p>'))],subdir)
    def two(self):
        self.corpus.ingest(self.a(),observed_at=D1);self.corpus.ingest(self.b(),observed_at=D2)
    def lookup(self,d=MID,known=D3):
        return self.corpus.lookup(CID,NUMBER,d,known)
    def test_empty_database(self):
        s=self.corpus.stats(D3);self.assertEqual(s['archives'],0);self.assertEqual(s['coverage'],'PARTIAL_DELTAS_ONLY')
        self.assertEqual(self.lookup()['reason'],'NO_OBSERVED_VERSION')
    def test_utc_normalization(self):
        self.assertEqual(utc('2026-12-31T09:00:00+01:00'),utc(D3))
        with self.assertRaises((ValueError,TypeError)):utc('2026-12-31')
    def test_durable_reopen(self):
        self.two();self.corpus.close();self.corpus=Corpus(self.db)
        self.assertEqual(self.corpus.stats(D3)['versionIds'],2);self.assertEqual(self.lookup()['status'],'DOCUMENTARY_MATCH')
    def test_duplicate_archive_idempotent(self):
        f=self.a();r=self.corpus.ingest(f,observed_at=D1);d=self.corpus.ingest(f,observed_at=D2)
        self.assertEqual(d['status'],'DUPLICATE');self.assertEqual(d['firstObservedAt'],r['firstObservedAt'])
        self.assertEqual(self.corpus.stats(D3)['archives'],1)
    def test_two_deltas_reconcile_predecessor(self):
        self.two();report=self.corpus.changes(MID,MID,D3)
        self.assertEqual(report['counts']['byKind'],{'TEXT_CHANGED':1});self.assertEqual(report['candidates'][0]['previous']['id'],A)
    def test_known_at_historical(self):
        self.two();r=self.lookup(known=D1)
        self.assertEqual(r['reason'],'NO_OBSERVED_VERSION')
        self.assertEqual(self.corpus.changes(MID,MID,D1)['counts']['candidates'],0)
    def test_historical_dates_and_end_exclusive(self):
        self.two();r=self.lookup('2025-12-31');self.assertEqual(r['version']['id'],A)
        r=self.lookup(MID);self.assertEqual(r['version']['id'],B)
        self.assertFalse(r['legalApplicabilityConfirmed']);self.assertFalse(r['activatesRule'])
    def test_history(self):
        self.two();r=self.corpus.history(CID,NUMBER,D3)
        self.assertEqual({g['id'] for g in r['versions']},{A,B})
        self.assertEqual(r['coverage'],'PARTIAL_DELTAS_ONLY')
    def test_deduplicate_semantically_same_version(self):
        self.corpus.ingest(self.b(N1),observed_at=D1);self.corpus.ingest(self.b(N2),observed_at=D2)
        r=self.lookup();self.assertEqual(r['status'],'DOCUMENTARY_MATCH')
        self.assertEqual(len(r['version']['variants'][0]['observations']),2)
        self.assertEqual(self.corpus.stats(D3)['versionIds'],1)
    def test_semantic_conflict_quarantine(self):
        self.corpus.ingest(self.b(N1),observed_at=D1);self.corpus.ingest(self.b(N2,'Fictif 80'),observed_at=D2)
        self.assertEqual(self.lookup()['reason'],'VERSION_CONFLICT')
        self.assertEqual(self.lookup(known=D1)['status'],'DOCUMENTARY_MATCH')
        self.assertEqual(self.corpus.stats(D3)['conflictingIds'],1)
    def test_conflict_variant_outside_requested_date(self):
        self.corpus.ingest(self.b(N1),observed_at=D1)
        altered='2026-02-01';links=link(A,OLD,altered,'MODIFIE')+link(B,altered,END,'VIGUEUR')
        self.corpus.ingest(self.archive(N2,[(path(B),xml(B,altered,END,'VIGUEUR','<p>Fictif 90</p>',links=links))]),observed_at=D2)
        self.assertEqual(self.lookup()['reason'],'VERSION_CONFLICT')
    def test_overlapping_versions(self):
        self.corpus.ingest(self.b(N1),observed_at=D1)
        links=link(C,MID,END,'VIGUEUR')
        self.corpus.ingest(self.archive(N2,[(path(C),xml(C,MID,END,'VIGUEUR','<p>Fictif autre</p>',links=links))]),observed_at=D2)
        self.assertEqual(self.lookup()['reason'],'OVERLAPPING_VERSIONS')
    def test_same_name_different_bytes_is_conflict(self):
        self.corpus.ingest(self.b(N1),observed_at=D1);e=self.corpus.ingest(self.b(N1,'Fictif 80','other'),observed_at=D2)
        self.assertTrue(e['archiveNameConflict']);self.assertEqual(self.lookup()['reason'],'ARCHIVE_NAME_CONFLICT')
        self.assertEqual(self.lookup(known=D1)['status'],'DOCUMENTARY_MATCH')
        self.assertEqual(len(self.corpus.changes(MID,MID,D3)['omittedArchives']),2)
    def test_identical_archive_different_name_rejected(self):
        p=self.a();self.corpus.ingest(p,observed_at=D1);q=p.with_name(N2);q.write_bytes(p.read_bytes())
        with self.assertRaisesRegex(ValueError,'nom différent'):self.corpus.ingest(q,observed_at=D2)
        self.assertEqual(self.corpus.stats(D3)['archives'],1)
    def test_partial_archive_explicit(self):
        p=self.archive(N1,[(path(B),xml(B,MID,END,'VIGUEUR','<p>Fictif 90</p>')),(path(A),b'<bad/>')])
        r=self.corpus.ingest(p,observed_at=D1);self.assertEqual(r['status'],'IMPORTED_PARTIAL')
        self.assertEqual(self.corpus.stats(D3)['parseErrors'],1)
        self.assertEqual(self.corpus.changes(MID,MID,D3)['counts']['byKind'],{'PREDECESSOR_UNAVAILABLE':1})
    def test_corrupt_archive_no_registration(self):
        p=self.root/N1;p.write_bytes(b'Bad archive')
        with self.assertRaises(Exception):self.corpus.ingest(p,observed_at=D1)
        self.assertEqual(self.corpus.stats(D3)['archives'],0)
    def test_transaction_rolls_back_observations(self):
        f=self.a()
        self.corpus.db.execute("CREATE TRIGGER stop_insert BEFORE INSERT ON observations BEGIN SELECT RAISE(ABORT,'test'); END;")
        with self.assertRaises(sqlite3.IntegrityError):self.corpus.ingest(f,observed_at=D1)
        self.assertEqual(self.corpus.stats(D3)['archives'],0)
    def test_clock_backwards_rejected(self):
        self.corpus.ingest(self.b(N2),observed_at=D2)
        with self.assertRaisesRegex(ValueError,'antérieure'):self.corpus.ingest(self.a(),observed_at=D1)
        self.assertEqual(self.corpus.stats(D3)['archives'],1)
    def test_verify_deep(self):
        self.two();r=self.corpus.verify(True)
        self.assertEqual(r['status'],'INTEGRITY_OK');self.assertEqual(r['observations'],2)
    def test_verify_raw_tamper(self):
        self.two();self.corpus.db.execute("UPDATE archives SET raw=x'616263' WHERE name=?",(N1,))
        with self.assertRaisesRegex(ValueError,'Intégrité archive'):self.corpus.verify()
    def test_verify_observation_tamper(self):
        self.two();self.corpus.db.execute("UPDATE observations SET semantic_digest='bogus' WHERE id=?",(B,))
        with self.assertRaisesRegex(ValueError,'Intégrité d’article'):self.lookup()
    def test_selectability_tamper_is_detected(self):
        self.two();raw=self.corpus.db.execute('SELECT article_json FROM observations WHERE id=?',(B,)).fetchone()[0]
        a=json.loads(raw);a['documentarySelectable']=False
        self.corpus.db.execute('UPDATE observations SET selectable=0,article_json=? WHERE id=?',(json.dumps(a),B))
        with self.assertRaisesRegex(ValueError,'Intégrité d’article'):self.corpus.verify()
    def test_provenance_tamper_is_detected_on_lookup(self):
        self.two();raw=self.corpus.db.execute('SELECT article_json FROM observations WHERE id=?',(B,)).fetchone()[0]
        a=json.loads(raw);a['archive']['origin']='FAKE_ORIGIN'
        self.corpus.db.execute('UPDATE observations SET article_json=? WHERE id=?',(json.dumps(a),B))
        with self.assertRaisesRegex(ValueError,'Provenance'):self.lookup()
    def test_verify_deep_metadata_tamper(self):
        self.two();self.corpus.db.execute("UPDATE archives SET members=999 WHERE name=?",(N1,))
        self.assertEqual(self.corpus.verify()['status'],'INTEGRITY_OK')
        with self.assertRaisesRegex(ValueError,'Relecture'):self.corpus.verify(True)
    def test_backup_restore_no_overwrite(self):
        self.two();p=self.root/'backup.sqlite3';r=self.corpus.backup(p)
        self.assertEqual(r['status'],'BACKUP_CREATED')
        with Corpus(p) as restored:
            self.assertEqual(restored.stats(D3)['versionIds'],2);self.assertEqual(restored.verify(True)['status'],'INTEGRITY_OK')
        with self.assertRaisesRegex(ValueError,'existante'):self.corpus.backup(p)
    def test_unknown_database_schema(self):
        p=self.root/'unknown.db';c=sqlite3.connect(p);c.execute('CREATE TABLE unrelated(a)');c.close()
        with self.assertRaisesRegex(ValueError,'schéma inconnue'):Corpus(p)
    def test_missing_database_no_silent_init(self):
        with self.assertRaisesRegex(ValueError,'Base absente'):Corpus(self.root/'missing.sqlite3')
    def test_invalid_query(self):
        self.two()
        with self.assertRaisesRegex(ValueError,'hors périmètre'):self.corpus.lookup('X',NUMBER,MID,D3)
        with self.assertRaises(ValueError):self.lookup('2026-02-30')
    def test_nonselectable_preserved_in_history_never_matched(self):
        links=link(C,MID,END,'MODIFIE_MORT_NE')
        p=self.archive(N1,[(path(C),xml(C,MID,END,'MODIFIE_MORT_NE','<p>Fictif</p>',links=links))])
        self.corpus.ingest(p,observed_at=D1)
        self.assertEqual(self.lookup()['reason'],'NO_OBSERVED_VERSION')
        self.assertFalse(self.corpus.history(CID,NUMBER,D3)['versions'][0]['variants'][0]['article']['documentarySelectable'])
        self.assertEqual(self.corpus.stats(D3)['nonSelectableObservations'],1)
        self.assertEqual(self.corpus.verify(True)['status'],'INTEGRITY_OK')
    def test_removal_record_survives_without_abrogation(self):
        p=self.archive(N1,[(path(B),xml(B,MID,END,'VIGUEUR','<p>Fictif 90</p>')),('liste_suppression_legi.dat',path(A).encode())])
        self.corpus.ingest(p,observed_at=D1);r=self.corpus.changes(MID,MID,D3)
        self.assertEqual(len(r['removals']),1);self.assertFalse(r['removals'][0]['legalRepealInferred'])

if __name__=='__main__':unittest.main()
