import copy
import io
import json
from pathlib import Path
import tarfile
import tempfile
import unittest
from unittest.mock import patch
from xml.sax.saxutils import escape

from legi import (SCOPES, archive_stamp, analyze, date, parse_article, plain_text,
                  read_archive, save_new, safe_path, sha, xml_node, download)
CID='LEGITEXT000006069565'
A='LEGIARTI999999999991'
B='LEGIARTI999999999992'
C='LEGIARTI999999999993'
OLD='2025-01-01'; MID='2026-01-01'; END='2999-01-01'
EVIDENCE={'archiveName':'LEGI_20260101-000000.tar.gz','archiveSha256':'a'*64,'publisher':'DILA','origin':'SYNTHETIC_TEST'}
def link(id,start,end,state,number='R-DEMO'):
    return f'<VERSION etat="{state}"><LIEN_ART id="{id}" origine="LEGI" debut="{start}" fin="{end}" etat="{state}" num="{number}"/></VERSION>'
LINKS=link(A,OLD,MID,'MODIFIE')+link(B,MID,END,'VIGUEUR')
def xml(aid,start,end,state,body,links=LINKS,cid=CID,number='R-DEMO'):
    return (f'<ARTICLE><META><META_COMMUN><ID>{aid}</ID><ORIGINE>LEGI</ORIGINE></META_COMMUN>'
            f'<META_SPEC><META_ARTICLE><NUM>{number}</NUM><ETAT>{state}</ETAT><DATE_DEBUT>{start}</DATE_DEBUT><DATE_FIN>{end}</DATE_FIN></META_ARTICLE></META_SPEC>'
            f'</META><CONTEXTE><TEXTE cid="{cid}"/></CONTEXTE><VERSIONS>{links}</VERSIONS><BLOC_TEXTUEL><CONTENU>{body}</CONTENU></BLOC_TEXTUEL></ARTICLE>').encode()
def path(id,cid=CID):return f'20260101-000000/legi/global/{cid}/article/{id}.xml'
def pair():
    return [parse_article(xml(A,OLD,MID,'MODIFIE','<p>Fictif : limite de 100.</p>'),path(A),EVIDENCE,CID),
            parse_article(xml(B,MID,END,'VIGUEUR','<p>Fictif : limite de 90.</p>'),path(B),EVIDENCE,CID)]
def batch(articles):return {'evidence':EVIDENCE,'members':len(articles),'expandedBytes':5,'articles':articles,'errors':[],'deletions':[]}
def run(articles,old='2026-01-01',new='2026-12-31'):return analyze([batch(articles)],old,new)
def create_tar(p,items):
    with tarfile.open(p,'w:gz') as t:
        for name,value in items:
            info=tarfile.TarInfo(name)
            if value is None:
                info.type=tarfile.SYMTYPE;info.linkname='/etc/passwd';t.addfile(info)
            else:
                info.size=len(value);t.addfile(info,io.BytesIO(value))

class LegiTest(unittest.TestCase):
    def test_archive_stamp(self):
        self.assertEqual(archive_stamp('LEGI_20261120-222218.tar.gz'),'2026-11-20T22:22:18')
        for s in ['../LEGI_20261120-222218.tar.gz','Freemium_legi_global_20261108-140000.tar.gz','LEGI_20260230-000000.tar.gz']:
            with self.assertRaises(ValueError): archive_stamp(s)
    def test_valid_date(self):
        self.assertEqual(date(MID),MID)
        with self.assertRaises(ValueError):date('2026-02-30')
    def test_article_provenance(self):
        a,b=pair();self.assertEqual(a['id'],A);self.assertEqual(a['cid'],CID)
        self.assertEqual(a['textDigest'],sha(a['body'].encode()));self.assertTrue(a['officialUrl'].endswith(A))
    def test_differential(self):
        c=run(pair())['candidates'][0]
        self.assertEqual(c['kind'],'TEXT_CHANGED');self.assertEqual(c['previousId'],A)
        self.assertTrue(any('100' in l for l in c['diff']['lines']))
        self.assertTrue(any('90' in l for l in c['diff']['lines']))
    def test_no_activation(self):
        c=run(pair())['candidates'][0]
        self.assertFalse(c['activatesRule']);self.assertFalse(c['legalApplicabilityConfirmed'])
        self.assertIsNone(c['publicationDate']);self.assertEqual(c['status'],'REVIEW_REQUIRED')
        self.assertEqual(len(c['testDrafts']),5);self.assertTrue(all(t['status']=='TO_SPECIFY' for t in c['testDrafts']))
    def test_version_missing(self):
        c=run(pair()[1:])['candidates'][0]
        self.assertEqual(c['kind'],'PREDECESSOR_UNAVAILABLE');self.assertIsNone(c['diff'])
    def test_no_predecessor(self):
        a,b=pair();b['links'].pop(A);c=run([a,b])['candidates'][0]
        self.assertEqual(c['kind'],'NO_PREDECESSOR_LINK')
    def test_ambiguous_lineage(self):
        a,b=pair();b['links'][C]={**b['links'][A],'id':C}
        self.assertEqual(run([a,b])['candidates'][0]['kind'],'AMBIGUOUS_LINEAGE')
    def test_no_cross_reference(self):
        a,b=pair();a['links'].pop(B)
        self.assertEqual(run([a,b])['candidates'][0]['kind'],'LINEAGE_MISMATCH')
    def test_predecessor_metadata_mismatch(self):
        a,b=pair();a['state']='DEMO'
        self.assertEqual(run([a,b])['candidates'][0]['kind'],'LINEAGE_MISMATCH')
    def test_same_text(self):
        a,b=pair();b['body']=a['body'];b['textDigest']=a['textDigest']
        self.assertEqual(run([a,b])['candidates'][0]['kind'],'TEXT_IDENTICAL_METADATA_CHANGE')
    def test_format_normalization(self):
        p=pair()[0];q=parse_article(xml(A,OLD,MID,'MODIFIE','<p>Fictif :\n <b>limite de</b> 100.</p>'),path(A),EVIDENCE,CID)
        self.assertEqual(p['textDigest'],q['textDigest'])
    def test_duplicate_version(self):
        a,b=pair();r=run([a,b,copy.deepcopy(b)]);self.assertEqual(r['counts']['duplicateVersions'],1);self.assertEqual(r['counts']['candidates'],1)
    def test_conflict_quarantine(self):
        a,b=pair();q=copy.deepcopy(b);q['body']='Autre';q['textDigest']=sha(q['body'].encode())
        r=run([a,b,q]);c=r['candidates'][0]
        self.assertEqual(c['kind'],'VERSION_CONFLICT');self.assertIsNone(c['diff']);self.assertEqual(r['counts']['conflictingIds'],1)
    def test_date_window(self):
        self.assertEqual(run(pair(),'2026-01-02','2026-12-31')['counts']['candidates'],0)
        self.assertEqual(run(pair(),MID,MID)['counts']['candidates'],1)
    def test_xml_entity_rejected(self):
        with self.assertRaisesRegex(ValueError,'DTD'): xml_node(b'<!DOCTYPE ARTICLE [<!ENTITY x SYSTEM "file:///etc/passwd">]><ARTICLE>&x;</ARTICLE>')
    def test_scope_and_id_rejected(self):
        with self.assertRaises(ValueError):parse_article(xml(A,OLD,MID,'MODIFIE','<p>x</p>'),path(B),EVIDENCE,CID)
        with self.assertRaises(ValueError):parse_article(xml(A,OLD,MID,'MODIFIE','<p>x</p>',cid='LEGITEXT000006072026'),path(A),EVIDENCE,CID)
    def test_self_link_rejected(self):
        with self.assertRaisesRegex(ValueError,'non concordant'):parse_article(xml(A,OLD,MID,'MODIFIE','<p>x</p>',links=link(B,MID,END,'VIGUEUR')),path(A),EVIDENCE,CID)
    def test_traversal_rejected(self):
        for p in ['../a','a/../../b','/a','a\\b']:
            with self.assertRaises(ValueError):safe_path(p)
    def test_tar_end_to_end_and_deletion_not_repeal(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'LEGI_20260101-000000.tar.gz'
            create_tar(p,[(path(A),xml(A,OLD,MID,'MODIFIE','<p>100</p>')),(path(B),xml(B,MID,END,'VIGUEUR','<p>90</p>')),
                          ('liste_suppression_legi.dat',path(A).encode())])
            b=read_archive(p);self.assertEqual(len(b['articles']),2);self.assertEqual(len(b['errors']),0)
            r=analyze([b],MID,MID);self.assertEqual(r['counts']['candidates'],1)
            self.assertFalse(r['removals'][0]['legalRepealInferred']);self.assertEqual(b['evidence']['origin'],'LOCAL_FILE_UNVERIFIED')
    def test_invalid_selected_article_is_reported(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'LEGI_20260101-000000.tar.gz';create_tar(p,[(path(A),b'<bad/>')])
            b=read_archive(p);self.assertEqual(len(b['articles']),0);self.assertEqual(len(b['errors']),1)
    def test_symlink_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'LEGI_20260101-000000.tar.gz';create_tar(p,[('symbolic',None)])
            with self.assertRaisesRegex(ValueError,'non régulière'):read_archive(p)
    def test_duplicate_path_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'LEGI_20260101-000000.tar.gz';create_tar(p,[('same',b'a'),('same',b'b')])
            with self.assertRaisesRegex(ValueError,'dupliqué'):read_archive(p)
    def test_report_no_overwrite(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'report.json';save_new(p,{'x':1})
            with self.assertRaises(FileExistsError):save_new(p,{'x':2})
            self.assertEqual(json.loads(p.read_text()),{'x':1})
    def test_empty_scope_explicit(self):
        r=run([]);self.assertTrue(r['counts']['emptyScope'])
        self.assertTrue(all(v==0 for v in r['counts']['versionsByCode'].values()))
        self.assertIn('partiel',r['notice'])
    def test_expanded_size_limit(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'LEGI_20260101-000000.tar.gz';create_tar(p,[('file',b'12345')])
            with patch('legi.MAX_EXPANDED',4):
                with self.assertRaisesRegex(ValueError,'décompressée'):read_archive(p)
    def test_nonselectable_reversed_source_state(self):
        mort=link(C,'2026-03-01','2026-02-01','MODIFIE_MORT_NE')
        a=parse_article(xml(C,'2026-03-01','2026-02-01','MODIFIE_MORT_NE','<p>Fictif</p>',links=mort),path(C),EVIDENCE,CID)
        self.assertFalse(a['documentarySelectable'])
        r=run([a]);self.assertEqual(r['counts']['nonSelectableVersions'],1);self.assertEqual(r['counts']['candidates'],0)
    def test_nonselectable_link_does_not_discard_valid_version(self):
        mort=link(C,'2026-03-01','2026-02-01','MODIFIE_MORT_NE')
        a=parse_article(xml(A,OLD,MID,'MODIFIE','<p>100</p>',links=LINKS+mort),path(A),EVIDENCE,CID)
        b=parse_article(xml(B,MID,END,'VIGUEUR','<p>90</p>',links=LINKS+mort),path(B),EVIDENCE,CID)
        self.assertTrue(a['documentarySelectable']);self.assertFalse(a['links'][C]['documentarySelectable'])
        self.assertEqual(run([a,b])['candidates'][0]['kind'],'TEXT_CHANGED')
    def test_reversed_unknown_source_state_rejected(self):
        other=link(C,'2026-03-01','2026-02-01','UNKNOWN')
        with self.assertRaisesRegex(ValueError,'Période'):parse_article(xml(C,'2026-03-01','2026-02-01','UNKNOWN','<p>x</p>',links=other),path(C),EVIDENCE,CID)
    def test_candidate_id_stable(self):
        self.assertEqual(run(pair())['candidates'][0]['candidateId'],run(pair())['candidates'][0]['candidateId'])
    def test_download_rejects_existing_file(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'LEGI_20260101-000000.tar.gz';p.write_bytes(b'old')
            with self.assertRaisesRegex(ValueError,'déjà présente'):download(p.name,d)
            self.assertEqual(p.read_bytes(),b'old')

if __name__=='__main__':unittest.main()
