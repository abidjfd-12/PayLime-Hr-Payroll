import React from 'react';
import ReactDOM from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';
import {QueryClientProvider} from '@tanstack/react-query';
import App from './App';
import {ToastProvider,ModalManager} from './components/shared';
import {queryClient} from './api/queryClient';
import {seedDemoData} from './server/seed';
import {setUnauthorizedHandler} from './api/client';
import {authStore,migrateLegacyDemoIds} from './state';
import {api,setSession} from './api/client';
import './styles/index.css';

function StartupFailure({error}:{error:unknown}){
 const message=error instanceof Error?error.message:String(error);
 return <main style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:24,background:'#f5f7fb',fontFamily:'Arial,sans-serif',color:'#172033'}}>
  <section style={{width:'min(100%,560px)',background:'#fff',border:'1px solid #e5eaf2',borderRadius:18,padding:28,boxShadow:'0 12px 40px rgba(20,35,60,.08)'}}>
   <div style={{fontSize:13,fontWeight:800,letterSpacing:2,color:'#5b6ee1'}}>PAYLIME</div>
   <h1 style={{fontSize:24,margin:'14px 0 8px'}}>PayLime could not start</h1>
   <p style={{lineHeight:1.6,color:'#526078'}}>The demo database could not be initialized. The app stopped here instead of showing a blank screen. Your browser may be blocking local storage, IndexedDB, or secure browser features.</p>
   <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',background:'#f5f7fb',borderRadius:10,padding:14,fontSize:12,color:'#8b2e2e'}}>{message}</pre>
   <button onClick={()=>window.location.reload()} style={{border:0,borderRadius:10,padding:'12px 18px',background:'#263a8b',color:'#fff',fontWeight:700,cursor:'pointer'}}>Retry PayLime</button>
  </section>
 </main>;
}

const root=ReactDOM.createRoot(document.getElementById('root')!);
async function boot(){
 try{
  setUnauthorizedHandler(()=>authStore.getState().logout());
  await seedDemoData();
  migrateLegacyDemoIds();
  const savedUser=authStore.getState().authenticated?authStore.getState().user:null;
  if(savedUser?.email){
   try{
    const response=await api.post<{data:{accessToken:string;refreshToken:string}}>('/auth/login',{email:savedUser.email,password:'demo1234'});
    setSession(response.data);
   }catch{
    authStore.getState().logout();
   }
  }
  root.render(<React.StrictMode><QueryClientProvider client={queryClient}><BrowserRouter><ToastProvider><ModalManager><App/></ModalManager></ToastProvider></BrowserRouter></QueryClientProvider></React.StrictMode>);
 }catch(error){
  console.error('PayLime startup failed:',error);
  root.render(<StartupFailure error={error}/>);
 }
}
void boot();
