import {describe,expect,it} from 'vitest';
import {calculateSalary,progressiveAnnualTax,type SalaryInputs} from '../src/lib/payroll';
import {deriveAttendanceMetrics,clockMinutes} from '../src/lib/attendance';

const slabs=[{from:0,to:600000,rate:0,label:'0%'},{from:600001,to:1200000,rate:2.5,label:'2.5%'},{from:1200001,to:null,rate:5,label:'5%'}];
const base=(patch:Partial<SalaryInputs>={}):SalaryInputs=>({basicSalary:30000,houseRent:5000,medical:2000,transport:1000,otherAllowances:2000,overtimeHours:0,bonus:0,commission:0,absentDays:0,halfDays:0,lateMinutes:0,unpaidLeaveDays:0,payableDays:30,workingDays:30,arrears:0,loanInstallment:0,advanceRecovery:0,eobi:0,providentFundPercent:0,taxSlabs:[{from:0,to:null,rate:0,label:'No tax'}],...patch});

describe('PayLime payroll engine',()=>{
 it('calculates gross earnings and every configured deduction using the basic/30 daily rate',()=>{
  const result=calculateSalary(base({overtimeHours:8,bonus:1000,commission:500,arrears:200,absentDays:1,halfDays:1,lateMinutes:60,unpaidLeaveDays:1,eobi:370,providentFundPercent:5,loanInstallment:1000,advanceRecovery:500}));
  expect(result.gross).toBe(43200);
  expect(result.absenceDeduction).toBe(1000);
  expect(result.halfDayDeduction).toBe(500);
  expect(result.lateDeduction).toBe(125);
  expect(result.unpaidLeaveDeduction).toBe(1000);
  expect(result.providentFund).toBe(1500);
  expect(result.deductions).toBe(5995);
  expect(result.net).toBe(37205);
 });
 it('pro-rates base salary and allowances for a mid-period joiner or resignee',()=>{
  const result=calculateSalary(base({payableDays:11,workingDays:22}));
  expect(result.proratedBasic).toBe(15000);
  expect(result.proratedHouseRent).toBe(2500);
  expect(result.proratedMedical).toBe(1000);
  expect(result.proratedTransport).toBe(500);
  expect(result.proratedOtherAllowances).toBe(1000);
  expect(result.gross).toBe(20000);
 });
 it('calculates progressive annual tax by marginal slab and rounds to whole PKR',()=>{
  const result=progressiveAnnualTax(1300000,slabs);
  expect(result.tax).toBe(20000);
  expect(result.details.map(x=>x.taxableAmount)).toEqual([600000,600000,100000]);
 });
 it('does not create negative earnings or deductions from negative input values',()=>{
  const result=calculateSalary(base({basicSalary:-5000,absentDays:-2,bonus:-100,loanInstallment:-500}));
  expect(result.gross).toBe(10000);
  expect(result.absenceDeduction).toBe(0);
  expect(result.net).toBeGreaterThanOrEqual(0);
 });
});

describe('Attendance calculations used by payroll preview',()=>{
 const common={employeeId:'E-1',periodStart:'2026-12-01',periodEnd:'2026-12-05',cutoffDate:'2026-12-05',weeklyOffDays:[0,6],holidays:['2026-12-03'],shiftStart:'09:00',shiftEnd:'18:00',graceMinutes:10,halfDayHours:4};
 it('counts late minutes, overtime and half-days while excluding off-days and holidays',()=>{
  const result=deriveAttendanceMetrics({...common,employmentStart:'2026-12-02',employmentEnd:'2026-12-04',attendance:[{employeeId:'E-1',date:'2026-12-02',status:'Late',checkIn:'09:20 AM',checkOut:'07:00 PM'},{employeeId:'E-1',date:'2026-12-04',status:'Present',checkIn:'09:00',checkOut:'12:00'}],approvedLeave:[]});
  expect(result.workingDays).toBe(3);
  expect(result.payableDays).toBe(2);
  expect(result.absentDays).toBe(0);
  expect(result.lateMinutes).toBe(10);
  expect(result.overtimeHours).toBe(1);
  expect(result.halfDays).toBe(1);
 });
 it('marks a missing attendance record on an elapsed working day as absent',()=>{
  const result=deriveAttendanceMetrics({...common,cutoffDate:'2026-12-04',employmentStart:'2026-12-01',attendance:[{employeeId:'E-1',date:'2026-12-02',status:'Present',checkIn:'09:00',checkOut:'18:00'}],approvedLeave:[]});
  expect(result.absentDays).toBe(2);
 });
 it('deducts approved unpaid leave separately and does not double-count it as absence',()=>{
  const result=deriveAttendanceMetrics({...common,employmentStart:'2026-12-01',attendance:[],approvedLeave:[{employeeId:'E-1',startDate:'2026-12-02',endDate:'2026-12-02',status:'Approved',type:'Unpaid leave'}]});
  expect(result.unpaidLeaveDays).toBe(1);
  expect(result.absentDays).toBe(2);
 });
 it('parses 12-hour and 24-hour attendance times safely',()=>{
  expect(clockMinutes('09:30 AM')).toBe(570);
  expect(clockMinutes('07:15 PM')).toBe(1155);
  expect(clockMinutes('18:00')).toBe(1080);
  expect(clockMinutes('bad')).toBeNull();
  expect(clockMinutes('00:30 AM')).toBeNull();
  expect(clockMinutes('13:30 PM')).toBeNull();
  expect(clockMinutes('24:00')).toBeNull();
 });
});
