import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import * as XLSX from 'xlsx';
import { format, parseISO, isValid } from 'date-fns';

export const pkr=(value:number)=>`PKR ${Math.round(Number(value)||0).toLocaleString('en-PK')}`;
export const generateId=(prefix:string,next:number)=>`${prefix}-${String(next).padStart(4,'0')}`;
export const payrollId=(date=new Date())=>`PR-${format(date,'yyyy-MM')}`;
export const formatDate=(value:string|Date,pattern='dd MMM yyyy')=>{const date=value instanceof Date?value:parseISO(value);return isValid(date)?format(date,pattern):'—';};
export const maskCnic=(value:string)=>{const digits=value.replace(/\D/g,'').slice(0,13);return digits.length>5?digits.slice(0,5)+'-'+digits.slice(5,12)+(digits.length>12?'-'+digits.slice(12):''):digits;};
export const cnicSchema=z.string().transform(v=>v.replace(/\D/g,'')).refine(v=>/^\d{13}$/.test(v),'Enter a valid 13-digit CNIC.');
export const phoneSchema=z.string().transform(v=>v.replace(/[\s-]/g,'')).refine(v=>/^03\d{2}-?\d{7}$/.test(v),'Enter a Pakistani mobile number (03XX-XXXXXXX).');
export const employeeSchema=z.object({name:z.string().trim().min(2,'Enter the employee name.'),email:z.string().trim().email('Enter a valid email.'),department:z.string().min(1,'Choose a department.'),role:z.string().min(1,'Choose a designation.'),salary:z.coerce.number().min(0,'Salary cannot be negative.'),status:z.enum(['Active','On leave','Probation','Inactive']).default('Active')});
export const leaveSchema=z.object({type:z.string().min(1,'Choose a leave type.'),startDate:z.string().min(1,'Choose a start date.'),endDate:z.string().min(1,'Choose an end date.'),reason:z.string().trim().min(5,'Please add a short reason.')}).refine(v=>v.endDate>=v.startDate,{message:'End date must be on or after start date.',path:['endDate']});
export const attendanceCorrectionSchema=z.object({date:z.string().min(1),newIn:z.string().min(1),newOut:z.string().min(1),reason:z.string().trim().min(5)});
export const departmentSchema=z.object({name:z.string().trim().min(2),head:z.string().optional(),parentId:z.string().nullable().optional()});
export const useZodForm = undefined;
export function useTable<T extends Record<string,any>>(rows:T[],options:{searchKeys?:string[];filterKeys?:string[];pageSize?:number;initialSort?:string}={}){
 const [params,setParams]=useSearchParams();const query=params.get('q')||'';const page=Math.max(1,Number(params.get('page')||1));const sort=params.get('sort')||options.initialSort||'';const direction=params.get('dir')||'asc';
 const filters=useMemo(()=>Object.fromEntries([...params.entries()].filter(([k])=>k.startsWith('f_'))),[params]);
 const setParam=(key:string,value:string)=>{const next=new URLSearchParams(params);if(value)next.set(key,value);else next.delete(key);if(key!=='page')next.delete('page');setParams(next,{replace:true});};
 const filtered=useMemo(()=>{let result=[...rows];if(query){const q=query.toLowerCase();result=result.filter(row=>(options.searchKeys||Object.keys(row)).some(k=>String(row[k]??'').toLowerCase().includes(q)));}for(const [key,value] of Object.entries(filters)){const field=key.slice(2);result=result.filter(row=>String(row[field]??'')===value);}if(sort)result.sort((a,b)=>String(a[sort]??'').localeCompare(String(b[sort]??''),undefined,{numeric:true})*(direction==='desc'?-1:1));return result;},[rows,query,filters,sort,direction,options.searchKeys]);
 const size=options.pageSize||10;const pages=Math.max(1,Math.ceil(filtered.length/size));const pageRows=filtered.slice((page-1)*size,page*size);
 return {rows:pageRows,allRows:filtered,page,pages,total:filtered.length,query,filters,sort,direction,activeFilterCount:Object.keys(filters).length,setSearch:(v:string)=>setParam('q',v),setFilter:(key:string,value:string)=>setParam('f_'+key,value),setSort:(key:string)=>{const next=sort===key&&direction==='asc'?'desc':'asc';setParam('sort',key);setParam('dir',next);},setPage:(v:number)=>{const next=new URLSearchParams(params);next.set('page',String(v));setParams(next,{replace:true});},clearFilters:()=>setParams(new URLSearchParams(query?{q:query}:{}),{replace:true})};
}
export function exportToExcel(rows:Record<string,unknown>[],filename='paylime-export.xlsx'){const sheet=XLSX.utils.json_to_sheet(rows);const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,sheet,'PayLime');XLSX.writeFile(book,filename);}
export function exportToCSV(rows:Record<string,unknown>[],filename='paylime-export.csv'){const sheet=XLSX.utils.json_to_sheet(rows);const csv=XLSX.utils.sheet_to_csv(sheet);const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);}
export function demoPdf(title:string){document.title=title;window.print();}
