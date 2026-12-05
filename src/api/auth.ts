import {api} from './client';

export type DemoSession={accessToken:string;refreshToken:string;expiresIn:number};
export type DemoUser={id:string;name:string;email:string;role:string;employeeId?:string|null};
export type LoginResult=DemoSession&{user:DemoUser};
export type TwoFactorChallenge={requires2FA:true;challengeToken:string;message:string};
export type ApiEnvelope<T>={data:T;meta?:Record<string,unknown>};

export const authApi={
 login:(email:string,password:string)=>api.post<ApiEnvelope<LoginResult|TwoFactorChallenge>>('/auth/login',{email,password}),
 verifyTwoFactor:(otp:string,challengeToken:string)=>api.post<ApiEnvelope<DemoSession>>('/auth/2fa/verify',{otp,challengeToken}),
 forgotPassword:(email:string)=>api.post<ApiEnvelope<{message:string;demoResetToken:string|null}>>('/auth/forgot-password',{email}),
 resetPassword:(email:string,token:string,password:string)=>api.post<ApiEnvelope<{reset:true}>>('/auth/reset-password',{email,token,password}),
 changePassword:(currentPassword:string,newPassword:string)=>api.post<ApiEnvelope<{changed:true}>>('/auth/change-password',{currentPassword,newPassword}),
 me:()=>api.get<ApiEnvelope<DemoUser>>('/auth/me'),
 loginHistory:()=>api.get<ApiEnvelope<Array<Record<string,unknown>>>>('/auth/login-history'),
 logout:()=>api.post<ApiEnvelope<{loggedOut:true}>>('/auth/logout',{})
};
