"""PORT-004 — offline Git snapshot batch, atomic import and audit journal."""
from __future__ import annotations
import hashlib
import re
import uuid
from pathlib import Path
from .store import (MAX_BYTES, SHA, Store, Invalid, Conflict, canonical, digest,
                    exact, integer, now, open_db, parse_json, parse_registry_bytes,
                    read_row, valid_id)

def git_blob(data):
    return hashlib.sha1(b'blob '+str(len(data)).encode('ascii')+b'\0'+data).hexdigest()

def bounded(path,limit):
    with path.open('rb') as f: data=f.read(limit+1)
    if len(data)>limit:raise Invalid('Fichier trop volumineux')
    return data

def plan(manifest, parent):
    if not exact(manifest,('workspaceId','expectedCurrent','entries')) or not valid_id(manifest['workspaceId']) or not integer(manifest['expectedCurrent']) or not isinstance(manifest['entries'],list) or not 1<=len(manifest['entries'])<=100:raise Invalid('Manifeste invalide')
    entries=[];previous=None;total=0
    for e in manifest['entries']:
        if not exact(e,('revision','commit','blobSha','file')) or not integer(e['revision'],1) or not all(isinstance(e[k],str) and SHA.fullmatch(e[k]) for k in ('commit','blobSha')) or not isinstance(e['file'],str) or not re.fullmatch(r'[a-zA-Z0-9_-]+\.(?:json|js)',e['file']):raise Invalid('Entrée de manifeste invalide')
        if previous is not None and e['revision']!=previous+1:raise Conflict('Séquence de source discontinue')
        p=parent/e['file']
        if p.is_symlink() or not p.is_file():raise Invalid('Source locale invalide')
        data=bounded(p,MAX_BYTES);total+=len(data)
        if total>64_000_000:raise Invalid('Lot trop volumineux')
        if git_blob(data)!=e['blobSha']:raise Invalid('Empreinte Git non conforme')
        x=parse_registry_bytes(data)
        if x['revision']!=e['revision']:raise Invalid('Révision déclarée incohérente')
        entries.append((e,x,canonical(x)));previous=e['revision']
    return entries

def sync_batch(store:Store,manifest_path):
    p=Path(manifest_path);raw=bounded(p,1_000_000)
    m=parse_json(raw)
    if not isinstance(m,dict) or not valid_id(m.get('workspaceId')):raise Invalid('Espace de manifeste invalide')
    workspace=m['workspaceId'];run=uuid.uuid4().hex;stamp=now();mh=hashlib.sha256(raw).hexdigest()
    con=open_db(store.path)
    def journal(status,before,after,count,error=None):
        con.execute('INSERT INTO sync_runs VALUES(?,?,?,?,?,?,?,?,?)',(run,workspace,mh,stamp,status,before,after,count,error))
    try:
        entries=plan(m,p.resolve().parent)
        con.execute('BEGIN IMMEDIATE')
        current=con.execute('SELECT * FROM revisions WHERE workspace_id=? ORDER BY revision DESC LIMIT 1',(workspace,)).fetchone()
        before=current['revision'] if current else 0
        cr=before;seen=read_row(current)['observedOn'] if current else None
        target=entries[-1][0]['revision']
        if target<before:raise Conflict('Source plus ancienne que la base')
        if target>before and m['expectedCurrent']!=before:raise Conflict('Révision concurrente')
        for e,x,payload in entries:
            r=e['revision'];h=digest(payload)
            if r<=before:
                old=read_row(con.execute('SELECT * FROM revisions WHERE workspace_id=? AND revision=?',(workspace,r)).fetchone())
                if old is None or old['digest']!=h:raise Conflict('Révision existante divergente')
                continue
            if r!=cr+1 or (seen is not None and x['observedOn']<seen):raise Conflict('Continuité ou date invalide')
            if cr==0:con.execute('INSERT INTO workspaces VALUES(?,?)',(workspace,stamp))
            con.execute('INSERT INTO revisions VALUES(?,?,?,?,?,?,?)',(workspace,r,x['observedOn'],e['commit'],h,payload,stamp))
            cr=r;seen=x['observedOn']
        count=cr-before;status='IMPORTED' if count else 'UNCHANGED'
        journal(status,before,cr,count);con.commit()
        return {'runId':run,'workspaceId':workspace,'status':status,'beforeRevision':before,'afterRevision':cr,'importedCount':count}
    except (Invalid,Conflict,OSError) as exc:
        con.rollback()
        # Separate transaction records failure, but never changes business revisions.
        con.execute('BEGIN IMMEDIATE')
        journal('BLOCKED',None,None,0,'CONFLICT' if isinstance(exc,Conflict) else 'INVALID_SOURCE')
        con.commit();raise
    except BaseException:
        con.rollback();raise
    finally:con.close()

def sync_history(store,workspace):
    if not valid_id(workspace):raise Invalid('Périmètre invalide')
    con=open_db(store.path,True)
    try:return [dict(r) for r in con.execute('SELECT * FROM sync_runs WHERE workspace_id=? ORDER BY started_at,id',(workspace,))]
    finally:con.close()
