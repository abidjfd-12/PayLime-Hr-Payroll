import{useMutation,useQuery,useQueryClient}from'@tanstack/react-query';
import{api,apiRequest}from'./client';
const q=(key:unknown[])=>({queryKey:['paylime',...key]});
export const phase3Api={
 payrollRuns:()=>api.get<any>('/payroll/runs'),
 payrollRun:(id:string)=>api.get<any>('/payroll/runs/'+encodeURIComponent(id)),
 preview:(period:string,key:string)=>api.post<any>('/payroll/runs',{period,idempotencyKey:key}),
 updatePaymentMethod:(id:string,employeeId:string,paymentMethod:'Bank'|'Cash',version:number)=>api.patch<any>('/payroll/runs/'+encodeURIComponent(id)+'/items/'+encodeURIComponent(employeeId)+'/payment-method',{paymentMethod},version),
 approveItem:(id:string,employeeId:string)=>api.post<any>('/payroll/runs/'+encodeURIComponent(id)+'/items/'+encodeURIComponent(employeeId)+'/approve',{}),
 approveRun:(id:string)=>api.post<any>('/payroll/runs/'+encodeURIComponent(id)+'/approve',{}),
 lockRun:(id:string)=>api.post<any>('/payroll/runs/'+encodeURIComponent(id)+'/lock',{}),
 unlockRun:(id:string,reason:string)=>api.post<any>('/payroll/runs/'+encodeURIComponent(id)+'/unlock',{reason}),
 adjust:(id:string,body:unknown)=>api.patch<any>('/payroll/runs/'+encodeURIComponent(id)+'/adjustments',body,1),
 slips:()=>api.get<any>('/slips'),
 loans:()=>api.get<any>('/loans'),
 createLoan:(body:unknown)=>api.post<any>('/loans',body),
 updateLoan:(id:string,body:unknown)=>api.patch<any>('/loans/'+encodeURIComponent(id),body,Number((body as any).version??1)),
 settlements:()=>api.get<any>('/final_settlements'),
 createSettlement:(body:unknown)=>api.post<any>('/final_settlements',body),
 approveSettlement:(id:string)=>api.post<any>('/final_settlements/'+encodeURIComponent(id)+'/approve',{}),
 updateClearance:(id:string,body:unknown)=>api.patch<any>('/clearance_items/'+encodeURIComponent(id),body,1),
 reports:(type:string,period:string,departmentId?:string)=>api.get<any>('/reports/'+encodeURIComponent(type)+'?period='+encodeURIComponent(period)+(departmentId?'&departmentId='+encodeURIComponent(departmentId):'')),
 settings:()=>api.get<any>('/settings'),
 updateSettings:(body:unknown)=>apiRequest<any>('/settings',{method:'PATCH',body:JSON.stringify(body)}),
 notifications:()=>api.get<any>('/notifications'),
 loginHistory:()=>api.get<any>('/auth/login-history'),
 sessions:()=>api.get<any>('/auth/sessions'),
 markRead:(id:string)=>api.post<any>('/notifications/'+encodeURIComponent(id)+'/read',{}),
 audit:()=>api.get<any>('/audit_logs'),
 announcements:()=>api.get<any>('/announcements'),
 recruitment:()=>api.get<any>('/recruitment_candidates'),
 createCandidate:(body:unknown)=>api.post<any>('/recruitment_candidates',body),
 updateCandidate:(id:string,body:unknown)=>api.patch<any>('/recruitment_candidates/'+encodeURIComponent(id),body,Number((body as any).version??1)),
 assets:()=>api.get<any>('/assets'),
 createAsset:(body:unknown)=>api.post<any>('/assets',body),
 assignAsset:(id:string,employeeId:string)=>api.post<any>('/assets/'+encodeURIComponent(id)+'/assign',{employeeId}),
 returnAsset:(id:string)=>api.post<any>('/assets/'+encodeURIComponent(id)+'/return',{}),
 expenses:()=>api.get<any>('/expense_claims'),
 createExpense:(body:unknown)=>api.post<any>('/expense_claims',body),
 reviewExpense:(id:string,body:unknown)=>api.post<any>('/expense_claims/'+encodeURIComponent(id)+'/review',body),
 backup:()=>api.get<any>('/system/export'),
 restore:(body:unknown)=>api.post<any>('/system/import',body),
 profileRequest:(body:unknown)=>api.post<any>('/profile_update_requests',body),
 profileRequests:()=>api.get<any>('/profile_update_requests'),
 reviewProfileRequest:(id:string,body:unknown)=>api.post<any>('/profile_update_requests/'+encodeURIComponent(id)+'/review',body),
 employeeRecords:()=>api.get<any>('/employee_records?page=1&pageSize=100'),
 kpis:(period?:string)=>api.get<any>('/kpis'+(period?'?period='+encodeURIComponent(period):'')),
 createKpi:(body:unknown)=>api.post<any>('/kpis',body),
 createEmployeeRecord:(body:unknown)=>api.post<any>('/employee_records',body),
 resetDemoData:()=>api.post<any>('/system/reset-demo-data',{})
};
export function usePayrollRuns(enabled=true){return useQuery({...q(['payroll','runs']),queryFn:phase3Api.payrollRuns,enabled});}
export function usePayrollRun(id:string){return useQuery({...q(['payroll','run',id]),queryFn:()=>phase3Api.payrollRun(id),enabled:!!id});}
export function useLoans(enabled=true){return useQuery({...q(['finance','loans']),queryFn:phase3Api.loans,enabled});}
export function useSettlements(enabled=true){return useQuery({...q(['finance','settlements']),queryFn:phase3Api.settlements,enabled});}
export function useSlips(enabled=true){return useQuery({...q(['payroll','slips']),queryFn:phase3Api.slips,enabled});}
export function useEmployeeRecords(enabled=true){return useQuery({...q(['people','employee-records']),queryFn:phase3Api.employeeRecords,enabled});}
export function useReport(type:string,period:string,departmentId?:string){return useQuery({...q(['reports',type,period,departmentId]),queryFn:()=>phase3Api.reports(type,period,departmentId),enabled:!!period});}
export function useSystemSettings(enabled=true){return useQuery({...q(['system','settings']),queryFn:phase3Api.settings,enabled});}
export function useSystemNotifications(enabled=true){return useQuery({...q(['system','notifications']),queryFn:phase3Api.notifications,enabled});}
export function useSystemAudit(enabled=true){return useQuery({...q(['system','audit']),queryFn:phase3Api.audit,enabled});}
export function useLoginHistory(enabled=true){return useQuery({...q(['system','login-history']),queryFn:phase3Api.loginHistory,enabled});}
export function useSessions(enabled=true){return useQuery({...q(['system','sessions']),queryFn:phase3Api.sessions,enabled});}
export function useAnnouncements(enabled=true){return useQuery({...q(['system','announcements']),queryFn:phase3Api.announcements,enabled});}
export function useKpis(period?:string,enabled=true){return useQuery({...q(['system','kpis',period]),queryFn:()=>phase3Api.kpis(period),enabled});}
export function useProfileRequests(enabled=true){return useQuery({...q(['system','profile-requests']),queryFn:phase3Api.profileRequests,enabled});}
export function useRecruitment(enabled=true){return useQuery({...q(['system','recruitment']),queryFn:phase3Api.recruitment,enabled});}
export function useAssets(enabled=true){return useQuery({...q(['system','assets']),queryFn:phase3Api.assets,enabled});}
export function useExpenses(enabled=true){return useQuery({...q(['finance','expenses']),queryFn:phase3Api.expenses,enabled});}
export function usePhase3Mutation<T>(mutationFn:(input:T)=>Promise<unknown>,invalidate:unknown[][]){const client=useQueryClient();return useMutation({mutationFn,onSuccess:async()=>{await Promise.all(invalidate.map(key=>client.invalidateQueries({queryKey:['paylime',...key]})));}});}
