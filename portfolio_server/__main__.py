import argparse,json,sys
from .store import Store,init_db,migrate_db,read_registry,Invalid,Conflict,REPO
from .api import create_server,load_credentials
from .sync import sync_batch,sync_history
def main():
    parser=argparse.ArgumentParser(description='Registre central PORT-004')
    parser.add_argument('--db',required=True)
    s=parser.add_subparsers(dest='cmd',required=True)
    s.add_parser('init');s.add_parser('verify');s.add_parser('migrate')
    y=s.add_parser('sync');y.add_argument('--manifest',required=True)
    j=s.add_parser('sync-history');j.add_argument('--workspace',required=True)
    i=s.add_parser('import');i.add_argument('--workspace',required=True);i.add_argument('--registry',required=True);i.add_argument('--source-commit',required=True);i.add_argument('--expected-current',type=int,required=True)
    h=s.add_parser('history');h.add_argument('--workspace',required=True)
    b=s.add_parser('backup');b.add_argument('--destination',required=True)
    a=s.add_parser('serve');a.add_argument('--credentials',required=True);a.add_argument('--port',type=int,default=8088)
    args=parser.parse_args();db=Store(args.db)
    if args.cmd=='init':init_db(args.db);result={'status':'INITIALIZED'}
    elif args.cmd=='migrate':result=migrate_db(args.db)
    elif args.cmd=='sync':result=sync_batch(db,args.manifest)
    elif args.cmd=='sync-history':result=sync_history(db,args.workspace)
    elif args.cmd=='import':result=db.import_registry(args.workspace,read_registry(args.registry),args.source_commit,args.expected_current)
    elif args.cmd=='history':result=db.history(args.workspace)
    elif args.cmd=='verify':result=db.verify()
    elif args.cmd=='backup':result=db.backup(args.destination)
    else:
        entries=load_credentials(args.credentials)
        # load_credentials returns validated tuples; recreate strict private records to start server.
        rights=[{'tokenSha256':h,'workspaceId':w,'client':c} for h,w,c in entries]
        server=create_server(db,rights,args.port)
        print('Service local uniquement : http://127.0.0.1:'+str(server.server_port),flush=True)
        try:server.serve_forever()
        except KeyboardInterrupt:pass
        finally:server.server_close()
        return
    print(json.dumps(result,ensure_ascii=False,indent=2))
if __name__=='__main__':
    try:main()
    except (Invalid,Conflict,OSError,ValueError) as e:print('Opération refusée : '+str(e),file=sys.stderr);sys.exit(1)
