import type {ReactNode,ButtonHTMLAttributes} from 'react';
import {authStore,hasPermission} from '../../state';
import type {ModuleName,ActionName} from '../../state';
export function PermissionGate({module,action='view',children,fallback=null}:{module:ModuleName;action?:ActionName;children:ReactNode;fallback?:ReactNode}){const role=authStore(s=>s.role);return hasPermission(role,module,action)?<>{children}</>:<>{fallback}</>;}
export function PermissionButton({module,action='create',children,...props}:{module:ModuleName;action?:ActionName;children:ReactNode}&ButtonHTMLAttributes<HTMLButtonElement>){const role=authStore(s=>s.role);return <button {...props} disabled={props.disabled||!hasPermission(role,module,action)} title={!hasPermission(role,module,action)?'Your role cannot perform this action':props.title}>{children}</button>;}
