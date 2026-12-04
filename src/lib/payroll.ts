export type SalaryInputs = {
  basicSalary:number;houseRent:number;medical:number;transport:number;otherAllowances:number;
  overtimeHours:number;bonus:number;commission:number;absentDays:number;halfDays:number;lateMinutes:number;
  unpaidLeaveDays:number;payableDays:number;workingDays:number;arrears:number;loanInstallment:number;
  advanceRecovery:number;eobi:number;providentFundPercent:number;
  taxSlabs:{from:number;to:number|null;rate:number;label:string}[];
};
export type SalaryBreakdown = SalaryInputs & {
  gross:number;proratedBasic:number;proratedHouseRent:number;proratedMedical:number;proratedTransport:number;proratedOtherAllowances:number;overtimePay:number;absenceDeduction:number;halfDayDeduction:number;
  lateDeduction:number;unpaidLeaveDeduction:number;tax:number;providentFund:number;deductions:number;
  net:number;taxableAnnual:number;taxDetails:{label:string;taxableAmount:number;rate:number;tax:number}[];
};
const whole=(n:number)=>Math.round(Number.isFinite(n)?n:0);
const nonNegative=(n:number)=>Math.max(0,Number(n)||0);
export function progressiveAnnualTax(annualIncome:number,slabs:SalaryInputs['taxSlabs']){
  const ordered=[...slabs].sort((a,b)=>a.from-b.from);let tax=0;
  const details:SalaryBreakdown['taxDetails']=[];
  for(const slab of ordered){
    const lower=Math.max(0,slab.from-(slab.from>0?1:0));
    const upper=slab.to==null?annualIncome:Math.min(annualIncome,slab.to);
    const amount=Math.max(0,upper-lower);
    if(amount>0){const slabTax=amount*nonNegative(slab.rate)/100;tax+=slabTax;details.push({label:slab.label,taxableAmount:whole(amount),rate:slab.rate,tax:whole(slabTax)});}
  }
  return {tax:whole(tax),details};
}
export function calculateSalary(input:SalaryInputs):SalaryBreakdown{
  const basicSalary=nonNegative(input.basicSalary),houseRent=nonNegative(input.houseRent),medical=nonNegative(input.medical),transport=nonNegative(input.transport),otherAllowances=nonNegative(input.otherAllowances);
  const workingDays=Math.max(1,nonNegative(input.workingDays)),payableDays=Math.min(workingDays,nonNegative(input.payableDays));
  const factor=payableDays/workingDays,dailyBasic=basicSalary/30;
  const proratedBasic=whole(basicSalary*factor);
  const proratedHouseRent=whole(houseRent*factor),proratedMedical=whole(medical*factor),proratedTransport=whole(transport*factor),proratedOtherAllowances=whole(otherAllowances*factor);const proratedAllowances=whole(proratedHouseRent+proratedMedical+proratedTransport+proratedOtherAllowances);
  const overtimePay=whole((basicSalary/30/8)*1.5*nonNegative(input.overtimeHours));
  const absenceDeduction=whole(dailyBasic*nonNegative(input.absentDays));
  const halfDayDeduction=whole(dailyBasic*.5*nonNegative(input.halfDays));
  const lateDeduction=whole(dailyBasic*nonNegative(input.lateMinutes)/(8*60));
  const unpaidLeaveDeduction=whole(dailyBasic*nonNegative(input.unpaidLeaveDays));
  const gross=whole(proratedBasic+proratedAllowances+overtimePay+nonNegative(input.bonus)+nonNegative(input.commission)+nonNegative(input.arrears));
  const taxableAnnual=whole(Math.max(0,(proratedBasic+proratedAllowances+overtimePay+nonNegative(input.bonus)+nonNegative(input.commission))*12));
  const {tax,details:taxDetails}=progressiveAnnualTax(taxableAnnual,input.taxSlabs);
  const monthlyTax=whole(tax/12),providentFund=whole(proratedBasic*nonNegative(input.providentFundPercent)/100);
  const deductions=whole(absenceDeduction+halfDayDeduction+lateDeduction+unpaidLeaveDeduction+monthlyTax+nonNegative(input.eobi)+providentFund+nonNegative(input.loanInstallment)+nonNegative(input.advanceRecovery));
  return {...input,basicSalary,houseRent,medical,transport,otherAllowances,gross,proratedBasic,proratedHouseRent,proratedMedical,proratedTransport,proratedOtherAllowances,overtimePay,absenceDeduction,halfDayDeduction,lateDeduction,unpaidLeaveDeduction,tax:monthlyTax,providentFund,deductions,net:whole(gross-deductions),taxableAnnual,taxDetails};
}
export function defaultSalaryInputs(salary:number,settings:{taxSlabs:SalaryInputs['taxSlabs'];providentFundPercent:number;eobiAmount?:number},workingDays=22):SalaryInputs{
  return {basicSalary:whole(salary*.7),houseRent:whole(salary*.14),medical:whole(salary*.06),transport:whole(salary*.06),otherAllowances:whole(salary*.04),overtimeHours:0,bonus:0,commission:0,absentDays:0,halfDays:0,lateMinutes:0,unpaidLeaveDays:0,payableDays:workingDays,workingDays,arrears:0,loanInstallment:0,advanceRecovery:0,eobi:nonNegative(settings.eobiAmount??370),providentFundPercent:settings.providentFundPercent,taxSlabs:settings.taxSlabs};
}
