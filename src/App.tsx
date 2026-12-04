import {Routes,Route} from 'react-router-dom';
import {Plus} from 'lucide-react';
import {Attendance,Leave} from './Phase2';
import {Payroll,Reports,Slips,Portal,System} from './Phase3';
import Styleguide from './Styleguide';
import {AppShell} from './layout/AppShell';
import {AuthPage} from './features/auth/AuthPage';
import {Button,Card,Empty} from './components';
import Dashboard from './features/dashboard/Dashboard';
import PeoplePage from './features/people/PeoplePage';
import DepartmentsPage from './features/people/DepartmentsPage';

const links=[['Dashboard','/'],['People','/people'],['Attendance','/attendance'],['Leave','/leave'],['Payroll','/payroll'],['Reports','/reports']];
const roles=['Admin','HR','Manager','Accountant','Employee'];

function Module({title}:{title:string}){return <div className="page"><div className="page-head"><div><small className="eyebrow">PAYLIME WORKSPACE</small><h1>{title}</h1><p>Manage your organisation’s {title.toLowerCase()}.</p></div><Button><Plus/> Create new</Button></div><Card><Empty title="Your workspace is ready"/></Card></div>}

export default function App(){return <Routes><Route path="/login" element={<AuthPage/>}/><Route path="/styleguide" element={<Styleguide/>}/><Route element={<AppShell/>}><Route index element={<Dashboard/>}/><Route path="people" element={<PeoplePage/>}/><Route path="departments" element={<DepartmentsPage/>}/><Route path="attendance" element={<Attendance/>}/><Route path="leave" element={<Leave/>}/><Route path="payroll" element={<Payroll/>}/><Route path="reports" element={<Reports/>}/><Route path="slips" element={<Slips/>}/><Route path="profile" element={<Portal/>}/><Route path="settings" element={<System/>}/>{['more','recruitment','audit','notifications'].map(x=><Route key={x} path={x} element={<Module title={x.replace(/-/g,' ')}/>}/> )}</Route></Routes>}
