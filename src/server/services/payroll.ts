import { calculateSalary, defaultSalaryInputs, type SalaryInputs } from '../../shared/payroll';
import type { Actor, BaseRecord } from '../../shared/types';
import { PayrollRepository } from '../repositories/payrollRepository';

const repository=new PayrollRepository();
const fail=(status:number,code:string,message:string)=>Object.assign(Error(message),{status,code});
const stamp=()=>new Date().toISOString();
const record=(id:string,fields:Record<string,unknown>):BaseRecord=>({id,version:1,createdAt:stamp(),updatedAt:stamp(),createdBy:'system',updatedBy:'system',deletedAt:null,...fields});
const date=(year:number,month:number,day:number)=>new Date(Date.UTC(year,month,day,12));
const iso=(d:Date)=>d.toISOString().slice(0,10);
const dayRange=(start:string,end:string)=>{const out:string[]=[];for(let d=new Date(start+'T12:00:00Z');d<=new Date(end+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1))out.push(iso(d));return out;};
const defaultSlabs:SalaryInputs['taxSlabs']=[{from:0,to:600000,rate:0,label:'Demo slab: up to PKR 600,000'},{from:600001,to:1200000,rate:2.5,label:'Demo slab: PKR 600,001–1,200,000'},{from:1200001,to:null,rate:5,label:'Demo slab: above PKR 1,200,000'}];
const getSetting=(rows:BaseRecord[],key:string,fallback:any)=>{const row=rows.find(r=>r.key===key);return row?.value??row?.valueJson??fallback;};
const canPayroll=(actor:Actor)=>{if(!['Super Admin','Accountant'].includes(actor.role))throw fail(403,'FORBIDDEN','Payroll access is restricted to Accountant and Super Admin');};
export class PayrollService {
 async list(actor:Actor){canPayroll(actor);return(await repository.listRuns()).data;}
 async get(id:string,actor:Actor){canPayroll(actor);const run=await repository.getRun(id);if(!run)throw fail(404,'NOT_FOUND','Payroll run not found');return{...run,items:await repository.getItems(id)};}
 async preview(period:string,idempotencyKey:string|undefined,actor:Actor){
  canPayroll(actor);if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(period))throw fail(422,'INVALID_PERIOD','Period must use YYYY-MM format');
  if(idempotencyKey){const previous=await repository.findRunByIdempotencyKey(idempotencyKey);if(previous){if(previous.period!==period)throw fail(409,'IDEMPOTENCY_KEY_REUSED','Idempotency key was already used for another payroll period');return{...previous,items:await repository.getItems(String(previous.id))};}}if(await repository.findRunByPeriod(period))throw fail(409,'PAYROLL_PERIOD_EXISTS','A payroll run already exists for this period');
  const [year,month]=period.split('-').map(Number),start=iso(date(year,month-1,1)),end=iso(date(year,month,0)),settings=await repository.settings();
  const payrollSettings=getSetting(settings,'payroll',{taxSlabs:defaultSlabs,providentFundPercent:5,eobiAmount:370,weeklyOffDays:[0,6],graceMinutes:10,shift:{end:'18:00'}});
  const attendanceSettings=getSetting(settings,'attendance',{weeklyOffDays:[0,6],shift:{end:'18:00'}});
  const taxSlabs=Array.isArray(payrollSettings.taxSlabs)?payrollSettings.taxSlabs:defaultSlabs;
  const weeklyOffDays=Array.isArray(payrollSettings.weeklyOffDays)?payrollSettings.weeklyOffDays:Array.isArray(attendanceSettings.weeklyOffDays)?attendanceSettings.weeklyOffDays:[0,6];
  const holidays=await repository.holidays(start,end),holidaySet=new Set(holidays.map(h=>String(h.date)));
  const allDays=dayRange(start,end),workDays=allDays.filter(d=>!weeklyOffDays.includes(new Date(d+'T12:00:00').getDay())&&!holidaySet.has(d));
  const today=stamp().slice(0,10),now=new Date(),shiftEnd=String(payrollSettings.shift?.end??attendanceSettings.shift?.end??'18:00').split(':').map(Number),beforeShiftEnd=now.getHours()*60+now.getMinutes()<shiftEnd[0]*60+(shiftEnd[1]??0),yesterday=new Date(now);yesterday.setDate(yesterday.getDate()-1);const cutoffDate=period===today.slice(0,7)&&beforeShiftEnd?iso(yesterday):period<today.slice(0,7)?end:today;const employees=await repository.employees(),items:BaseRecord[]=[];
  for(const employee of employees){
   const status=String(employee.status??'active').toLowerCase();if(['resigned','terminated','archived'].includes(status)&&String(employee.exitDate??'9999-12-31')<start)continue;
   const joinDate=String(employee.joinDate??start),exitDate=String(employee.exitDate??end),eligible=workDays.filter(d=>d>=joinDate&&d<=exitDate);
   if(!eligible.length)continue;
   const salary=await repository.salary(String(employee.id),end),monthly=Number(employee.salary??0);
   const attendance=await repository.attendance(String(employee.id),start,end),attendanceByDate=new Map(attendance.map(r=>[String(r.date),r]));
   let absentDays=0,halfDays=0,lateMinutes=0,overtimeHours=0;
   for(const d of eligible){const row=attendanceByDate.get(d);if(row){const s=String(row.status??'').toLowerCase().replace(/[ _-]/g,'');if(s==='absent')absentDays++;if(s==='halfday')halfDays++;lateMinutes+=Math.max(0,Number(row.lateMinutes??0));overtimeHours+=Math.max(0,Number(row.overtimeMinutes??0))/60;}else if(d<=cutoffDate)absentDays++;}
   const leaves=await repository.approvedLeaves(String(employee.id),start,end);let unpaidLeaveDays=0;
   for(const leave of leaves){if(leave.paid===false||leave.leaveTypeId==='LT-04')unpaidLeaveDays+=dayRange(String(leave.startDate),String(leave.endDate)).filter(d=>eligible.includes(d)&&!weeklyOffDays.includes(new Date(d+'T12:00:00').getDay())&&!holidaySet.has(d)).length;}
   const loans=await repository.activeLoans(String(employee.id)),loanDeductions=loans.map(l=>({loanId:String(l.id),amount:Math.min(Number(l.outstanding??0),Number(l.installmentAmount??0))})).filter(x=>x.amount>0);
   const loanInstallment=loanDeductions.filter(x=>loans.find(l=>l.id===x.loanId)?.type!=='advance').reduce((s,x)=>s+x.amount,0);
   const advanceRecovery=loanDeductions.filter(x=>loans.find(l=>l.id===x.loanId)?.type==='advance').reduce((s,x)=>s+x.amount,0);
   const basic=Number(salary?.basic??Math.round(monthly*.7));
   const inputs=defaultSalaryInputs(basic+Number(salary?.houseRent??Math.round(monthly*.14))+Number(salary?.medical??Math.round(monthly*.06))+Number(salary?.transport??Math.round(monthly*.06))+Number(salary?.otherAllowances??Math.round(monthly*.04)),{taxSlabs,providentFundPercent:Number(payrollSettings.providentFundPercent??8),eobiAmount:Number(payrollSettings.eobiAmount??370)},workDays.length);
   Object.assign(inputs,{basicSalary:basic,houseRent:Number(salary?.houseRent??Math.round(monthly*.14)),medical:Number(salary?.medical??Math.round(monthly*.06)),transport:Number(salary?.transport??Math.round(monthly*.06)),otherAllowances:Number(salary?.otherAllowances??Math.round(monthly*.04)),absentDays,halfDays,lateMinutes,unpaidLeaveDays,payableDays:eligible.length,workingDays:Math.max(1,workDays.length),overtimeHours,loanInstallment,advanceRecovery,arrears:0});
   const breakdown=calculateSalary(inputs),earnings={basic:breakdown.proratedBasic,houseRent:breakdown.proratedHouseRent,medical:breakdown.proratedMedical,transport:breakdown.proratedTransport,otherAllowances:breakdown.proratedOtherAllowances,overtime:breakdown.overtimePay,bonus:0,commission:0,arrears:0};
   const deductionDetails={absence:breakdown.absenceDeduction,halfDay:breakdown.halfDayDeduction,late:breakdown.lateDeduction,unpaidLeave:breakdown.unpaidLeaveDeduction,tax:breakdown.tax,eobi:inputs.eobi,providentFund:breakdown.providentFund,loanInstallment,advanceRecovery};
   items.push(record('PI-'+period+'-'+String(employee.id),{payrollRunId:'PR-'+period,employeeId:employee.id,departmentId:employee.departmentId,employeeName:employee.name,employeeCode:employee.employeeCode,period,workingDays:workDays.length,eligibleDays:eligible.length,attendance:{absentDays,halfDays,lateMinutes,overtimeHours,unpaidLeaveDays},earnings,deductionDetails,breakdown,gross:breakdown.gross,deductions:breakdown.deductions,net:breakdown.net,taxDetails:breakdown.taxDetails,loanDeductions,status:'pending'}));
  }
  if(!items.length)throw fail(409,'EMPTY_PAYROLL_RUN','No eligible employees were found for this period');
  const runId='PR-'+period,run=record(runId,{period,status:'draft',currency:'PKR',totalEmployees:items.length,totalGross:items.reduce((s,x)=>s+Number(x.gross),0),totalDeductions:items.reduce((s,x)=>s+Number(x.deductions),0),totalNet:items.reduce((s,x)=>s+Number(x.net),0),idempotencyKey:idempotencyKey??null,createdBy:actor.userId});
  for(const item of items)item.payrollRunId=runId;
  const result=await repository.createRun(run,items);return{...result.run,items:result.items};
 }
 async updatePaymentMethod(id:string,employeeId:string,paymentMethod:string,version:number,actor:Actor){canPayroll(actor);if(!['Bank','Cash'].includes(paymentMethod))throw fail(422,'INVALID_PAYMENT_METHOD','Payment method must be Bank or Cash');if(!Number.isInteger(version)||version<1)throw fail(400,'IF_MATCH_REQUIRED','A valid payroll item version is required');return repository.updatePaymentMethod(id,employeeId,paymentMethod as 'Bank'|'Cash',version,actor.userId);}
 async approveItem(id:string,employeeId:string,actor:Actor){canPayroll(actor);return repository.approveItem(id,employeeId,actor.userId);}
 async approve(id:string,actor:Actor){canPayroll(actor);const result=await repository.approveRun(id,actor.userId);return{...result,items:await repository.getItems(id)};}
 async lock(id:string,actor:Actor){canPayroll(actor);const result=await repository.lockRun(id,actor.userId);return{...result,items:await repository.getItems(id)};}
 async unlock(id:string,reason:string,actor:Actor){if(actor.role!=='Super Admin')throw fail(403,'FORBIDDEN','Only Super Admin can unlock a payroll run');if(reason.trim().length<8)throw fail(422,'UNLOCK_REASON_REQUIRED','Unlock reason must contain at least 8 characters');return repository.unlockRun(id,actor.userId,reason.trim());}
 async adjustments(id:string,employeeId:string,input:Record<string,number>,reason:string,actor:Actor){canPayroll(actor);if(reason.trim().length<5)throw fail(422,'REASON_REQUIRED','Adjustment reason must contain at least 5 characters');const item=await repository.getItem(id,employeeId);if(!item)throw fail(404,'NOT_FOUND','Payroll employee not found');const allowed=['bonus','commission','arrears','overtimeHours','absentDays','halfDays','lateMinutes','unpaidLeaveDays','loanInstallment','advanceRecovery','eobi','providentFundPercent'];for(const[key,value]of Object.entries(input)){if(!allowed.includes(key)||!Number.isFinite(value)||value<0)throw fail(422,'VALIDATION_ERROR','Only non-negative payroll adjustment inputs are allowed');}const current=(item.breakdown??{}) as SalaryInputs;if(!current.basicSalary)throw fail(409,'PAYROLL_BREAKDOWN_MISSING','Payroll calculation details are unavailable');const changedFields=Object.keys(input).filter(key=>Number((current as any)[key]??0)!==Number(input[key]));const breakdown=calculateSalary({...current,...input});if(breakdown.net<0)throw fail(422,'NEGATIVE_NET_PAY','Adjustment would create negative net pay');return repository.updateAdjustments(id,employeeId,breakdown as unknown as Record<string,any>,changedFields,reason.trim(),actor.userId);}
 async slips(actor:Actor){if(!['Employee','Manager','HR','Accountant','Super Admin'].includes(actor.role))throw fail(403,'FORBIDDEN','Salary slip access denied');if(actor.role==='Employee'){if(!actor.employeeId)throw fail(403,'ROW_SCOPE_DENIED','Employee profile is not linked');return repository.slips(String(actor.employeeId));}const slips=await repository.slips();if(actor.role==='Manager'){const employees=await repository.employees(),ids=new Set(employees.filter(e=>e.departmentId===actor.departmentId).map(e=>String(e.id)));return slips.filter(s=>ids.has(String(s.employeeId)));}return slips;}
 async slip(id:string,actor:Actor){const slips=await this.slips(actor),slip=slips.find(s=>s.id===id);if(!slip)throw fail(404,'NOT_FOUND','Salary slip not found');return slip;}
}
