import{useQuery,useQueryClient,useMutation}from'@tanstack/react-query';
import{currentActor}from'./phase3';
import{PeopleService}from'../server/services/people';
import{DepartmentService}from'../server/services/departments';
import{AttendanceService}from'../server/services/attendance';
import{LeaveService}from'../server/services/leave';
import{SchedulingService}from'../server/services/scheduling';
import{SystemService}from'../server/services/system';
const people=new PeopleService(),departments=new DepartmentService(),attendance=new AttendanceService(),leave=new LeaveService(),scheduling=new SchedulingService(),system=new SystemService();
const result=<T,>(data:T)=>({data});
const page=(values:Record<string,unknown>)=>values;
export const phase2Api={
 attendanceTeam:async(start:string,end:string)=>result(await attendance.team(start,end,currentActor())),
 attendanceHeatmap:async(employeeId:string,start:string,end:string)=>result(await attendance.heatmap(employeeId,start,end,currentActor())),
 attendanceSummary:async(employeeId:string,start:string,end:string)=>result(await attendance.summary(employeeId,start,end,currentActor())),
 corrections:async()=>result(await attendance.corrections(currentActor())),
 checkIn:async(body:unknown)=>result(await attendance.checkIn(body as any,currentActor())),
 checkOut:async(body:unknown)=>result(await attendance.checkOut(body as any,currentActor())),
 manualAttendance:async(body:unknown)=>result(await attendance.manualEntry(body as any,currentActor())),
 requestCorrection:async(body:unknown)=>result(await attendance.requestCorrection(body as any,currentActor())),
 approveCorrection:async(id:string)=>result(await attendance.approveCorrection(id,currentActor(),true)),
 rejectCorrection:async(id:string,comment:string)=>result(await attendance.approveCorrection(id,currentActor(),false,comment)),
 absentMarker:async(date:string)=>result(await attendance.runAbsentMarker(date,currentActor())),
 leaveRequests:async(employeeId?:string)=>result(await leave.list(currentActor(),employeeId)),
 createLeave:async(body:unknown)=>result(await leave.create(body,currentActor())),
 approveLeave:async(id:string,comment='')=>result(await leave.approve(id,currentActor(),comment)),
 rejectLeave:async(id:string,comment:string)=>result(await leave.reject(id,currentActor(),comment)),
 cancelLeave:async(id:string)=>result(await leave.cancel(id,currentActor())),
 leaveBalances:async(employeeId:string)=>result(await leave.balances(employeeId,currentActor())),
 leaveLedger:async(employeeId:string)=>result(await leave.ledger(employeeId,currentActor())),
 leaveEncashment:async(employeeId:string,days:number)=>result(await leave.calculateEncashment(employeeId,days,currentActor())),
 teamAvailability:async(start:string,end:string)=>result(await leave.teamAvailability(start,end,currentActor())),
 yearRollover:async(year:number)=>result(await leave.yearRollover(year,currentActor())),
 employeeDocuments:async(id:string)=>result(await people.listDocuments(id,currentActor())),
 uploadEmployeeDocument:async(id:string,file:File,kind:'document'|'photo'='document')=>result(await people.attachFile(id,file,file.name,file.type||'application/octet-stream',kind,currentActor())),
 employees:async()=>people.list({page:1,pageSize:100},currentActor()),
 createEmployee:async(body:unknown)=>result(await people.create(body,currentActor())),
 updateEmployee:async(id:string,body:unknown,version:number)=>result(await people.update(id,body as Record<string,unknown>,version,currentActor())),
 archiveEmployee:async(id:string)=>{await people.archive(id,currentActor());return result({id,deleted:true});},
 reinstateEmployee:async(id:string)=>result(await people.reinstate(id,currentActor())),
 exitEmployee:async(id:string,body:unknown,version:number)=>result(await people.exit(id,body as any,version,currentActor())),
 importEmployees:async(rows:unknown[])=>result(await people.importRows(rows,currentActor())),
 exportEmployees:async()=>result(await people.exportRows(currentActor())),
 departments:async()=>{const actor=currentActor(),rows=(await departments.list()).data;return result(actor.role==='Manager'?rows.filter((item:any)=>item.id===actor.departmentId):rows);},
 orgChart:async()=>{const actor=currentActor(),tree=await departments.tree();return result(actor.role==='Manager'?tree.filter((item:any)=>item.id===actor.departmentId):tree);},
 shiftAssignments:async(filters:{employeeId?:string;shiftId?:string}={})=>result(await scheduling.listAssignments(filters,currentActor())),
 assignShift:async(body:{employeeId:string;shiftId:string;date:string})=>result(await scheduling.assignShift(body,currentActor())),
 createDepartment:async(body:unknown)=>result(await departments.create(body,currentActor())),
 updateDepartment:async(id:string,body:unknown,version:number)=>result(await departments.update(id,body,version,currentActor())),
 deleteDepartment:async(id:string)=>result(await departments.remove(id,currentActor())),
 updateAttendanceRules:async(body:unknown)=>result(await system.updateSettings(body as Record<string,unknown>,currentActor()))
};
export function usePersonalAttendance(employeeId:string,start:string,end:string){return useQuery({queryKey:['paylime','attendance','personal',employeeId,start,end],queryFn:()=>phase2Api.attendanceHeatmap(employeeId,start,end),enabled:!!employeeId});}
export function useAttendanceRows(start:string,end:string,employeeId:string,role:string){return useQuery({queryKey:['paylime','attendance',start,end,employeeId,role],queryFn:()=>role==='Employee'?phase2Api.attendanceHeatmap(employeeId,start,end):phase2Api.attendanceTeam(start,end)});}
export function useAttendanceCorrections(){return useQuery({queryKey:['paylime','attendance','corrections'],queryFn:phase2Api.corrections});}
export function useLeaveRequests(employeeId?:string){return useQuery({queryKey:['paylime','leave','requests',employeeId],queryFn:()=>phase2Api.leaveRequests(employeeId)});}
export function useLeaveBalances(employeeId:string){return useQuery({queryKey:['paylime','leave','balances',employeeId],queryFn:()=>phase2Api.leaveBalances(employeeId),enabled:!!employeeId});}
export function useTeamAvailability(start:string,end:string,enabled=true){return useQuery({queryKey:['paylime','leave','team-availability',start,end],queryFn:()=>phase2Api.teamAvailability(start,end),enabled});}
export function useShiftAssignments(filters:{employeeId?:string;shiftId?:string}={}){return useQuery({queryKey:['paylime','shift-assignments',filters],queryFn:()=>phase2Api.shiftAssignments(filters)});}
export function useAssignShiftMutation(){return usePhase2Mutation((body:{employeeId:string;shiftId:string;date:string})=>phase2Api.assignShift(body),[['shift-assignments'],['resource','shifts']]);}
export function useEmployeeDocuments(employeeId:string){return useQuery({queryKey:['paylime','employee-documents',employeeId],queryFn:()=>phase2Api.employeeDocuments(employeeId),enabled:!!employeeId});}
export function useUploadEmployeeDocumentMutation(employeeId:string){return usePhase2Mutation((v:{file:File;kind:'document'|'photo'})=>phase2Api.uploadEmployeeDocument(employeeId,v.file,v.kind),[['employee-documents',employeeId],['resource','employees']]);}
export function useEmployees(){return useQuery({queryKey:['paylime','resource','employees'],queryFn:phase2Api.employees});}
export function useDepartments(){return useQuery({queryKey:['paylime','resource','departments'],queryFn:phase2Api.departments});}
export function useDepartmentTree(){return useQuery({queryKey:['paylime','departments','org-chart'],queryFn:phase2Api.orgChart});}
export function usePhase2Mutation<T,TResult=any>(mutationFn:(input:T)=>Promise<TResult>,invalidate:unknown[][]){const client=useQueryClient();return useMutation({mutationFn,onSuccess:async()=>{await Promise.all(invalidate.map(key=>client.invalidateQueries({queryKey:['paylime',...key]})));}});}
