import type {ReactElement} from 'react';
import {Routes,Route,Navigate,useLocation,useNavigate} from 'react-router-dom';
import {Attendance,Leave} from './Phase2';
import {Payroll,Reports,Slips,Portal,System} from './Phase3';
import Styleguide from './Styleguide';
import {AppShell} from './layout/AppShell';
import {AuthPage} from './features/auth/AuthPage';
import Dashboard from './features/dashboard/Dashboard';
import PeoplePage from './features/people/PeoplePage';
import DepartmentsPage from './features/people/DepartmentsPage';
import {AuditPage,MorePage,NotificationsPage,RecruitmentPage} from './features/system/WorkspacePages';
import ApiDocsPage from './features/system/ApiDocsPage';
import BackendHealthPage from './features/system/BackendHealthPage';
import {authStore,hasPermission,employeeStore,departmentStore,attendanceStore,leaveStore,payrollStore} from './state';
import type {ModuleName,ActionName} from './state';
import {Card,Button,Status} from './components/ui';
function RequireAuth({children}:{children:ReactElement}){const authenticated=authStore(s=>s.authenticated);const location=useLocation();return authenticated?children:<Navigate to="/login" replace state={{from:location.pathname}}/>;}
function NoAccess(){const nav=useNavigate();return <div className="page"><Card className="no-access"><h2>No access</h2><p>Your current demo role does not have permission to view this module.</p><Button onClick={()=>nav('/')}>Return to dashboard</Button></Card></div>;}
function Guard({module,action='view',children}:{module:ModuleName;action?:ActionName;children:ReactElement}){const role=authStore(s=>s.role);return hasPermission(role,module,action)?children:<NoAccess/>;}
function ScopedModule({module,children}:{module:ModuleName;children:ReactElement}){
 const role=authStore(s=>s.role),user=authStore(s=>s.user),employees=employeeStore(s=>s.items),departments=departmentStore(s=>s.items),attendance=attendanceStore(s=>s.items),leave=leaveStore(s=>s.items),payroll=payrollStore(s=>s.items);
 const own=employees.find((e:any)=>e.id===user?.employeeId),department=user?.department||own?.department;
 if(role!=='Employee'&&role!=='Manager'&&!(role==='Accountant'&&module==='people'))return children;
 if(role==='Employee'&&!['attendance','leave','slips'].includes(module))return children;
 if(role==='Employee'&&module==='slips')return children;
 if(role==='Manager'&&['dashboard','reports','slips'].includes(module))return children;
 if(role==='Manager'&&!['dashboard','people','departments','attendance','leave','reports'].includes(module))return children;
 if(role==='Accountant'&&module!=='people')return children;
 let title='My records',rows:any[]=[];
 if(module==='dashboard'||module==='people'||module==='departments'||module==='reports'){title=role==='Employee'?'My workspace':department+' team';rows=module==='departments'?departments.filter((d:any)=>d.name===department):employees.filter((e:any)=>role==='Employee'?e.id===user?.employeeId:e.department===department);}
 if(module==='attendance'){title=role==='Employee'?'My attendance':'Department attendance';rows=attendance.filter((r:any)=>role==='Employee'?r.employeeId===user?.employeeId:r.department===department);}
 if(module==='leave'){title=role==='Employee'?'My leave requests':'Department leave requests';rows=leave.filter((r:any)=>role==='Employee'?r.employeeId===user?.employeeId:r.department===department);}
 if(module==='slips'){title='My salary slips';rows=payroll.filter((r:any)=>r.employeeId===user?.employeeId);}
 const headers=module==='attendance'?['Employee','Date','Status','Check in','Check out']:module==='leave'?['Employee','Request','Dates','Days','Status']:module==='slips'?['Pay period','Gross','Deductions','Net']:module==='departments'?['Department','Headcount','Department head']:['Employee','Employee ID','Department','Designation','Status'];
 return <div className="page"><div className="page-head"><div><small className="eyebrow">{role==='Employee'?'EMPLOYEE SELF SERVICE':'DEPARTMENT SCOPE'}</small><h1>{title}</h1><p>{role==='Employee'?'Only your own information is shown.':'Only your assigned department information is shown.'}</p></div><Status value={role==='Employee'?'Personal scope':'Department scope'}/></div><Card><div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r:any,i)=><tr key={r.id||i}>{module==='attendance'?<><td>{r.name}</td><td>{r.date||'Today'}</td><td>{r.status}</td><td>{r.checkIn}</td><td>{r.checkOut}</td></>:module==='leave'?<><td>{r.name}</td><td>{r.type}</td><td>{r.dates}</td><td>{r.days}</td><td>{r.status}</td></>:module==='slips'?<><td>{r.period||'Locked payroll'}</td><td>{r.gross}</td><td>{r.deduction}</td><td>{r.net}</td></>:module==='departments'?<><td>{r.name}</td><td>{employees.filter((e:any)=>e.department===r.name).length}</td><td>{r.head}</td></>:<><td>{r.name}</td><td>{r.id}</td><td>{r.department}</td><td>{r.role}</td><td>{r.status}</td></>}</tr>)}</tbody></table>{rows.length===0&&<p className="muted empty-small">{module==='slips'?'Your salary slips will appear here after payroll is locked.':'No records are available in this scope yet.'}</p>}</div></Card></div>;
}
export default function App(){return <Routes>
<Route path="/login" element={<AuthPage/>}/><Route path="/styleguide" element={<Styleguide/>}/>
<Route element={<RequireAuth><AppShell/></RequireAuth>}>
<Route index element={<Guard module="dashboard"><ScopedModule module="dashboard"><Dashboard/></ScopedModule></Guard>}/>
<Route path="people" element={<Guard module="people"><PeoplePage/></Guard>}/>
<Route path="departments" element={<Guard module="departments"><DepartmentsPage/></Guard>}/>
<Route path="attendance" element={<Guard module="attendance"><Attendance/></Guard>}/>
<Route path="leave" element={<Guard module="leave"><Leave/></Guard>}/>
<Route path="payroll" element={<Guard module="payroll"><Payroll/></Guard>}/>
<Route path="reports" element={<Guard module="reports"><ScopedModule module="reports"><Reports/></ScopedModule></Guard>}/>
<Route path="slips" element={<Guard module="slips"><ScopedModule module="slips"><Slips/></ScopedModule></Guard>}/>
<Route path="profile" element={<Guard module="dashboard"><Portal/></Guard>}/>
<Route path="settings" element={<Guard module="settings" action="edit"><System/></Guard>}/>
<Route path="backend-health" element={<Guard module="settings" action="view"><BackendHealthPage/></Guard>}/>
<Route path="more" element={<MorePage/>}/>
<Route path="recruitment" element={<Guard module="recruitment"><RecruitmentPage/></Guard>}/>
<Route path="audit" element={<Guard module="audit"><AuditPage/></Guard>}/>
<Route path="notifications" element={<Guard module="notifications"><NotificationsPage/></Guard>}/>
<Route path="api-docs" element={<ApiDocsPage/>}/>
</Route></Routes>}
