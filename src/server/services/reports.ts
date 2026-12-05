import type{Actor}from'../../shared/types';import{ReportsRepository}from'../repositories/reportsRepository';
const repo=new ReportsRepository(),fail=(s:number,c:string,m:string)=>Object.assign(Error(m),{status:s,code:c});
export class ReportsService{
 async get(type:string,period:string,departmentId:string|undefined,actor:Actor){
  if(!['Super Admin','HR','Manager','Accountant'].includes(actor.role))throw fail(403,'FORBIDDEN','Reports are not available for this role');
  if(actor.role==='Manager'&&!String(actor.departmentId??'').trim())throw fail(403,'DEPARTMENT_SCOPE_REQUIRED','Manager reports require an assigned department');
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(period))throw fail(422,'INVALID_PERIOD','Period must use YYYY-MM format');
  const [y,m]=period.split('-').map(Number),start=period+'-01',end=new Date(Date.UTC(y,m,0,12)).toISOString().slice(0,10),dept=actor.role==='Manager'?String(actor.departmentId??''):departmentId;
  const [employees,runs,items,attendance,leaves,loans]=await Promise.all([repo.employees(),repo.payrollRuns(),repo.payrollItems(),repo.attendance(),repo.leaves(),repo.loans()]);
  const employeeMap=new Map(employees.map(e=>[String(e.id),e])),inScope=(id:string)=>{const e=employeeMap.get(id);return !!e&&(!dept||e.departmentId===dept);};
  const periodRuns=runs.filter(r=>r.period===period&&r.status==='locked'),runIds=new Set(periodRuns.map(r=>String(r.id))),payItems=items.filter(i=>runIds.has(String(i.payrollRunId))&&inScope(String(i.employeeId)));
  const attendanceRows=attendance.filter(a=>String(a.date)>=start&&String(a.date)<=end&&inScope(String(a.employeeId)));
  const leaveRows=leaves.filter(l=>String(l.startDate)<=end&&String(l.endDate)>=start&&inScope(String(l.employeeId)));
  const periodLoans=loans.filter(l=>l.status==='active'&&inScope(String(l.employeeId)));
  const sum=(key:string,rows:any[])=>rows.reduce((s,r)=>s+Number(r[key]??0),0);
  const headcount=employees.filter(e=>inScope(String(e.id))&&['active','probation','on_leave'].includes(String(e.status??'active'))).length;
  const result:Record<string,unknown>={period,departmentId:dept??null,headcount,employees:employees.filter(e=>inScope(String(e.id)))};
  switch(type){
   case'payroll':case'summary':result.run=periodRuns[0]??null;result.items=payItems;result.totalGross=sum('gross',payItems);result.totalDeductions=sum('deductions',payItems);result.totalNet=sum('net',payItems);result.employeeCount=payItems.length;break;
   case'attendance':result.rows=attendanceRows;result.present=attendanceRows.filter(r=>['Present','Late','Half Day'].includes(String(r.status))).length;result.absent=attendanceRows.filter(r=>r.status==='Absent').length;result.lateMinutes=sum('lateMinutes',attendanceRows);result.overtimeMinutes=sum('overtimeMinutes',attendanceRows);break;
   case'leave':result.rows=leaveRows;result.pending=leaveRows.filter(r=>r.status==='Pending').length;result.approved=leaveRows.filter(r=>r.status==='Approved').length;result.rejected=leaveRows.filter(r=>r.status==='Rejected').length;break;
   case'headcount':result.rows=employees.filter(e=>inScope(String(e.id)));result.byStatus=(result.rows as any[]).reduce((groups:any,e:any)=>{const key=String(e.status??'active');groups[key]=(groups[key]??0)+1;return groups;},{});break;
   case'tax':result.items=payItems;result.totalTax=payItems.reduce((s,r)=>s+Number((r.deductionDetails as any)?.tax??0),0);break;
   case'loans':result.rows=periodLoans;result.principal=sum('principal',periodLoans);result.outstanding=sum('outstanding',periodLoans);break;
   case'overtime':result.rows=attendanceRows.filter(r=>Number(r.overtimeMinutes??0)>0);result.totalMinutes=sum('overtimeMinutes',attendanceRows);break;
   default:throw fail(404,'REPORT_NOT_FOUND','Unknown report type');
  }
  return result;
 }
}
