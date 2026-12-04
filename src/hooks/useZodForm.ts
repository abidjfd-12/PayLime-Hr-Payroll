import { useForm } from 'react-hook-form';
import type { FieldValues,DefaultValues,Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ZodType } from 'zod';
export function useZodForm<T extends FieldValues>(schema:ZodType<T>,defaultValues:DefaultValues<T>){return useForm<T>({resolver:zodResolver(schema) as Resolver<T>,defaultValues,mode:'onBlur'});}
