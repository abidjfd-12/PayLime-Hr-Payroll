import 'fake-indexeddb/auto';
import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
import {db} from '../src/server/db/database';
import {seedDemoData} from '../src/server/seed';
import {apiRequest,setSession} from '../src/api/client';
import {phase2Api} from '../src/api/phase2';
import {phase3Api} from '../src/api/phase3';
import {inspectLocalBackend} from '../src/features/system/BackendHealthPage';
import {authStore,type DemoUser} from '../src/state';
import {issueSession} from '../src/server/services/auth';

const users:Record<string,DemoUser>={
 admin:{id:'USR-0001',name:'Admin',email:'admin@paylime.pk',password:'demo1234',role:'Super Admin',employeeId:null,department:'Leadership',active:true},
 hr:{id:'USR-0002',name:'Sana Iqbal',email:'hr@paylime.pk',password:'demo1234',role:'HR',employeeId:'EMP-0010',department:'Human Resources',active:true},
 employee:{id:'USR-0005',name:'Ayesha Khan',email:'employee@paylime.pk',password:'demo1234',role:'Employee',employeeId:'EMP-0001',department:'Engineering',active:true}
};
async function assume(user:DemoUser){authStore.setState({user,role:user.role,authenticated:true});const departmentId=user.role==='HR'?'DEP-003':user.role==='Employee'||user.role==='Manager'?'DEP-002':user.role==='Accountant'?'DEP-004':null;setSession(await issueSession({userId:user.id,name:user.name,role:user.role,employeeId:user.employeeId,departmentId}));}
beforeEach(async()=>{setSession(null);await db.delete();await db.open();await seedDemoData();await assume(users.admin);});
afterEach(async()=>{setSession(null);await db.delete();});

describe('direct service integration',()=>{
 it('authenticates without HTTP and returns the persisted session',async()=>{const fetchSpy=vi.spyOn(globalThis,'fetch');const response=await apiRequest<any>('/auth/login',{method:'POST',body:JSON.stringify({email:'admin@paylime.pk',password:'demo1234'})});expect(response.data.user.email).toBe('admin@paylime.pk');expect(response.data.accessToken).toBeTruthy();expect(fetchSpy).not.toHaveBeenCalled();fetchSpy.mockRestore();});
 it('serves employee pagination and enforces employee self-scope through direct services',async()=>{const all=await apiRequest<any>('/employees?page=1&pageSize=100');expect(all.meta.total).toBe(45);await assume(users.employee);const own=await apiRequest<any>('/employees?page=1&pageSize=100');expect(own.meta.total).toBe(1);expect(own.data[0].id).toBe('EMP-0001');});
 it('runs Phase 3 reports through domain services and exposes local backend health',async()=>{await assume(users.admin);const report=await phase3Api.reports('headcount','2026-12');expect((report as any).data.rows.length).toBe(45);const health=await inspectLocalBackend();expect(health.database).toBe('available');expect(health.tables.length).toBeGreaterThan(0);});
 it('completes leave creation and approval through direct domain services',async()=>{await assume(users.employee);const created=await phase2Api.createLeave({employeeId:'EMP-0001',leaveTypeId:'LT-01',startDate:'2026-12-07',endDate:'2026-12-08',reason:'Family event'});const request=(created as any).data;expect(request.id).toBeTruthy();await assume(users.hr);const approved=await phase2Api.approveLeave(request.id,'Approved');expect((approved as any).data.status).toBe('Approved');});
 it('automatically refreshes expired access tokens and revokes persisted sessions without HTTP',async()=>{const login=await apiRequest<any>('/auth/login',{method:'POST',body:JSON.stringify({email:'admin@paylime.pk',password:'demo1234'})});setSession({accessToken:'expired.access.token',refreshToken:login.data.refreshToken});const me=await apiRequest<any>('/auth/me');expect(me.data.email).toBe('admin@paylime.pk');const refreshed=await apiRequest<any>('/auth/refresh',{method:'POST',body:JSON.stringify({refreshToken:login.data.refreshToken})});expect(refreshed.data.accessToken).toBeTruthy();await apiRequest('/auth/logout',{method:'POST',body:'{}'});await expect(apiRequest('/auth/refresh',{method:'POST',body:JSON.stringify({refreshToken:login.data.refreshToken})})).rejects.toMatchObject({status:401,code:'UNAUTHORIZED'});});
});
