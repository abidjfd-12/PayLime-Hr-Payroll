import {useMemo,useState} from 'react';
import {Building2,Users,ShieldCheck,Plus,Edit3,Layers3,Briefcase} from 'lucide-react';
import {Avatar,Button,Card,Progress,Status,Segments,Modal} from '../../components';
import {authStore} from '../../state';
import {roleDefinitions} from '../../data/roles';
import {departmentSchema} from '../../lib/shared';
import {useResourceList,resourceApi} from '../../api/resources';
import {phase2Api,usePhase2Mutation,useDepartmentTree} from '../../api/phase2';
type Department=Record<string,any>;
export default function DepartmentsPage(){
 const role=authStore(s=>s.role);
 const departmentsQuery=useResourceList('departments',{page:1,pageSize:100});
 const employeesQuery=useResourceList('employees',{page:1,pageSize:100});
 const designationsQuery=useResourceList('designations',{page:1,pageSize:100});
 const orgChartQuery=useDepartmentTree();
 const createDepartment=usePhase2Mutation((body:unknown)=>phase2Api.createDepartment(body),[['resource','departments']]);
 const updateDepartment=usePhase2Mutation((v:{id:string;body:unknown;version:number})=>phase2Api.updateDepartment(v.id,v.body,v.version),[['resource','departments']]);
 const createDesignation=usePhase2Mutation((body:unknown)=>resourceApi.create('designations',body),[['resource','designations']]);
 const departments=(departmentsQuery.data as any)?.data??[];
 const employees=(employeesQuery.data as any)?.data??[];
 const designationRows=(designationsQuery.data as any)?.data??[];
 const mappedEmployees=employees.map((e:any)=>({...e,departmentName:departments.find((d:any)=>d.id===e.departmentId)?.name??e.departmentId}));
 const nestedDepartments=(orgChartQuery.data as any)?.data??[];
 const flattenDepartments=(nodes:Department[]):Department[]=>nodes.flatMap((node:Department)=>[{...node},...flattenDepartments((node.children??[]) as Department[])]);
 const treeSource=flattenDepartments(nestedDepartments).length?flattenDepartments(nestedDepartments):departments;
 const tree=useMemo(()=>treeSource.map((d:Department)=>({...d,head:mappedEmployees.find((e:any)=>e.id===d.headEmployeeId)?.name??d.head??'',members:mappedEmployees.filter((e:any)=>e.departmentId===d.id),designations:designationRows.filter((x:any)=>x.departmentId===d.id).map((x:any)=>x.name)})),[treeSource,designationRows,employees]);
 const visibleDepartments=tree;
 const roots=visibleDepartments.filter((d:Department)=>!d.parentId);
 const [tab,setTab]=useState('Departments'),[modal,setModal]=useState<'department'|'sub'|'designation'|null>(null),[editing,setEditing]=useState<Department|null>(null),[form,setForm]=useState({name:'',head:'',parentId:''}),[designation,setDesignation]=useState(''),[feedback,setFeedback]=useState('');
 const openCreate=(kind:'department'|'sub')=>{setEditing(null);setForm({name:'',head:'',parentId:kind==='sub'?(roots[0]?.id||''):''});setModal(kind);};
 const openEdit=(d:Department)=>{setEditing(d);setForm({name:d.name,head:d.head||'',parentId:d.parentId||''});setModal('department');};
 const saveDepartment=async()=>{
  const parsed=departmentSchema.safeParse({name:form.name,headEmployeeId:mappedEmployees.find((e:any)=>e.name===form.head)?.id??null,parentId:form.parentId||null});
  if(!parsed.success){setFeedback(parsed.error.issues[0]?.message||'Enter a valid department name.');return;}
  try{
   if(editing)await updateDepartment.mutateAsync({id:editing.id,body:parsed.data,version:Number(editing.version??1)});
   else await createDepartment.mutateAsync(parsed.data);
   setModal(null);setEditing(null);setForm({name:'',head:'',parentId:''});setFeedback(editing?'Department updated through the API.':'Department created through the API.');
   await Promise.all([departmentsQuery.refetch(),employeesQuery.refetch()]);
  }catch(error){setFeedback(error instanceof Error?error.message:'Unable to save department.');}
 };
 const saveDesignation=async()=>{
  if(!designation.trim()||!editing)return;
  try{await createDesignation.mutateAsync({name:designation.trim(),departmentId:editing.id});setDesignation('');setModal(null);setFeedback('Designation added to '+editing.name+'.');await designationsQuery.refetch();}
  catch(error){setFeedback(error instanceof Error?error.message:'Unable to add designation.');}
 };
 const loading=departmentsQuery.isLoading||employeesQuery.isLoading||designationsQuery.isLoading||orgChartQuery.isLoading;
 return <div className="page"><div className="page-head"><div><small className="eyebrow">ORGANISATION STRUCTURE</small><h1>Departments & roles</h1><p>Manage departments, sub-departments, designations and reporting lines.</p></div>{role!=='Manager'&&<div className="page-actions"><Button kind="secondary" onClick={()=>openCreate('sub')}><Layers3/> Add sub-department</Button><Button onClick={()=>openCreate('department')}><Plus/> Add department</Button></div>}</div>
 {feedback&&<div className="phase-feedback" role="status">{feedback}<button onClick={()=>setFeedback('')}>Dismiss</button></div>}
 {loading&&<Card><p className="muted">Loading organisation data…</p></Card>}
 {(departmentsQuery.isError||employeesQuery.isError||designationsQuery.isError)&&<Card><p className="muted">Unable to load organisation data. <button onClick={()=>{void departmentsQuery.refetch();void employeesQuery.refetch();void designationsQuery.refetch();}}>Retry</button></p></Card>}
 <Segments items={['Departments','Organisation chart','Roles & permissions']} active={tab} onChange={setTab}/>
 {tab==='Departments'&&<><div className="department-cards">{roots.map((d:Department)=><Card key={d.id}><div className="department-icon"><Building2/></div><div className="module-head"><h3>{d.name}</h3><Status value={d.status||'Active'}/></div><b className="department-total">{d.members.length} employees</b><Progress value={Math.min(100,d.members.length/Math.max(1,mappedEmployees.length)*100)}/><div className="department-members">{d.members.slice(0,4).map((e:any)=><Avatar key={e.id} name={e.name} src={e.avatar} size={30}/>)}</div><small className="muted">Department lead · {d.head||'Not assigned'}</small><div className="department-sub-list">{visibleDepartments.filter((child:Department)=>child.parentId===d.id).map((child:Department)=><div key={child.id}><span><Layers3 size={13}/>{child.name}</span><small>{child.members.length} members</small></div>)}</div><div className="department-actions">{role!=='Manager'&&<><Button kind="secondary" onClick={()=>openEdit(d)}><Edit3/> Edit</Button><Button kind="secondary" onClick={()=>{setEditing(d);setModal('designation')}}><Briefcase/> Designation</Button></>}</div></Card>)}</div>{!roots.length&&!loading&&<Card><p className="muted">No departments have been created yet.</p></Card>}</>}
 {tab==='Organisation chart'&&<Card className="org-chart"><div className="org-node root"><Avatar name="Abid Ali"/><span><b>Abid Ali</b><small>Managing Director</small></span></div><div className="org-connector"/><div className="org-branches">{roots.map((d:Department)=><div className="org-branch" key={d.id}><div className="org-node"><Avatar name={d.head||d.name}/><span><b>{d.head||'Department lead'}</b><small>{d.name}</small><small>{d.name} team</small></span></div><div className="org-connector small"/><div className="org-team">{d.members.slice(0,3).map((e:any)=><div key={e.id}><Avatar name={e.name} src={e.avatar} size={28}/><span>{e.name}</span></div>)}</div>{visibleDepartments.filter((child:Department)=>child.parentId===d.id).map((child:Department)=><div className="org-sub-node" key={child.id}><Layers3 size={14}/><span>{child.name}</span></div>)}</div>)}</div></Card>}
 {tab==='Roles & permissions'&&<div className="roles-grid">{roleDefinitions.map(r=><Card key={r.name}><div className="module-head"><div className="department-icon"><ShieldCheck/></div><Status value="Demo role"/></div><h3>{r.name}</h3><b>{r.members} members</b><small className="muted">{r.scope}</small><div className="permission-list">{r.permissions.map(p=><span key={p}><ShieldCheck size={13}/>{p}</span>)}</div><small className="muted">Effective demo role access is controlled by the Phase 1 permission matrix.</small></Card>)}</div>}
 {modal==='department'||modal==='sub'?<Modal title={editing?'Edit department':modal==='sub'?'Add sub-department':'Add department'} onClose={()=>setModal(null)}><form className="employee-form" onSubmit={e=>{e.preventDefault();void saveDepartment();}}><label>Department name<input required minLength={2} value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Department head<select value={form.head} onChange={e=>setForm({...form,head:e.target.value})}><option value="">Not assigned</option>{mappedEmployees.map((e:any)=><option key={e.id} value={e.name}>{e.name}</option>)}</select></label><label>Parent department<select value={form.parentId} onChange={e=>setForm({...form,parentId:e.target.value})}><option value="">Top-level department</option>{roots.filter((d:Department)=>d.id!==editing?.id).map((d:Department)=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label><div className="modal-actions"><Button kind="secondary" type="button" onClick={()=>setModal(null)}>Cancel</Button><Button type="submit" disabled={createDepartment.isPending||updateDepartment.isPending}>Save department</Button></div></form></Modal>:null}
 {modal==='designation'?<Modal title={'Add designation · '+editing?.name} onClose={()=>setModal(null)}><form className="employee-form" onSubmit={e=>{e.preventDefault();void saveDesignation();}}><label>Designation<input required value={designation} onChange={e=>setDesignation(e.target.value)} placeholder="e.g. Senior Engineer"/></label><div className="permission-list">{(editing?.designations||[]).map((d:string)=><span key={d}><Briefcase size={13}/>{d}</span>)}</div><div className="modal-actions"><Button kind="secondary" type="button" onClick={()=>setModal(null)}>Cancel</Button><Button type="submit" disabled={createDesignation.isPending}>Add designation</Button></div></form></Modal>:null}
 </div>;
}
