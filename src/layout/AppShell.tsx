import {useEffect,useState} from 'react';
import {NavLink,Outlet} from 'react-router-dom';
import {Bell,Settings,ChevronDown,MoreHorizontal,Home,Users,CalendarCheck,CalendarDays,Wallet,ChartNoAxesCombined,Sun,Moon,LogOut,UserCircle,FileText} from 'lucide-react';
import {Avatar} from '../components/ui';
const links=[['Dashboard','/'],['People','/people'],['Attendance','/attendance'],['Leave','/leave'],['Payroll','/payroll'],['Reports','/reports']];
const roles=['Admin','HR','Manager','Accountant','Employee'];
export function AppShell(){
 const [role,setRole]=useState('Admin'),[overflowOpen,setOverflowOpen]=useState(false),[userOpen,setUserOpen]=useState(false);
 const [light,setLight]=useState(()=>typeof window!=='undefined'&&window.localStorage.getItem('paylime-theme')==='light');
 useEffect(()=>{window.localStorage.setItem('paylime-theme',light?'light':'dark');},[light]);
 const mobile=role==='Employee'?[['Home','/'],['Attendance','/attendance'],['Leave','/leave'],['Slips','/slips'],['Profile','/profile']]:role==='Accountant'?[['Home','/'],['Payroll','/payroll'],['Reports','/reports'],['People','/people'],['More','/more']]:role==='Manager'?[['Home','/'],['People','/people'],['Attendance','/attendance'],['Leave','/leave'],['More','/more']]:[['Home','/'],['People','/people'],['Attendance','/attendance'],['Payroll','/payroll'],['More','/more']];
 const iconFor=(n:string)=>n==='Home'?<Home/>:n==='People'?<Users/>:n==='Attendance'?<CalendarCheck/>:n==='Leave'?<CalendarDays/>:n==='Payroll'?<Wallet/>:n==='Reports'?<ChartNoAxesCombined/>:n==='Slips'?<FileText/>:n==='Profile'?<UserCircle/>:<MoreHorizontal/>;
 return <div className={'app '+(light?'light':'')}>
  <header className="topbar">
   <NavLink to="/" className="brand"><i>P</i><b>paylime</b></NavLink>
   <nav aria-label="Main navigation">{links.map(([n,p])=><NavLink end={p==='/'} to={p} key={p}>{n}</NavLink>)}<div className="nav-extra"><button aria-label="More navigation" aria-expanded={overflowOpen} onClick={()=>{setOverflowOpen(!overflowOpen);setUserOpen(false)}}><MoreHorizontal/></button>{overflowOpen&&<div className="dropdown"><NavLink to="/departments" onClick={()=>setOverflowOpen(false)}>Departments</NavLink><NavLink to="/recruitment" onClick={()=>setOverflowOpen(false)}>Recruitment</NavLink><NavLink to="/settings" onClick={()=>setOverflowOpen(false)}>Settings</NavLink><NavLink to="/audit" onClick={()=>setOverflowOpen(false)}>Audit log</NavLink></div>}</div></nav>
   <div className="actions"><NavLink className="icon" aria-label="Notifications" to="/notifications"><Bell/></NavLink><NavLink className="icon" aria-label="Settings" to="/settings"><Settings/></NavLink><button className="user" aria-expanded={userOpen} onClick={()=>{setUserOpen(!userOpen);setOverflowOpen(false)}}><Avatar name="Abid Ali" size={28}/> {role}<ChevronDown size={14}/></button>{userOpen&&<div className="userdrop"><small>Preview role</small>{roles.map(r=><button key={r} onClick={()=>{setRole(r);setUserOpen(false)}}>{r}{r===role?' ✓':''}</button>)}<hr/><button onClick={()=>setLight(!light)}>{light?<Moon/>:<Sun/>} {light?'Switch to dark':'Switch to light'} theme</button><NavLink to="/login"><LogOut/> Sign out</NavLink></div>}</div>
  </header>
  <div className="mobile-head"><button className="mobile-greeting" aria-label="Open profile and role menu" aria-expanded={userOpen} onClick={()=>setUserOpen(!userOpen)}><Avatar name={role==='Employee'?'Ayesha Khan':'Abid Ali'} size={36}/><div><small>Good morning</small><b>{role==='Employee'?'Ayesha':'Abid'}</b></div><ChevronDown size={14}/></button><NavLink className="icon" aria-label="Notifications" to="/notifications"><Bell/></NavLink>{userOpen&&<div className="mobile-userdrop"><small>Preview role</small>{roles.map(r=><button key={r} onClick={()=>{setRole(r);setUserOpen(false)}}>{r}{r===role?' ✓':''}</button>)}<button onClick={()=>setLight(!light)}>{light?<Moon/>:<Sun/>} Switch theme</button><NavLink to="/login" onClick={()=>setUserOpen(false)}><LogOut/> Sign out</NavLink></div>}</div>
  <main><Outlet context={{role}}/></main>
  <nav className="bottom-nav" aria-label="Mobile navigation">{mobile.map(([n,p])=><NavLink to={p} end={p==='/'} key={p}><span>{iconFor(n)}</span><small>{n}</small></NavLink>)}</nav>
 </div>
}
