import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {Card,Button,OTPInput} from '../../components/ui';
import {authStore} from '../../state';
import {useZodForm} from '../../hooks/useZodForm';
import {z} from 'zod';
import {FormError,useToast} from '../../components/shared';
import {api,setSession} from '../../api/client';

const loginSchema=z.object({email:z.string().email('Enter a valid work email.'),password:z.string().min(6,'Password must contain at least 6 characters.')});
type LoginValues=z.infer<typeof loginSchema>;
const forgotSchema=z.object({email:z.string().email('Enter a valid work email.')});
type ForgotValues=z.infer<typeof forgotSchema>;

type LoginResponse={data:{accessToken?:string;refreshToken?:string;user?:{id:string;name:string;email:string;role:string;employeeId?:string|null};requires2FA?:boolean;challengeToken?:string;message?:string}};
type SessionResponse={data:{accessToken:string;refreshToken:string;expiresIn:number}};

export function AuthPage(){
 const [mode,setMode]=useState<'login'|'forgot'|'sent'|'otp'>('login');
 const [otp,setOtp]=useState('');
 const [otpError,setOtpError]=useState('');
 const [challengeToken,setChallengeToken]=useState('');
 const nav=useNavigate();
 const login=authStore(s=>s.login);
 const verifyOtp=authStore(s=>s.verifyOtp);
 const pendingUser=authStore(s=>s.pendingUser);
 const {show}=useToast();
 const form=useZodForm<LoginValues>(loginSchema,{email:'',password:''});
 const forgotForm=useZodForm<ForgotValues>(forgotSchema,{email:''});

 const submit=form.handleSubmit(async values=>{
  try{
   const response=await api.post<LoginResponse>('/auth/login',{email:values.email,password:values.password});
   if(response.data.requires2FA){
    const local=login(values.email,values.password);
    if(!local.ok)throw new Error(local.message);
    setChallengeToken(response.data.challengeToken??'');
    setMode('otp');
    return;
   }
   if(!response.data.accessToken||!response.data.refreshToken)throw new Error('The demo API returned an incomplete session.');
   const local=login(values.email,values.password);
   if(!local.ok)throw new Error(local.message);
   setSession({accessToken:response.data.accessToken,refreshToken:response.data.refreshToken});
   show('Signed in through the PayLime demo API.');
   nav('/');
  }catch(error){
   setSession(null);
   authStore.getState().logout();
   form.setError('root',{message:error instanceof Error?error.message:'Unable to sign in to the demo API.'});
  }
 });

 const verify=async()=>{
  setOtpError('');
  try{
   const response=await api.post<SessionResponse>('/auth/2fa/verify',{otp,challengeToken});
   if(!response.data.accessToken||!response.data.refreshToken)throw new Error('The demo API returned an incomplete session.');
   if(!verifyOtp(otp))throw new Error('The local demo session could not be completed.');
   setSession({accessToken:response.data.accessToken,refreshToken:response.data.refreshToken});
   show('Identity verified. Welcome to PayLime.');
   nav('/');
  }catch(error){setOtpError(error instanceof Error?error.message:'Unable to verify the demo code.');}
 };

 const requestReset=forgotForm.handleSubmit(async values=>{
  try{
   const response=await api.post<{data:{message:string;demoResetToken:string|null}}>('/auth/forgot-password',{email:values.email});
   setMode('sent');
   if(response.data.demoResetToken)show('Demo reset token: '+response.data.demoResetToken);
   else show(response.data.message);
  }catch(error){forgotForm.setError('root',{message:error instanceof Error?error.message:'Unable to request a reset token.'});}
 });

 return <div className="auth"><Card>
  <div className="brand"><i>P</i><b>paylime</b></div>
  <span className="demo-role">{mode==='otp'?pendingUser?.role||'Demo role':'Secure demo sign in'}</span>
  <h1>{mode==='login'?'Welcome back':mode==='forgot'?'Reset password':mode==='sent'?'Check your inbox':'Verify your identity'}</h1>
  <p>{mode==='login'?'Sign in with one of the seeded demo accounts.':mode==='forgot'?'Password recovery is simulated in this local demo.':mode==='sent'?'No email is sent. The demo reset token, when available, is shown in a toast.':'Enter the six-digit demo verification code.'}</p>
  {mode==='login'&&<form onSubmit={submit} noValidate>
   <label className="auth-label">Work email<input placeholder="you@company.com" type="email" autoComplete="username" {...form.register('email')}/></label>
   <FormError message={form.formState.errors.email?.message}/>
   <label className="auth-label">Password<input placeholder="Enter your password" type="password" autoComplete="current-password" {...form.register('password')}/></label>
   <FormError message={form.formState.errors.password?.message}/>
   <FormError message={form.formState.errors.root?.message}/>
   <Button type="submit" disabled={form.formState.isSubmitting}>Continue</Button>
  </form>}
  {mode==='otp'&&<><OTPInput value={otp} onChange={v=>{setOtp(v);setOtpError('');}}/><FormError message={otpError}/><Button type="button" disabled={otp.length!==6} onClick={verify}>Verify & continue</Button></>}
  {mode==='forgot'&&<form onSubmit={requestReset} noValidate>
   <label className="auth-label">Work email<input type="email" placeholder="you@company.com" {...forgotForm.register('email')}/></label>
   <FormError message={forgotForm.formState.errors.email?.message}/>
   <FormError message={forgotForm.formState.errors.root?.message}/>
   <Button type="submit" disabled={forgotForm.formState.isSubmitting}>Send reset link</Button>
  </form>}
  {mode==='sent'&&<Button type="button" onClick={()=>setMode('login')}>Back to login</Button>}
  {mode==='login'&&<button className="link" type="button" onClick={()=>setMode('forgot')}>Forgot password?</button>}
  {mode!=='login'&&<button className="link" type="button" onClick={()=>{setMode('login');setOtp('');setOtpError('');setChallengeToken('');}}>Back to login</button>}
  <div className="demo-credentials"><b>Demo accounts · password: demo1234</b><small>Super Admin: admin@paylime.pk</small><small>HR: hr@paylime.pk</small><small>Manager: manager@paylime.pk</small><small>Accountant: accounts@paylime.pk</small><small>Employee: employee@paylime.pk</small></div>
  <small className="muted">Local demo authentication only. Do not use real passwords or personal information.</small>
 </Card></div>;
}
