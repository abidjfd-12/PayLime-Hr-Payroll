import{DexieRepository}from'./dexieRepository';
export class ReportsRepository{
 private r=(name:any)=>new DexieRepository(name);
 employees(){return this.r('employees').list({page:1,pageSize:100}).then(x=>x.data);}
 payrollRuns(){return this.r('payroll_runs').list({page:1,pageSize:100}).then(x=>x.data);}
 payrollItems(){return this.r('payroll_items').list({page:1,pageSize:100}).then(x=>x.data);}
 attendance(){return this.r('attendance_records').list({page:1,pageSize:100}).then(x=>x.data);}
 leaves(){return this.r('leave_requests').list({page:1,pageSize:100}).then(x=>x.data);}
 loans(){return this.r('loans').list({page:1,pageSize:100}).then(x=>x.data);}
}
