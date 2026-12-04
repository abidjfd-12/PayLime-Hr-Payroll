import {Routes,Route} from 'react-router-dom';
import {Attendance,Leave} from './Phase2';
import {Payroll,Reports,Slips,Portal,System} from './Phase3';
import Styleguide from './Styleguide';
import {AppShell} from './layout/AppShell';
import {AuthPage} from './features/auth/AuthPage';
import Dashboard from './features/dashboard/Dashboard';
import PeoplePage from './features/people/PeoplePage';
import DepartmentsPage from './features/people/DepartmentsPage';
import {AuditPage,MorePage,NotificationsPage,RecruitmentPage} from './features/system/WorkspacePages';

export default function App(){return <Routes>
<Route path="/login" element={<AuthPage/>}/><Route path="/styleguide" element={<Styleguide/>}/>
<Route element={<AppShell/>}>
<Route index element={<Dashboard/>}/><Route path="people" element={<PeoplePage/>}/><Route path="departments" element={<DepartmentsPage/>}/>
<Route path="attendance" element={<Attendance/>}/><Route path="leave" element={<Leave/>}/><Route path="payroll" element={<Payroll/>}/>
<Route path="reports" element={<Reports/>}/><Route path="slips" element={<Slips/>}/><Route path="profile" element={<Portal/>}/>
<Route path="settings" element={<System/>}/><Route path="more" element={<MorePage/>}/><Route path="recruitment" element={<RecruitmentPage/>}/>
<Route path="audit" element={<AuditPage/>}/><Route path="notifications" element={<NotificationsPage/>}/>
</Route></Routes>}
