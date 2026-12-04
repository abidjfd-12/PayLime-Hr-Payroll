import React from 'react';
import ReactDOM from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';
import {QueryClientProvider} from '@tanstack/react-query';
import App from './App';
import {ToastProvider,ModalManager} from './components/shared';
import {queryClient} from './api/queryClient';
import {startMockApi} from './server/msw/browser';
import './styles/index.css';
async function boot(){
 await startMockApi();
 ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><QueryClientProvider client={queryClient}><BrowserRouter><ToastProvider><ModalManager><App/></ModalManager></ToastProvider></BrowserRouter></QueryClientProvider></React.StrictMode>
 );
}
void boot();