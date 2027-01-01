"""PORT-003 — loopback-only read API. Never expose without external TLS/auth controls."""
from __future__ import annotations
import hashlib,hmac,json,re
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from .store import Invalid,Store,valid_id,integer,parse_json
from .baseline import BaselineStore
TOKEN=re.compile(r'[A-Za-z0-9_-]{43,128}')
HASH=re.compile(r'[0-9a-f]{64}')
CLIENTS={'ba','maestro','atlas'}
def load_credentials(path):
    p=Path(path)
    if p.stat().st_mode&0o077:raise Invalid('Fichier de droits non privé')
    raw=p.read_bytes()
    if len(raw)>1_000_000:raise Invalid('Configuration trop grande')
    return validate_credentials(parse_json(raw))
def validate_credentials(entries):
    if not isinstance(entries,list) or not entries or len(entries)>500:raise Invalid('Droits invalides')
    seen=set();out=[]
    for a in entries:
        if not isinstance(a,dict) or set(a)!= {'tokenSha256','workspaceId','client'} or not isinstance(a['tokenSha256'],str) or not HASH.fullmatch(a['tokenSha256']) or a['tokenSha256'] in seen or not valid_id(a['workspaceId']) or not isinstance(a['client'],str) or a['client'] not in CLIENTS:raise Invalid('Droit invalide')
        seen.add(a['tokenSha256']);out.append((a['tokenSha256'],a['workspaceId'],a['client']))
    return tuple(out)
def authenticate(headers,credentials):
    auth=headers.get_all('Authorization',[])
    if len(auth)!=1 or not auth[0].startswith('Bearer '):return None
    token=auth[0][7:]
    if not TOKEN.fullmatch(token):return None
    digest=hashlib.sha256(token.encode('ascii')).hexdigest()
    result=None
    for key,workspace,client in credentials:
        if hmac.compare_digest(key,digest):result=(workspace,client)
    return result
def create_server(store,credentials,port=8088):
    if not isinstance(store,(Store,BaselineStore)) or not integer(port) or port>65535:raise Invalid('Configuration serveur invalide')
    # Only loopback. Reverse proxy/authenticator must be designed separately.
    rights=validate_credentials(credentials)
    class Handler(BaseHTTPRequestHandler):
        protocol_version='HTTP/1.0'
        def log_message(self,*args):pass
        def respond(self,status,payload=None,etag=None):
            data=b'' if payload is None else json.dumps(payload,ensure_ascii=False,separators=(',',':')).encode('utf-8')
            self.send_response(status)
            self.send_header('Cache-Control','private, no-store')
            self.send_header('X-Content-Type-Options','nosniff')
            self.send_header('Content-Type','application/json; charset=utf-8')
            if status==401:self.send_header('WWW-Authenticate','Bearer')
            if etag:self.send_header('ETag',etag)
            self.send_header('Content-Length',str(len(data)));self.end_headers()
            if data and self.command!='HEAD':self.wfile.write(data)
        def error(self,status,code):self.respond(status,{'schemaVersion':1,'error':code})
        def do_GET(self):
            principal=authenticate(self.headers,rights)
            if principal is None:return self.error(401,'UNAUTHENTICATED')
            workspace,_client=principal
            try:
                path=self.path
                if '?' in path or '#' in path:return self.error(400,'INVALID_PATH')
                baseline=store.baseline_metadata(workspace) if isinstance(store,BaselineStore) else None
                if isinstance(store,BaselineStore) and baseline is None:return self.error(404,'NOT_FOUND')
                if path=='/v1/revisions':
                    payload={'schemaVersion':1,'workspaceId':workspace,'revisions':store.history(workspace)}
                    if baseline is not None:payload['baseline']=baseline
                    return self.respond(200,payload)
                rev=re.fullmatch(r'/v1/revisions/([1-9][0-9]{0,15})',path)
                project=re.fullmatch(r'/v1/projects/([a-z0-9][a-z0-9-]{0,63})',path)
                if path not in ('/v1/portfolio','/v1/projects') and rev is None and project is None:return self.error(404,'NOT_FOUND')
                if rev and not integer(int(rev[1]),1):return self.error(400,'INVALID_REVISION')
                snapshot=store.get(workspace,int(rev[1]) if rev else None)
                if snapshot is None:return self.error(404,'NOT_FOUND')
                meta={k:v for k,v in snapshot.items() if k!='registry'}
                data=snapshot['registry']
                if path=='/v1/projects':
                    payload={'schemaVersion':1,**meta,'projects':[{'id':p['id'],'name':p['name'],'coverage':p['coverage'],'itemCount':len(p['items'])} for p in data['projects']]}
                elif project:
                    p=next((x for x in data['projects'] if x['id']==project[1]),None)
                    if p is None:return self.error(404,'NOT_FOUND')
                    payload={'schemaVersion':1,**meta,'project':p}
                else:payload={'schemaVersion':1,**snapshot}
                # Representation-specific ETag (project vs full portfolio vs history).
                tag='"'+hashlib.sha256(json.dumps(payload,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()+'"'
                if self.headers.get('If-None-Match')==tag:return self.respond(304,etag=tag)
                return self.respond(200,payload,tag)
            except Exception:return self.error(500,'INTERNAL_ERROR')
        def reject(self):self.error(405,'METHOD_NOT_ALLOWED')
        do_POST=do_PUT=do_PATCH=do_DELETE=do_HEAD=do_OPTIONS=reject
    return ThreadingHTTPServer(('127.0.0.1',port),Handler)
