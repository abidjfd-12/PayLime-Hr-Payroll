import{useQuery,useMutation,useQueryClient}from'@tanstack/react-query';import{api}from'./client';
export type ResourcePage<T=Record<string,unknown>>={data:T[];meta?:{page:number;pageSize:number;total:number;totalPages:number}};
const query=(params:Record<string,unknown>={})=>{const search=new URLSearchParams();for(const[k,v]of Object.entries(params))if(v!==undefined&&v!==null&&v!=='')search.set(k,String(v));return search.toString();};
export const resourceApi={
 list:<T=Record<string,unknown>>(resource:string,params:Record<string,unknown>={})=>api.get<ResourcePage<T>>('/'+resource+(query(params)?'?'+query(params):'')),
 get:<T=Record<string,unknown>>(resource:string,id:string)=>api.get<{data:T}>('/'+resource+'/'+encodeURIComponent(id)),
 create:<T=Record<string,unknown>>(resource:string,body:unknown)=>api.post<{data:T}>('/'+resource,body),
 update:<T=Record<string,unknown>>(resource:string,id:string,body:unknown,version:number)=>api.patch<{data:T}>('/'+resource+'/'+encodeURIComponent(id),body,version),
 remove:<T=unknown>(resource:string,id:string)=>api.delete<{data:T}>('/'+resource+'/'+encodeURIComponent(id))
};
export function useResourceList<T=Record<string,unknown>>(resource:string,params:Record<string,unknown>={},enabled=true){return useQuery({queryKey:['paylime','resource',resource,params],queryFn:()=>resourceApi.list<T>(resource,params),enabled});}
export function useResourceMutation<TInput>(resource:string,action:'create'|'update'|'delete'){const client=useQueryClient();return useMutation({mutationFn:async(input:TInput)=>{const v=input as any;if(action==='create')return resourceApi.create(resource,v);if(action==='update')return resourceApi.update(resource,v.id,v.body,v.version??1);return resourceApi.remove(resource,v.id);},onSuccess:()=>client.invalidateQueries({queryKey:['paylime','resource',resource]})});}
