import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ShoppingCart, Tag, Trash2, Truck, Warehouse, BadgeIndianRupee } from 'lucide-react';
import { EmptyState, PageHeader, Tabs } from '../components/ui';
import { useActions } from '../components/actions';
import { useAuth } from '../lib/auth';
import { DB, notificationsFor } from '../lib/store';
import { ago, cn } from '../lib/utils';

const ICON: any = { sale: ShoppingCart, lowprice: Tag, delivery: Truck, stock: Warehouse, price: BadgeIndianRupee };
export default function Notifications() {
  const { user } = useAuth(); const A = useActions(); const go = useNavigate(); const [tab, setTab] = useState('all');
  const all = notificationsFor(user); const unread = all.filter(n => !n.readBy.includes(user.id));
  const rows = tab === 'all' ? all : unread;
  const open = (n: any) => {
    if (!n.readBy.includes(user.id)) DB.update('notifications', n.id, (r: any) => r.readBy.push(user.id));
    const ref = n.ref || '';
    if (ref.startsWith('SR-')) A.viewSale(ref); else if (ref.startsWith('LP-')) A.viewLP(ref); else if (ref.startsWith('DL-')) A.viewDelivery(ref);
    else if (n.kind === 'stock') go('/stock'); else if (n.kind === 'price') go('/pricelist');
  };
  return (
    <>
      <PageHeader title="Notifications" subtitle="Updates about requests, deliveries, prices and stock." actions={unread.length > 0 && <button className="btn btn-ghost" onClick={() => unread.forEach(n => DB.update('notifications', n.id, (r: any) => r.readBy.push(user.id)))}><CheckCheck size={16} />Mark all as read</button>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'all', label: 'All', count: all.length }, { key: 'unread', label: 'Unread', count: unread.length }]} />
      <div className="card mt-4 divide-y divide-slate-100 overflow-hidden">
        {rows.length === 0 ? <EmptyState icon={Bell} title="No notifications" message="You are all caught up." /> : rows.slice(0, 100).map(n => { const I = ICON[n.kind] || Bell; const rd = n.readBy.includes(user.id); return (
          <button key={n.id} onClick={() => open(n)} className={cn('w-full text-left px-5 py-4 flex gap-4 hover:bg-slate-50 transition', !rd && 'bg-brand-50/40')}>
            <span className={cn('size-10 rounded-xl grid place-items-center shrink-0', rd ? 'bg-slate-100 text-slate-500' : 'bg-brand-100 text-brand-700')}><I size={18} /></span>
            <span className="flex-1 min-w-0"><span className="block font-semibold text-sm">{n.title}</span><span className="block text-sm text-slate-600">{n.message}</span><span className="block text-xs text-slate-400 mt-1">{ago(n.createdAt)}</span></span>
            {!rd && <span className="size-2.5 rounded-full bg-brand-600 mt-2 shrink-0" />}<span role="button" aria-label="Delete" data-tip="Delete" className="size-8 rounded-lg grid place-items-center text-red-600 bg-red-50 hover:bg-red-100 shrink-0" onClick={e => { e.stopPropagation(); DB.update('notifications', n.id, (r: any) => { (r.hiddenBy = r.hiddenBy || []).push(user.id); }); }}><Trash2 size={16} /></span></button>); })}
      </div>
    </>
  );
}
