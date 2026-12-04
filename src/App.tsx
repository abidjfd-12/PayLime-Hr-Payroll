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
import {authStore,hasPermission} from './state';
import type {ModuleName,ActionName} from './state';
import {Card,Button} from './components/ui';
function RequireAuth({children}:{children:ReactElement}){const authenticated=authStore(s=>s.authenticated);const location=useLocation();return authenticated?children:<Navigate to="/login" replace state={{from:location.pathname}}/>;}
function NoAccess(){const nav=useNavigate();return <div className="page"><Card className="no-access"><h2>No access</h2><p>Your current demo role does not have permission to view this module.</p><Button onClick={()=>nav('/')}>Return to dashboard</Button></Card></div>;}
function Guard({module,action='view',children}:{module:ModuleName;action?:ActionName;children:ReactElement}){const role=authStore(s=>s.role);return hasPermission(role,module,action)?children:<NoAccess/>;}
export default function App(){return <Routes>
<Route path="/login" element={<AuthPage/>}/><Route path="/styleguide" element={<Styleguide/>}/>
<Route element={<RequireAuth><AppShell/></RequireAuth>}>
<Route index element={<Guard module="dashboard"><Dashboard/></Guard>}/>
<Route path="people" element={<Guard module="people"><PeoplePage/></Guard>}/>
<Route path="departments" element={<Guard module="departments"><DepartmentsPage/></Guard>}/>
<Route path="attendance" element={<Guard module="attendance"><Attendance/></Guard>}/>
<Route path="leave" element={<Guard module="leave"><Leave/></Guard>}/>
<Route path="payroll" element={<Guard module="payroll"><Payroll/></Guard>}/>
<Route path="reports" element={<Guard module="reports"><Reports/></Guard>}/>
<Route path="slips" element={<Guard module="slips"><Slips/></Guard>}/>
<Route path="profile" element={<Guard module="dashboard"><Portal/></Guard>}/>
<Route path="settings" element={<Guard module="settings" action="edit"><System/></Guard>}/>
<Route path="more" element={<MorePage/>}/>
<Route path="recruitment" element={<Guard module="recruitment"><RecruitmentPage/></Guard>}/>
<Route path="audit" element={<Guard module="audit"><AuditPage/></Guard>}/>
<Route path="notifications" element={<Guard module="notifications"><NotificationsPage/></Guard>}/>
<Route path="api-docs" element={<ApiDocsPage/>}/>
</Route></Routes>;}