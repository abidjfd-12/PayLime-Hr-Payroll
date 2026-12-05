import {useMutation,useQuery,useQueryClient} from '@tanstack/react-query';
import type {Actor} from '../shared/types';
import {authStore,employeeStore,departmentStore,resetDemoData as resetClientDemoData} from '../state';
import {db} from '../server/db/database';
import {seedDemoData} from '../server/seed';
import {PayrollService} from '../server/services/payroll';
import {FinanceService} from '../server/services/finance';
import {ReportsService} from '../server/services/reports';
import {SystemService} from '../server/services/system';
import {getLoginHistory,getSessions} from '../server/services/auth';

const payroll=new PayrollService();
const finance=new FinanceService();
const reports=new ReportsService();
const system=new SystemService();
const q=(key:unknown[])=>({queryKey:['paylime',...key]});
const result=<T,>(data:T)=>({data});
export function currentActor():Actor{
 const state=authStore.getState(),user=state.user;
 if(!state.authenticated||!user)throw Object.assign(new Error('Sign in to continue.'),{status:401,code:'UNAUTHENTICATED'});
 const employee=employeeStore.getState().items.find((item:any)=>item.id===user.employeeId);
 const department=departmentStore.getState().items.find((item:any)=>item.name===(user.department??employee?.department));
 return {userId:String(user.id),name:String(user.name),role:state.role,employeeId:user.employeeId??null,departmentId:(user as any).departmentId??employee?.departmentId??department?.id??null};
}
export const phase3Api={
 payrollRuns:async()=>result(await payroll.list(currentActor())),
 payrollRun:async(id:string)=>result(await payroll.get(id,currentActor())),
 preview:async(period:string,key:string)=>result(await payroll.preview(period,key,currentActor())),
 updatePaymentMethod:async(id:string,employeeId:string,paymentMethod:'Bank'|'Cash',version:number)=>result(await payroll.updatePaymentMethod(id,employeeId,paymentMethod,version,currentActor())),
 approveItem:async(id:string,employeeId:string)=>result(await payroll.approveItem(id,employeeId,currentActor())),
 approveRun:async(id:string)=>result(await payroll.approve(id,currentActor())),
 lockRun:async(id:string)=>result(await payroll.lock(id,currentActor())),
 unlockRun:async(id:string,reason:string)=>result(await payroll.unlock(id,reason,currentActor())),
 adjust:async(id:string,body:any)=>result(await payroll.adjustments(id,String(body.employeeId??''),body.adjustments??{},String(body.reason??''),currentActor())),
 slips:async()=>result(await payroll.slips(currentActor())),
 loans:async()=>result(await finance.loans(currentActor())),
 createLoan:async(body:unknown)=>result(await finance.createLoan(body,currentActor())),
 updateLoan:async(id:string,body:unknown)=>result(await finance.updateLoan(id,body,currentActor())),
 recordLoanRepayment:async(id:string,body:unknown)=>result(await finance.recordLoanRepayment(id,body,currentActor())),
 settlements:async()=>result(await finance.settlements(currentActor())),
 createSettlement:async(body:unknown)=>result(await finance.calculateSettlement(body,currentActor())),
 approveSettlement:async(id:string)=>result(await finance.approveSettlement(id,currentActor())),
 updateClearance:async(id:string,body:unknown)=>result(await finance.updateClearance(id,body,currentActor())),
 reports:async(type:string,period:string,departmentId?:string)=>result(await reports.get(type,period,departmentId,currentActor())),
 settings:async()=>result(await system.settings(currentActor())),
 updateSettings:async(body:unknown)=>result(await system.updateSettings(body as Record<string,unknown>,currentActor())),
 notifications:async()=>result(await system.notifications(currentActor())),
 loginHistory:async()=>result(await getLoginHistory(['Super Admin','HR'].includes(currentActor().role)?undefined:currentActor().userId)),
 sessions:async()=>result(await getSessions(currentActor())),
 markRead:async(id:string)=>result(await system.markNotificationRead(id,currentActor())),
 audit:async()=>result(await system.audit(currentActor())),
 announcements:async()=>result(await system.announcements(currentActor())),
 recruitment:async()=>result(await system.recruitment(currentActor())),
 createCandidate:async(body:unknown)=>result(await system.createCandidate(body,currentActor())),
 updateCandidate:async(id:string,body:unknown)=>result(await system.updateCandidate(id,body,currentActor())),
 assets:async()=>result(await system.assets(currentActor())),
 createAsset:async(body:unknown)=>result(await system.createAsset(body,currentActor())),
 assignAsset:async(id:string,employeeId:string)=>result(await system.assignAsset(id,employeeId,currentActor())),
 returnAsset:async(id:string)=>result(await system.returnAsset(id,currentActor())),
 expenses:async()=>result(await finance.expenses(currentActor())),
 createExpense:async(body:unknown)=>result(await finance.createExpense(body,currentActor())),
 reviewExpense:async(id:string,body:unknown)=>result(await finance.reviewExpense(id,body,currentActor())),
 backup:async()=>result(await system.backup(currentActor())),
 restore:async(body:unknown)=>result(await system.restore(body,currentActor())),
 profileRequest:async(body:unknown)=>result(await system.requestProfileChange(body as Record<string,unknown>,currentActor())),
 profileRequests:async()=>result(await system.profileRequests(currentActor())),
 reviewProfileRequest:async(id:string,body:unknown)=>result(await system.reviewProfileRequest(id,body,currentActor())),
 employeeRecords:async()=>result(await system.employeeRecords(currentActor())),
 kpis:async(period?:string)=>result(await system.kpis(period,currentActor())),
 createKpi:async(body:unknown)=>result(await system.createKpi(body as Record<string,unknown>,currentActor())),
 createEmployeeRecord:async(body:unknown)=>result(await system.createEmployeeRecord(body as Record<string,unknown>,currentActor())),
 resetDemoData:async()=>{db.close();await db.delete();await db.open();await seedDemoData();resetClientDemoData();return result({reset:true});}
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
