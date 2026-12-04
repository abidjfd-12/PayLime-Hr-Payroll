export type SalaryInputs = {
  basicSalary: number;
  houseRent: number;
  medical: number;
  transport: number;
  otherAllowances: number;
  overtimeHours: number;
  bonus: number;
  commission: number;
  absentDays: number;
  lateMinutes: number;
  unpaidLeaveDays: number;
  payableDays: number;
  workingDays: number;
  arrears: number;
  loanInstallment: number;
  advanceRecovery: number;
  eobi: number;
  providentFundPercent: number;
  taxSlabs: { from: number; to: number | null; rate: number; label: string }[];
};
export type SalaryBreakdown = SalaryInputs & {
  gross: number;
  proratedBasic: number;
  overtimePay: number;
  absenceDeduction: number;
  lateDeduction: number;
  unpaidLeaveDeduction: number;
  tax: number;
  providentFund: number;
  deductions: number;
  net: number;
  taxableAnnual: number;
  taxDetails: { label: string; taxableAmount: number; rate: number; tax: number }[];
};
const whole = (n: number) => Math.round(Number.isFinite(n) ? n : 0);
const nonNegative = (n: number) => Math.max(0, Number(n) || 0);
export function progressiveAnnualTax(annualIncome: number, slabs: SalaryInputs['taxSlabs']) {
  const ordered = [...slabs].sort((a,b)=>a.from-b.from);
  let tax = 0;
  const details: SalaryBreakdown['taxDetails'] = [];
  for (const slab of ordered) {
    const lower = Math.max(0, slab.from);
    const upper = slab.to == null ? annualIncome : Math.min(annualIncome, slab.to);
    const taxableAmount = Math.max(0, Math.min(annualIncome, upper) - lower + (lower === 0 ? 0 : 1));
    const amount = Math.min(taxableAmount, Math.max(0, annualIncome-lower));
    if (amount > 0) {
      const slabTax = amount * Math.max(0, slab.rate) / 100;
      tax += slabTax;
      details.push({label:slab.label,taxableAmount:whole(amount),rate:slab.rate,tax:whole(slabTax)});
    }
  }
  return { tax: whole(tax), details };
}
export function calculateSalary(input: SalaryInputs): SalaryBreakdown {
  const basicSalary=nonNegative(input.basicSalary), houseRent=nonNegative(input.houseRent), medical=nonNegative(input.medical), transport=nonNegative(input.transport), otherAllowances=nonNegative(input.otherAllowances);
  const workingDays=Math.max(1,nonNegative(input.workingDays));
  const payableDays=Math.min(workingDays,nonNegative(input.payableDays));
  const dailyRate=(basicSalary+houseRent+medical+transport+otherAllowances)/workingDays;
  const proratedFactor=payableDays/workingDays;
  const proratedBasic=whole(basicSalary*proratedFactor);
  const overtimePay=whole((basicSalary/workingDays/8)*1.5*nonNegative(input.overtimeHours));
  const absenceDeduction=whole(dailyRate*Math.min(workingDays,nonNegative(input.absentDays)));
  const lateDeduction=whole((basicSalary/workingDays/8/60)*nonNegative(input.lateMinutes));
  const unpaidLeaveDeduction=whole(dailyRate*Math.min(workingDays,nonNegative(input.unpaidLeaveDays)));
  const proratedEarnings=whole((houseRent+medical+transport+otherAllowances)*proratedFactor);
  const gross=whole(proratedBasic+proratedEarnings+overtimePay+nonNegative(input.bonus)+nonNegative(input.commission)+nonNegative(input.arrears));
  const taxableAnnual=whole(Math.max(0,(proratedBasic+proratedEarnings+overtimePay+nonNegative(input.bonus)+nonNegative(input.commission))*12));
  const {tax,taxDetails}=progressiveAnnualTax(taxableAnnual,input.taxSlabs);
  const monthlyTax=whole(tax/12);
  const providentFund=whole(proratedBasic*nonNegative(input.providentFundPercent)/100);
  const deductions=whole(absenceDeduction+lateDeduction+unpaidLeaveDeduction+monthlyTax+nonNegative(input.eobi)+providentFund+nonNegative(input.loanInstallment)+nonNegative(input.advanceRecovery));
  return {...input,basicSalary,houseRent,medical,transport,otherAllowances,gross,proratedBasic,overtimePay,absenceDeduction,lateDeduction,unpaidLeaveDeduction,tax:monthlyTax,providentFund,deductions,net:whole(gross-deductions),taxableAnnual,taxDetails};
}
export function defaultSalaryInputs(salary:number,settings:{taxSlabs:SalaryInputs['taxSlabs'];providentFundPercent:number},workingDays=22):SalaryInputs {
  return {basicSalary:whole(salary*.7),houseRent:whole(salary*.14),medical:whole(salary*.06),transport:whole(salary*.06),otherAllowances:whole(salary*.04),overtimeHours:0,bonus:0,commission:0,absentDays:0,lateMinutes:0,unpaidLeaveDays:0,payableDays:workingDays,workingDays,arrears:0,loanInstallment:0,advanceRecovery:0,eobi:370,providentFundPercent:settings.providentFundPercent,taxSlabs:settings.taxSlabs};
}
