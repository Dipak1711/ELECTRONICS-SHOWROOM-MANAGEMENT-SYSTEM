import { useAuth, inScope } from './auth';
import { DB } from './store';

/* Records the signed-in user is allowed to see: their branch only, and for Branch Staff only their own. */
export function useVisible(name: string): any[] {
  const { scope, user } = useAuth();
  let rows = inScope(DB.all(name), scope);
  if (user.role === 'branch_staff') {
    if (name === 'sales') rows = rows.filter(r => r.staffId === user.id);
    else if (name === 'payments') { const ids = new Set(DB.all('sales').filter((s: any) => s.staffId === user.id).map((s: any) => s.id)); rows = rows.filter(r => ids.has(r.saleId)); }
    else if (['sale_requests', 'low_price_requests', 'delivery_requests'].includes(name)) rows = rows.filter(r => r.createdBy === user.id || r.staffId === user.id);
  }
  if (user.role === 'delivery_staff') rows = rows.filter(r => name === 'delivery_requests' && r.staffId === user.id);
  return rows;
}
export const byDateDesc = (k = 'createdAt') => (a: any, b: any) => String(b[k]).localeCompare(String(a[k]));
