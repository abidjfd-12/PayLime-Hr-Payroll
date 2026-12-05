import {useMutation,useQuery,useQueryClient} from '@tanstack/react-query';
import {authApi} from '../auth';

export const authKeys={all:['auth'] as const,me:['auth','me'] as const,loginHistory:['auth','login-history'] as const};
export function useLoginMutation(){return useMutation({mutationFn:({email,password}:{email:string;password:string})=>authApi.login(email,password)});}
export function useTwoFactorMutation(){return useMutation({mutationFn:({otp,challengeToken}:{otp:string;challengeToken:string})=>authApi.verifyTwoFactor(otp,challengeToken)});}
export function useForgotPasswordMutation(){return useMutation({mutationFn:({email}:{email:string})=>authApi.forgotPassword(email)});}
export function useResetPasswordMutation(){return useMutation({mutationFn:({email,token,password}:{email:string;token:string;password:string})=>authApi.resetPassword(email,token,password)});}
export function useChangePasswordMutation(){const client=useQueryClient();return useMutation({mutationFn:({currentPassword,newPassword}:{currentPassword:string;newPassword:string})=>authApi.changePassword(currentPassword,newPassword),onSuccess:()=>client.invalidateQueries({queryKey:authKeys.me})});}
export function useCurrentUserQuery(enabled=true){return useQuery({queryKey:authKeys.me,queryFn:authApi.me,enabled,retry:false});}
export function useLoginHistoryQuery(enabled=true){return useQuery({queryKey:authKeys.loginHistory,queryFn:authApi.loginHistory,enabled});}
export function useLogoutMutation(){const client=useQueryClient();return useMutation({mutationFn:authApi.logout,onSuccess:()=>client.removeQueries({queryKey:authKeys.all})});}
