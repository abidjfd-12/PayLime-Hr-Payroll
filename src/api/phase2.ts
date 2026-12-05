import{useQuery,useQueryClient,useMutation}from'@tanstack/react-query';import{api}from'./client';
const params=(values:Record<string,unknown>)=>new URLSearchParams(Object.entries(values).filter(([,v])=>v!==undefined&&v!==null&&v!=='').map(([k,v])=>[k,String(v)])).toString();
export const phase2Api={
 attendanceTeam:(start:string,end:string)=>api.get<any>('/attendance/team?'+params({start,end})),
 attendanceHeatmap:(employeeId:string,start:string,end:string)=>api.get<any>('/attendance/heatmap?'+params({employeeId,start,end})),
 attendanceSummary:(employeeId:string,start:string,end:string)=>api.get<any>('/attendance/summary?'+params({employeeId,start,end})),
 corrections:()=>api.get<any>('/attendance/corrections'),
 checkIn:(body:unknown)=>api.post<any>('/attendance/check-in',body),
 checkOut:(body:unknown)=>api.post<any>('/attendance/check-out',body),
 manualAttendance:(body:unknown)=>api.post<any>('/attendance/manual-entry',body),
 requestCorrection:(body:unknown)=>api.post<any>('/attendance/corrections',body),
 approveCorrection:(id:string)=>api.post<any>('/attendance/corrections/'+encodeURIComponent(id)+'/approve',{}),
 rejectCorrection:(id:string,comment:string)=>api.post<any>('/attendance/corrections/'+encodeURIComponent(id)+'/reject',{comment}),
 absentMarker:(date:string)=>api.post<any>('/attendance/jobs/absent-marker',{date}),
 leaveRequests:(employeeId?:string)=>api.get<any>('/leave_requests'+(employeeId?'?employeeId='+encodeURIComponent(employeeId):'')),
 createLeave:(body:unknown)=>api.post<any>('/leave_requests',body),
 approveLeave:(id:string,comment='')=>api.post<any>('/leave_requests/'+encodeURIComponent(id)+'/approve',{comment}),
 rejectLeave:(id:string,comment:string)=>api.post<any>('/leave_requests/'+encodeURIComponent(id)+'/reject',{comment}),
 cancelLeave:(id:string)=>api.post<any>('/leave_requests/'+encodeURIComponent(id)+'/cancel',{}),
 leaveBalances:(employeeId:string)=>api.get<any>('/leave/balances?employeeId='+encodeURIComponent(employeeId)),
 leaveLedger:(employeeId:string)=>api.get<any>('/leave/balances/ledger?employeeId='+encodeURIComponent(employeeId)),
 leaveEncashment:(employeeId:string,days:number)=>api.get<any>('/leave/encashment?'+params({employeeId,days})),
 teamAvailability:(start:string,end:string)=>api.get<any>('/leave/team-availability?'+params({start,end})),
 yearRollover:(year:number)=>api.post<any>('/leave/jobs/year-rollover',{year}),
 employeeDocuments:(id:string)=>api.get<any>('/employees/'+encodeURIComponent(id)+'/documents'),
 uploadEmployeeDocument:(id:string,file:File,kind:'document'|'photo'='document')=>{const form=new FormData();form.append('file',file);form.append('kind',kind);return api.upload<any>('/employees/'+encodeURIComponent(id)+'/documents',form)},
 employees:()=>api.get<any>('/employees?page=1&pageSize=100'),
 createEmployee:(body:unknown)=>api.post<any>('/employees',body),
 updateEmployee:(id:string,body:unknown,version:number)=>api.patch<any>('/employees/'+encodeURIComponent(id),body,version),
 archiveEmployee:(id:string)=>api.delete<any>('/employees/'+encodeURIComponent(id)),
 reinstateEmployee:(id:string)=>api.post<any>('/employees/'+encodeURIComponent(id)+'/reinstate',{}),
 exitEmployee:(id:string,body:unknown,version:number)=>apiRequest<any>('/employees/'+encodeURIComponent(id)+'/exit',{method:'POST',body:JSON.stringify(body),headers:{'If-Match':String(version)}}),
 importEmployees:(rows:unknown[])=>api.post<any>('/employees/import',{rows}),
 exportEmployees:()=>api.get<any>('/employees/export'),
 departments:()=>api.get<any>('/departments'),
 orgChart:()=>api.get<any>('/departments/org-chart'),
 shiftAssignments:(filters:{employeeId?:string;shiftId?:string}={})=>api.get<any>('/shift-assignments?'+params(filters)),
 assignShift:(body:{employeeId:string;shiftId:string;date:string})=>api.post<any>('/shift-assignments',body),
 createDepartment:(body:unknown)=>api.post<any>('/departments',body),
 updateDepartment:(id:string,body:unknown,version:number)=>api.patch<any>('/departments/'+encodeURIComponent(id),body,version),
 deleteDepartment:(id:string)=>api.delete<any>('/departments/'+encodeURIComponent(id)),
 updateAttendanceRules:(body:unknown)=>apiRequest('/settings',{method:'PATCH',body:JSON.stringify(body)})
};
import{apiRequest}from'./client';
export function useAttendanceRows(start:string,end:string,employeeId:string,role:string){return useQuery({queryKey:['paylime','attendance',start,end,employeeId,role],queryFn:()=>role==='Employee'?phase2Api.attendanceHeatmap(employeeId,start,end):phase2Api.attendanceTeam(start,end)});}
export function useAttendanceCorrections(){return useQuery({queryKey:['paylime','attendance','corrections'],queryFn:phase2Api.corrections});}
export function useLeaveRequests(employeeId?:string){return useQuery({queryKey:['paylime','leave','requests',employeeId],queryFn:()=>phase2Api.leaveRequests(employeeId)});}
export function useLeaveBalances(employeeId:string){return useQuery({queryKey:['paylime','leave','balances',employeeId],queryFn:()=>phase2Api.leaveBalances(employeeId),enabled:!!employeeId});}
export function useTeamAvailability(start:string,end:string,enabled=true){return useQuery({queryKey:['paylime','leave','team-availability',start,end],queryFn:()=>phase2Api.teamAvailability(start,end),enabled});}
export function usePhase2Mutation<T,TResult=any>(mutationFn:(input:T)=>Promise<TResult>,invalidate:unknown[][]){const client=useQueryClient();return useMutation({mutationFn,onSuccess:async()=>{await Promise.all(invalidate.map(key=>client.invalidateQueries({queryKey:['paylime',...key]})));}});}

export function useShiftAssignments(filters:{employeeId?:string;shiftId?:string}={}){return useQuery({queryKey:['paylime','shift-assignments',filters],queryFn:()=>phase2Api.shiftAssignments(filters)});}
export function useAssignShiftMutation(){return usePhase2Mutation((body:{employeeId:string;shiftId:string;date:string})=>phase2Api.assignShift(body),[['shift-assignments'],['resource','shifts']]);}

export function useEmployeeDocuments(employeeId:string){return useQuery({queryKey:['paylime','employee-documents',employeeId],queryFn:()=>phase2Api.employeeDocuments(employeeId),enabled:!!employeeId});}
export function useUploadEmployeeDocumentMutation(employeeId:string){return usePhase2Mutation((v:{file:File;kind:'document'|'photo'})=>phase2Api.uploadEmployeeDocument(employeeId,v.file,v.kind),[['employee-documents',employeeId],['resource','employees']]);}

export function useDepartmentTree(){return useQuery({queryKey:['paylime','departments','org-chart'],queryFn:phase2Api.orgChart});}
