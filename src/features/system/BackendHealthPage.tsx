import {useQuery} from '@tanstack/react-query';
import {Activity,CheckCircle2,AlertTriangle,RefreshCw,Database,Clock3} from 'lucide-react';
import {Card,Button,Status} from '../../components/ui';
import {db} from '../../server/db/database';

type HealthResult={database:'available';version:number;tables:{name:string;count:number}[];checkedAt:string};
export async function inspectLocalBackend():Promise<HealthResult>{
  await db.open();
  const tables=await Promise.all(db.tables.map(async table=>({name:table.name,count:await table.count()})));
  return {database:'available',version:db.verno,tables,checkedAt:new Date().toISOString()};
}
export default function BackendHealthPage(){
  const health=useQuery({queryKey:['paylime','system','backend-health'],queryFn:inspectLocalBackend,staleTime:15000,retry:1});
  const total=health.data?.tables.reduce((sum,table)=>sum+table.count,0)??0;
  return <div className="page">
    <div className="page-head">
      <div><small className="eyebrow">SYSTEM / DIAGNOSTICS</small><h1>Backend health</h1><p>Live status of the local PayLime demo database and its stored records.</p></div>
      <Button onClick={()=>void health.refetch()} disabled={health.isFetching}><RefreshCw size={16}/> {health.isFetching?'Checking…':'Run check'}</Button>
    </div>
    {health.isPending&&<Card><p>Checking the local database…</p></Card>}
    {health.isError&&<Card><div className="row"><AlertTriangle/><div><b>Database check failed</b><p>{health.error instanceof Error?health.error.message:'Unable to open the local database.'}</p></div></div><Button onClick={()=>void health.refetch()}>Retry</Button></Card>}
    {health.data&&<>
      <div className="stats-grid">
        <Card><div className="row"><CheckCircle2/><span>Database</span></div><h2>Available</h2><Status value="Healthy"/></Card>
        <Card><div className="row"><Database/><span>Schema version</span></div><h2>{health.data.version}</h2><small>Dexie database version</small></Card>
        <Card><div className="row"><Activity/><span>Stored records</span></div><h2>{total.toLocaleString()}</h2><small>Across {health.data.tables.length} tables</small></Card>
      </div>
      <Card><div className="page-head"><div><h2>Table status</h2><p>Record counts from the active IndexedDB database.</p></div><Status value="All checks passed"/></div>
        <div className="table-wrap"><table><thead><tr><th>Table</th><th>Records</th><th>Status</th></tr></thead><tbody>
          {health.data.tables.map(table=><tr key={table.name}><td>{table.name.replace(/_/g,' ')}</td><td>{table.count.toLocaleString()}</td><td><span className="status success">Available</span></td></tr>)}
        </tbody></table></div>
      </Card>
      <p className="muted"><Clock3 size={14}/> Last checked {new Date(health.data.checkedAt).toLocaleString()}</p>
      <p className="muted">This page checks the browser's local IndexedDB demo backend. It does not indicate connectivity to a production server or remote database.</p>
    </>}
  </div>;
}
