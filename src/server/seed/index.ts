import {db} from '../db/database';
import {hashDemoPassword} from '../security/jwt';
import {permissionMatrix} from '../../shared/permissions';
import type {BaseRecord} from '../../shared/types';
const stamp=()=>new Date().toISOString();
const row=(id:string,fields:Record<string,unknown>={}):BaseRecord=>({id,version:1,createdAt:stamp(),updatedAt:stamp(),createdBy:'seed',updatedBy:'seed',deletedAt:null,...fields});
const departments=['Leadership','Engineering','Human Resources','Finance','Marketing','Operations','Customer Support','Administration'];
const people=['Ayesha Khan','Muhammad Ahmed','Fatima Noor','Ali Raza','Hira Malik','Usman Tariq','Zainab Shah','Hamza Siddiqui','Bilal Hussain','Sana Iqbal','Maryam Ali','Omar Farooq','Ahmed Raza','Noor Fatima','Hassan Malik','Iqra Shah','Danish Ali','Maham Khan','Saad Ahmed','Amna Tariq','Zoya Hussain','Taha Siddiqui','Sara Javed','Fahad Noor','Areeba Malik','Talha Raza','Laiba Ahmed','Arham Khan','Muneeb Shah','Eman Ali','Rayan Tariq','Hafsa Noor','Abdullah Malik','Mariam Siddiqui','Zain Ahmed','Anaya Khan','Ibrahim Raza','Mehwish Ali','Kashif Hussain','Sadia Farooq','Sameer Shah','Aiman Tariq','Rida Ahmed','Adeel Khan','Misha Noor'];
export async function seedDemoData(){
 const users=db.tableFor('users');if(await users.count())return;
 const roles=db.tableFor('roles'),permissions=db.tableFor('role_permissions'),depts=db.tableFor('departments'),designations=db.tableFor('designations'),employees=db.tableFor('employees');
 const passwordHash=await hashDemoPassword('demo1234');
 await db.transaction('rw',[users,roles,permissions,depts,designations,employees],async()=>{
  const roleNames=['Super Admin','HR','Manager','Accountant','Employee'];
  for(let i=0;i<roleNames.length;i++)await roles.add(row('ROLE-'+(i+1),{name:roleNames[i]}));
  for(const [role,modules] of Object.entries(permissionMatrix))for(const [module,actions] of Object.entries(modules))for(const action of actions??[])await permissions.add(row('PERM-'+role+'-'+module+'-'+action,{role,module,action}));
  for(let i=0;i<departments.length;i++)await depts.add(row('DEP-'+String(i+1).padStart(3,'0'),{name:departments[i],parentId:null}));
  for(let i=0;i<8;i++)await designations.add(row('DES-'+String(i+1).padStart(3,'0'),{name:['Director','Software Engineer','HR Executive','Accountant','Marketing Executive','Operations Officer','Support Specialist','Administrator'][i],departmentId:'DEP-'+String(i+1).padStart(3,'0')}));
  for(let i=0;i<people.length;i++){const id='EMP-'+String(i+1).padStart(4,'0');await employees.add(row(id,{employeeCode:id,name:people[i],email:people[i].toLowerCase().replace(/ /g,'.')+'@paylime.pk',phone:'0300-'+String(1000000+i).slice(-7),cnic:'35202-'+String(1000000+i).padStart(7,'0')+'-'+(i%9+1),departmentId:'DEP-'+String(i%8+1).padStart(3,'0'),designationId:'DES-'+String(i%8+1).padStart(3,'0'),salary:45000+i*2500,status:i%13===0?'probation':'active',joinDate:'2024-03-15'}));}
  const demo=[['USR-0001','Abid Ali','admin@paylime.pk','Super Admin',null,null],['USR-0002','Sana Iqbal','hr@paylime.pk','HR','EMP-0010','DEP-003'],['USR-0003','Bilal Hussain','manager@paylime.pk','Manager','EMP-0009','DEP-002'],['USR-0004','Maryam Ali','accounts@paylime.pk','Accountant','EMP-0011','DEP-004'],['USR-0005','Ayesha Khan','employee@paylime.pk','Employee','EMP-0001','DEP-002']] as const;
  for(const [id,name,email,role,employeeId,departmentId] of demo)await users.add(row(id,{name,email,role,employeeId,departmentId,passwordHash,active:true}));
 });
}
