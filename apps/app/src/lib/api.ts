import { Platform } from 'react-native';
import type { Role } from './session';
import { previewApi } from './preview-api';

const base = process.env.EXPO_PUBLIC_API_URL || (Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://127.0.0.1:4000');
export type Lot = {id:string;organisationId:string;siteId:string;material:string;description:string;quantityKg:number;availableKg:number;pricePerKg:number|null;condition:string;status:string;createdAt:string};
export type Inquiry = {id:string;lot_id:string;buyer_id:string;quantity_kg:string|number;message:string;status:string;material:string};
export type Order = {id:string;lot_id:string;seller_id:string;buyer_id:string;quantity_kg:string|number;status:string;material:string};
export async function api<T>(role: Role, path: string, options?: {method?:string; body?:unknown}): Promise<T> {
  if (process.env.EXPO_PUBLIC_DEMO_PREVIEW === 'true' && Platform.OS === 'web') {
    return previewApi<T>(role, path, options);
  }
  const response = await fetch(`${base}${path}`, {
    method: options?.method || 'GET',
    headers: {'content-type':'application/json','x-demo-actor':role},
    body: options?.body === undefined ? undefined : JSON.stringify(options.body),
  });
  let result: any;
  try { result = await response.json(); } catch { throw new Error('Server response could not be read.'); }
  if (!response.ok) throw new Error(result.message || `Request failed (${response.status})`);
  return result as T;
}
export function errorMessage(error: unknown) { return error instanceof Error ? error.message : 'Please try again.'; }
