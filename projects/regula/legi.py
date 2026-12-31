"""Regula V0.3 — DILA LEGI open-data importer and review-only differ.
Python 3.10+ standard library. No activation of rules and no legal interpretation.
"""
import argparse
import collections
import datetime as dt
import difflib
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import sys
import tarfile
import tempfile
import urllib.request
import xml.etree.ElementTree as ET

BASE = 'https://echanges.dila.gouv.fr/OPENDATA/LEGI/'
DATASET = 'https://www.data.gouv.fr/datasets/legi-codes-lois-et-reglements-consolides'
# Verified text identifiers. Routing indicates potential impact, not applicability.
SCOPES = {
    'LEGITEXT000006069565': {'name':'Code de la consommation','applications':['Credit Expert','Bank Fees Control','BA Banking Assistant']},
    'LEGITEXT000006072026': {'name':'Code monétaire et financier','applications':['Credit Expert','Bank Fees Control','Cash Control','Factor Optimizer','BA Banking Assistant']},
}
ARCHIVE_RE = re.compile(r'LEGI_(\d{8}-\d{6})\.tar\.gz\Z')
ARTICLE_RE = re.compile(r'LEGIARTI\d{12}\Z')
CID_RE = re.compile(r'LEGITEXT\d{12}\Z')
VERSION_INFINITY = '2999-01-01'
# Explicit source status observed in DILA data; retained but never selectable.
NON_SELECTABLE_STATES = {'MODIFIE_MORT_NE'}
MAX_COMPRESSED = 32 * 1024**2
MAX_EXPANDED = 256 * 1024**2
MAX_MEMBERS = 100_000
MAX_XML = 2 * 1024**2
MAX_TEXT = 100_000
MAX_DIFF_LINES = 300

def require(condition, message):
    if not condition:
        raise ValueError(message)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def digest_file(path):
    h = hashlib.sha256()
    count = 0
    with open(path,'rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''):
            count += len(chunk)
            require(count <= MAX_COMPRESSED, 'Archive compressée trop volumineuse')
            h.update(chunk)
    require(count > 0,'Archive vide')
    return h.hexdigest(), count

def date(value):
    require(isinstance(value,str) and re.fullmatch(r'\d{4}-\d{2}-\d{2}',value), 'Date ISO invalide')
    require(dt.date.fromisoformat(value).isoformat()==value,'Date invalide')
    return value

def archive_stamp(name):
    m=ARCHIVE_RE.fullmatch(name)
    require(m is not None, 'Nom de delta LEGI invalide (archive globale non admise)')
    return dt.datetime.strptime(m.group(1),'%Y%m%d-%H%M%S').isoformat()

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None

def download(name,directory):
    archive_stamp(name)
    directory=Path(directory); directory.mkdir(parents=True,exist_ok=True)
    target=directory/name
    require(not target.exists(), 'Archive déjà présente : utiliser --local ou un nouveau répertoire')
    url=BASE+name
    req=urllib.request.Request(url,headers={'User-Agent':'Regula/0.3 (LEGI open data; controlled download)'})
    opener=urllib.request.build_opener(NoRedirect())
    fd,tmp=tempfile.mkstemp(prefix='.download-',dir=directory)
    try:
        with os.fdopen(fd,'wb') as out, opener.open(req,timeout=45) as response:
            require(response.status==200 and response.geturl()==url,'Réponse HTTP inattendue')
            declared=response.headers.get('Content-Length')
            if declared is not None: require(declared.isdigit() and int(declared)<=MAX_COMPRESSED,'Archive annoncée trop volumineuse')
            size=0
            for chunk in iter(lambda:response.read(64*1024),b''):
                size+=len(chunk);require(size<=MAX_COMPRESSED,'Archive compressée trop volumineuse')
                out.write(chunk)
            require(size>0 and (declared is None or size==int(declared)),'Téléchargement incomplet')
            out.flush();os.fsync(out.fileno())
        # Publish only a completed file without overwriting existing evidence.
        os.link(tmp,target)
        return target,{'origin':'OFFICIAL_HTTPS_DOWNLOAD','downloadedOn':dt.datetime.now(dt.timezone.utc).isoformat(),'sourceUrl':url}
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def safe_path(name):
    p=PurePosixPath(name)
    require(not p.is_absolute() and '..' not in p.parts and '\\' not in name and p.parts,'Chemin archive interdit')
    return p

def xml_node(raw):
    s=raw.decode('utf-8-sig')
    require(not re.search(r'<!DOCTYPE|<!ENTITY',s,re.I),'DTD ou entité XML interdite')
    node=ET.fromstring(s)
    require(node.tag=='ARTICLE','Racine XML article inattendue')
    return node

def plain_text(node):
    # Distinguish structural breaks; ignore purely presentational tag differences.
    chunks=[]
    block={'p','br','div','li','tr','td','th','ul','ol','h1','h2','h3','table'}
    def walk(el,depth=0):
        require(depth<=100,'Imbrication XML excessive')
        if el.text:chunks.append(re.sub(r'\s+',' ',el.text))
        for child in el:
            if child.tag.lower() in block:chunks.append('\n')
            walk(child,depth+1)
            if child.tag.lower() in block:chunks.append('\n')
            if child.tail:chunks.append(re.sub(r'\s+',' ',child.tail))
    walk(node)
    lines=[' '.join(x.split()) for x in ''.join(chunks).splitlines()]
    result='\n'.join(x for x in lines if x)
    require(len(result)<=MAX_TEXT,'Article trop long')
    return result

def parse_article(raw,path,evidence,expected_cid):
    require(len(raw)<=MAX_XML,'Article XML trop volumineux')
    root=xml_node(raw)
    common=root.find('META/META_COMMUN');meta=root.find('META/META_SPEC/META_ARTICLE');context=root.find('CONTEXTE/TEXTE')
    require(common is not None and meta is not None and context is not None,'Métadonnées article absentes')
    aid=common.findtext('ID') or '';cid=context.get('cid','')
    require(ARTICLE_RE.fullmatch(aid) and aid==PurePosixPath(path).stem and common.findtext('ORIGINE')=='LEGI','Identifiant/version article invalide')
    require(cid==expected_cid and cid in SCOPES,'Périmètre du fichier incohérent')
    number=meta.findtext('NUM') or ''
    state=meta.findtext('ETAT') or ''
    start=date(meta.findtext('DATE_DEBUT'));end=date(meta.findtext('DATE_FIN'))
    selectable=state not in NON_SELECTABLE_STATES
    require(number.strip() and state.strip() and (start<end or not selectable),'Période ou métadonnées incohérentes')
    links={}
    for n in root.findall('VERSIONS/VERSION/LIEN_ART'):
        linkid=n.get('id','')
        require(ARTICLE_RE.fullmatch(linkid) and n.get('origine')=='LEGI','Lien de version non LEGI')
        entry={'id':linkid,'start':date(n.get('debut')),'end':date(n.get('fin')),'number':n.get('num',''),'state':n.get('etat','')}
        entry['documentarySelectable']=entry['state'] not in NON_SELECTABLE_STATES
        require(entry['start']<entry['end'] or not entry['documentarySelectable'],'Période du lien invalide')
        require(linkid not in links or links[linkid]==entry,'Lien de version contradictoire')
        links[linkid]=entry
    own=links.get(aid)
    require(own is not None and own['start']==start and own['end']==end and own['number']==number and own['state']==state,'Lien de version propre non concordant')
    content=root.find('BLOC_TEXTUEL/CONTENU')
    require(content is not None,'Bloc textuel absent')
    body=plain_text(content)
    require(bool(body),'Bloc textuel vide')
    references=[]
    for n in root.findall('LIENS/LIEN'):
        # Keep traceable official IDs and the exact relation type (not infer the amending act).
        ref=n.get('cidtexte','')
        if re.fullmatch(r'(?:JORFTEXT|LEGITEXT)\d{12}',ref):
            references.append({'textId':ref,'type':n.get('typelien',''),'direction':n.get('sens',''),'signatureDateRaw':n.get('datesignatexte','')})
    return {'id':aid,'cid':cid,'number':number,'state':state,'start':start,'end':end,'links':links,'body':body,
            'textDigest':sha(body.encode()),'xmlDigest':sha(raw),'archive':evidence,'path':path,'documentarySelectable':selectable,
            'references':references,'officialUrl':'https://www.legifrance.gouv.fr/codes/article_lc/'+aid}

def read_archive(path,receipt=None):
    path=Path(path);stamp=archive_stamp(path.name)
    digest,size=digest_file(path)
    evidence={'publisher':'DILA','archiveName':path.name,'archiveTimestampLabel':stamp,'archiveSha256':digest,'compressedBytes':size,
              'datasetUrl':DATASET,'declaredSourceUrl':BASE+path.name,**(receipt or {'origin':'LOCAL_FILE_UNVERIFIED'})}
    articles=[];errors=[];deletions=[];seen=set();count=0;expanded=0
    with tarfile.open(path,'r|gz') as archive:
        for member in archive:
            count+=1; expanded+=member.size
            require(count<=MAX_MEMBERS and 0<=member.size and expanded<=MAX_EXPANDED,'Limite archive décompressée dépassée')
            p=safe_path(member.name)
            canonical=str(p);require(canonical not in seen,'Chemin archive dupliqué');seen.add(canonical)
            require(member.isdir() or member.isfile(),'Entrée non régulière interdite')
            if not member.isfile():continue
            if p.name=='liste_suppression_legi.dat':
                require(member.size<=MAX_XML,'Liste de suppression trop volumineuse')
                raw=archive.extractfile(member).read()
                for line in raw.decode('utf-8-sig').splitlines():
                    matches=[c for c in SCOPES if c in line]
                    if matches:
                        deletions.append({'archiveSha256':digest,'path':line,'codeIds':matches,'status':'REVIEW_REQUIRED','legalRepealInferred':False})
                continue
            cids=[c for c in p.parts if CID_RE.fullmatch(c) and c in SCOPES]
            if not cids or not ARTICLE_RE.fullmatch(p.stem) or p.suffix!='.xml':continue
            try:
                require(len(set(cids))==1 and member.size<=MAX_XML,'Périmètre ambigu ou XML trop volumineux')
                raw=archive.extractfile(member).read()
                articles.append(parse_article(raw,canonical,evidence,cids[0]))
            except (ValueError,UnicodeError,ET.ParseError,RecursionError) as e:
                errors.append({'path':canonical,'error':str(e)[:180]})
    return {'evidence':evidence,'members':count,'expandedBytes':expanded,'articles':articles,'errors':errors,'deletions':deletions}

def semantic_key(a):
    # Link/context edits alone can be informative; any conflict is quarantined.
    return (a['cid'],a['number'],a['start'],a['end'],a['state'],a['textDigest'],json.dumps(a['links'],sort_keys=True,ensure_ascii=False))

def article_summary(a):
    return {k:a[k] for k in ('id','cid','number','start','end','state','textDigest','xmlDigest','archive','path','officialUrl','references','documentarySelectable')}

def text_diff(a,b):
    line_diff=difflib.unified_diff(a.splitlines(),b.splitlines(),fromfile='version précédente',tofile='version candidate',n=2,lineterm='')
    lines=[]
    for i,line in enumerate(line_diff):
        if i>=MAX_DIFF_LINES:return {'lines':lines,'truncated':True}
        lines.append(line[:4000])
        if len(line)>4000:
            return {'lines':lines,'truncated':True}
    return {'lines':lines,'truncated':False}

def candidate(a,previous,kind,reason,prior_id=None,conflicts=None):
    # Use a content-addressed identity rather than a mutable sequence number.
    stable=sha(json.dumps([a['id'],a['xmlDigest'],prior_id,previous['xmlDigest'] if previous else None,kind],ensure_ascii=False).encode())[:20]
    cid=a['cid']; boundary=a['start']
    return {'candidateId':'REG-CHANGE-'+stable,'status':'REVIEW_REQUIRED','kind':kind,'reason':reason,
            'article':article_summary(a),'previous':article_summary(previous) if previous else None,'previousId':prior_id,
            'effectiveDateFromLEGI':boundary,'publicationDate':None,'legalApplicabilityConfirmed':False,'activatesRule':False,
            'potentialApplications':SCOPES[cid]['applications'],'routingReason':'Périmètre de code à affiner par un référent métier',
            'diff':text_diff(previous['body'],a['body']) if previous is not None else None,
            'requirementDraft':{'id':'REG-EDB-'+stable,'status':'DRAFT','title':'Qualifier l’évolution de l’article '+a['number']+' ('+SCOPES[cid]['name']+')','acceptance':'Vérifier texte modificateur JORF, champ, dates, dispositions transitoires et exceptions ; approuver une règle versionnée par le circuit de gouvernance.'},
            'testDrafts':[{'id':'REG-TEST-'+stable+'-'+suffix,'status':'TO_SPECIFY','scenario':scenario,'expected':'À définir après validation réglementaire — aucun résultat de conformité prérempli'}
                          for suffix,scenario in [('01','Date veille de l’éventuel changement'),('02','Date de début renseignée dans LEGI'),('03','Date suivant le début'),('04','Périmètre / exceptions / dispositions transitoires'),('05','Non-régression des applications impactées')]],
            'conflictingEvidence':conflicts or []}

def analyze(batches,from_day,to_day):
    date(from_day);date(to_day);require(from_day<=to_day,'Fenêtre inversée')
    versions={};conflicts=collections.defaultdict(list);duplicates=0
    for batch in batches:
        for a in batch['articles']:
            old=versions.get(a['id'])
            if old:
                if semantic_key(old)!=semantic_key(a):
                    conflicts[a['id']].append(a)
                else: duplicates+=1
                continue
            versions[a['id']]=a
    candidates=[]; non_selectable=[]
    in_window=lambda d:from_day<=d<=to_day and d!=VERSION_INFINITY
    for aid,a in sorted(versions.items()):
        if aid in conflicts:
            if in_window(a['start']) or any(in_window(x['start']) for x in conflicts[aid]):
                candidates.append(candidate(a,None,'VERSION_CONFLICT','Même identifiant LEGI avec contenu, période ou filiation divergents ; aucune version arbitrée.',conflicts=[article_summary(x) for x in conflicts[aid]]))
            continue
        if not a['documentarySelectable']:
            non_selectable.append({'article':article_summary(a),'reason':'SOURCE_STATE_NON_SELECTABLE','legalApplicabilityConfirmed':False});continue
        if not in_window(a['start']):continue
        predecessors=[l for l in a['links'].values() if l['id']!=aid and l['end']==a['start'] and l['documentarySelectable']]
        if len(predecessors)!=1:
            kind='AMBIGUOUS_LINEAGE' if predecessors else 'NO_PREDECESSOR_LINK'
            candidates.append(candidate(a,None,kind,'Filiation non démontrée ; ne pas inférer création ou abrogation.'));continue
        link=predecessors[0];prior=link['id'];prev=versions.get(prior)
        if not prev or prior in conflicts or not prev['documentarySelectable']:
            candidates.append(candidate(a,None,'PREDECESSOR_UNAVAILABLE','Version précédente absente du delta ou conflictuelle ; comparaison bloquée.',prior));continue
        back=prev['links'].get(aid)
        if prev['cid']!=a['cid'] or prev['start']!=link['start'] or prev['end']!=a['start'] or prev['number']!=link['number'] or prev['state']!=link['state'] or not back or (back['start'],back['end'],back['number'],back['state'])!=(a['start'],a['end'],a['number'],a['state']):
            candidates.append(candidate(a,None,'LINEAGE_MISMATCH','Versions présentes mais références croisées ou dates incohérentes.',prior));continue
        kind='TEXT_CHANGED' if prev['textDigest']!=a['textDigest'] else 'TEXT_IDENTICAL_METADATA_CHANGE'
        candidates.append(candidate(a,prev,kind,'Versions référencées et contiguës dans LEGI ; interprétation juridique à qualifier.',prior))
    return {'schemaVersion':1,'notice':'Delta LEGI partiel : aucune détection exhaustive ni validation juridique. Les dates sont issues des métadonnées consolidées, pas du Journal officiel.',
            'window':{'from':from_day,'to':to_day},'batches':[{'evidence':b['evidence'],'members':b['members'],'expandedBytes':b['expandedBytes'],'articlesAccepted':len(b['articles']),'errors':b['errors'],'removalRecords':len(b['deletions'])} for b in batches],
            'counts':{'uniqueVersions':len(versions),'duplicateVersions':duplicates,'conflictingIds':len(conflicts),'candidates':len(candidates),'byKind':dict(collections.Counter(x['kind'] for x in candidates)),
                      'versionsByCode':{cid:sum(a['cid']==cid for a in versions.values()) for cid in SCOPES},'emptyScope':not versions,'nonSelectableVersions':len(non_selectable)},
            'candidates':candidates,'nonSelectableVersions':non_selectable,'removals':[d for b in batches for d in b['deletions']]}

def save_new(path,report):
    path=Path(path);path.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(prefix='.report-',dir=path.parent)
    try:
        with os.fdopen(fd,'w',encoding='utf-8') as f:
            json.dump(report,f,ensure_ascii=False,indent=2);f.write('\n');f.flush();os.fsync(f.fileno())
        os.link(tmp,path)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--download',action='append',default=[],metavar='LEGI_YYYYMMDD-HHMMSS.tar.gz')
    parser.add_argument('--local',action='append',default=[],type=Path)
    parser.add_argument('--directory',default=Path('.regula/legi'),type=Path)
    parser.add_argument('--from',dest='from_day',required=True)
    parser.add_argument('--to',dest='to_day',required=True)
    parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args()
    require(args.download or args.local,'Au moins une archive requise')
    require(len(args.download)+len(args.local)<=10,'Maximum dix deltas par analyse')
    require(len(set(args.download))==len(args.download) and len(set(args.local))==len(args.local),'Archive répétée')
    date(args.from_day);date(args.to_day);require(args.from_day<=args.to_day,'Fenêtre inversée')
    require(not args.output.exists(),'Rapport déjà présent ; choisir un nouveau chemin')
    batches=[]
    for name in args.download:
        path,receipt=download(name,args.directory);batches.append(read_archive(path,receipt))
    batches.extend(read_archive(p) for p in args.local)
    report=analyze(batches,args.from_day,args.to_day);save_new(args.output,report)
    print(json.dumps({'report':str(args.output),'counts':report['counts'],'parseErrors':sum(len(b['errors']) for b in batches),'removals':len(report['removals'])},ensure_ascii=False,indent=2))
    return 2 if any(b['errors'] for b in batches) or report['counts']['conflictingIds'] else 0

if __name__=='__main__':
    try:sys.exit(main())
    except (ValueError,OSError,tarfile.TarError,UnicodeError) as e:
        print('Regula LEGI : '+str(e),file=sys.stderr);sys.exit(1)
