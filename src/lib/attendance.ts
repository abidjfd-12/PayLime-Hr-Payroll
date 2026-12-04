export type AttendanceLike={employeeId:string;date:string;status?:string;checkIn?:string;checkOut?:string;kind?:string};
export type LeaveLike={employeeId:string;startDate?:string;endDate?:string;status?:string;type?:string};
export type AttendanceMetrics={workingDays:number;payableDays:number;absentDays:number;halfDays:number;lateMinutes:number;overtimeHours:number;unpaidLeaveDays:number};
export function clockMinutes(value?:string):number|null{
  const match=String(value||'').trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if(!match)return null;
  let hour=Number(match[1]);const minute=Number(match[2]);const meridiem=(match[3]||'').toUpperCase();
  if(minute>59||hour>(meridiem?12:23)||hour<(meridiem?1:0))return null;
  if(meridiem==='AM')hour=hour%12;
  if(meridiem==='PM')hour=hour%12+12;
  return hour*60+minute;
}
const iso=(d:Date)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const addDays=(d:Date,n:number)=>{const next=new Date(d);next.setDate(next.getDate()+n);return next;};
export function deriveAttendanceMetrics(input:{
 employeeId:string;periodStart:string;periodEnd:string;cutoffDate:string;employmentStart?:string;employmentEnd?:string;
 weeklyOffDays:number[];holidays:string[];shiftStart:string;shiftEnd:string;graceMinutes:number;halfDayHours:number;
 attendance:AttendanceLike[];approvedLeave:LeaveLike[];
}):AttendanceMetrics{
 const start=new Date(input.periodStart+'T12:00:00'),end=new Date(input.periodEnd+'T12:00:00');
 const employedFrom=input.employmentStart?new Date(input.employmentStart+'T12:00:00'):start;
 const employedTo=input.employmentEnd?new Date(input.employmentEnd+'T12:00:00'):end;
 const cutoff=new Date(input.cutoffDate+'T12:00:00');
 const shiftStart=clockMinutes(input.shiftStart)??540,shiftEnd=clockMinutes(input.shiftEnd)??1080;
 const result:AttendanceMetrics={workingDays:0,payableDays:0,absentDays:0,halfDays:0,lateMinutes:0,overtimeHours:0,unpaidLeaveDays:0};
 for(let day=start;day<=end;day=addDays(day,1)){
  const date=iso(day);
  if(input.weeklyOffDays.includes(day.getDay())||input.holidays.includes(date))continue;
  result.workingDays++;
  if(day<employedFrom||day>employedTo)continue;
  result.payableDays++;
  if(day>cutoff)continue;
  const leave=input.approvedLeave.find(x=>x.employeeId===input.employeeId&&x.status==='Approved'&&!!x.startDate&&!!x.endDate&&date>=x.startDate&&date<=x.endDate);
  if(leave){if(String(leave.type||'').toLowerCase().includes('unpaid'))result.unpaidLeaveDays++;continue;}
  const row=input.attendance.find(x=>x.employeeId===input.employeeId&&x.date===date&&x.kind!=='correction');
  if(!row||row.status==='Absent'){result.absentDays++;continue;}
  if(row.status==='On leave')continue;
  const checkIn=clockMinutes(row.checkIn),checkOut=clockMinutes(row.checkOut);
  let duration=0;
  if(checkIn!==null&&checkOut!==null){duration=checkOut-checkIn;if(duration<0)duration+=1440;}
  if(row.status==='Half day'||(duration>0&&duration<input.halfDayHours*60))result.halfDays++;
  if(checkIn!==null)result.lateMinutes+=Math.max(0,checkIn-shiftStart-Math.max(0,input.graceMinutes));
  if(checkOut!==null){let endMinute=checkOut;if(endMinute<shiftStart)endMinute+=1440;let expectedEnd=shiftEnd;if(expectedEnd<shiftStart)expectedEnd+=1440;result.overtimeHours+=Math.max(0,endMinute-expectedEnd)/60;}
 }
 result.overtimeHours=Math.round(result.overtimeHours*100)/100;
 return result;
}
