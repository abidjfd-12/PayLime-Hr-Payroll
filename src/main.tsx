import React from 'react';
import ReactDOM from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';
import {QueryClientProvider} from '@tanstack/react-query';
import App from './App';
import {ToastProvider,ModalManager} from './components/shared';
import {queryClient} from './api/queryClient';
import {startMockApi} from './server/msw/browser';
import {setUnauthorizedHandler} from './api/client';
import {authStore,migrateLegacyDemoIds} from './state';
import {api,setSession} from './api/client';
import './styles/index.css';
async function boot(){
 setUnauthorizedHandler(()=>authStore.getState().logout());
 await startMockApi();
 migrateLegacyDemoIds();
 const savedUser=authStore.getState().authenticated?authStore.getState().user:null;
 if(savedUser?.email){try{const response=await api.post<{data:{accessToken:string;refreshToken:string}}>('/auth/login',{email:savedUser.email,password:'demo1234'});setSession(response.data);}catch{authStore.getState().logout();}}
 ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><QueryClientProvider client={queryClient}><BrowserRouter><ToastProvider><ModalManager><App/></ModalManager></ToastProvider></BrowserRouter></QueryClientProvider></React.StrictMode>
 );
}
void boot();