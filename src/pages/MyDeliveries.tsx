import React, { useState } from 'react';
import { CalendarClock, CheckCircle2, MapPin, Package, Phone, Play, PackageCheck, Truck, Wrench } from 'lucide-react';
import { Badge, EmptyState, PageHeader, Tabs } from '../components/ui';
import { useActions } from '../components/actions';
import { useVisible, byDateDesc } from '../lib/hooks';
import { Q } from '../lib/store';
import { fmtDate, fmtDateTime } from '../lib/utils';

export function MyDeliveries() {
  const A = useActions(); const all = useVisible('delivery_requests').filter(d => ['Assigned', 'Out for Delivery'].includes(d.status)).sort((a, b) => a.date.localeCompare(b.date));
  const [tab, setTab] = useState('all');
  const rows = all.filter(d => tab === 'all' || d.status === tab);
  return (
    <>
      <PageHeader title="My Deliveries" subtitle="Deliveries assigned to you. Tap a card for full details." />
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'all', label: 'All', count: all.length }, { key: 'Assigned', label: 'To Deliver', count: all.filter(d => d.status === 'Assigned').length }, { key: 'Out for Delivery', label: 'Out for Delivery', count: all.filter(d => d.status === 'Out for Delivery').length }]} />
      {rows.length === 0 ? <div className="card mt-4"><EmptyState icon={Truck} title="No deliveries right now" message="New deliveries assigned to you will appear here." /></div> :
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 mt-4">{rows.map(d => (
          <div key={d.id} className="card p-5 flex flex-col gap-3">
            <div className="flex justify-between items-start"><div><p className="font-bold">{d.customerName}</p><p className="text-xs text-slate-500">{d.id} · Sale {d.saleId}</p></div><Badge status={d.status} /></div>
            <div className="text-sm space-y-2">
              <p className="flex gap-2"><Package size={16} className="text-brand-600 shrink-0 mt-0.5" /><span><b>{Q.productFull(d.productId)}</b> × {d.qty}<br /><span className="text-xs text-slate-500">Serial {d.serial}</span></span></p>
              <p className="flex gap-2"><MapPin size={16} className="text-brand-600 shrink-0 mt-0.5" />{d.address}</p>
              <p className="flex gap-2"><CalendarClock size={16} className="text-brand-600 shrink-0" />{fmtDate(d.date)} · {d.time}</p>
              {d.install && <p className="flex gap-2 text-amber-700 font-semibold"><Wrench size={16} className="shrink-0" />Installation required</p>}
              {d.remarks && <p className="text-xs bg-slate-50 rounded-lg p-2">{d.remarks}</p>}
            </div>
            <div className="flex gap-2 mt-auto pt-2">
              <a className="btn btn-ghost flex-1" href={`tel:${d.mobile}`}><Phone size={16} />Call</a>
              <button className="btn btn-ghost flex-1" onClick={() => A.viewDelivery(d.id)}>Details</button>
              {d.status === 'Assigned' ? <button className="btn btn-primary flex-1" onClick={() => A.dlStart(d.id)}><Play size={16} />Start</button> : <button className="btn btn-success flex-1" onClick={() => A.dlComplete(d.id)}><PackageCheck size={16} />Complete</button>}
            </div>
          </div>))}</div>}
    </>
  );
}
export function DeliveryHistory() {
  const A = useActions(); const rows = useVisible('delivery_requests').filter(d => d.status === 'Delivered').sort(byDateDesc('deliveredAt'));
  return (
    <>
      <PageHeader title="Delivery History" subtitle="All deliveries you have completed." />
      {rows.length === 0 ? <div className="card"><EmptyState icon={CheckCircle2} title="No completed deliveries yet" /></div> :
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">{rows.map(d => (
          <button key={d.id} className="card p-5 text-left hover:shadow-lg transition" onClick={() => A.viewDelivery(d.id)}>
            <div className="flex justify-between"><p className="font-bold">{d.customerName}</p><Badge status="Delivered" /></div>
            <p className="text-sm mt-2">{Q.productFull(d.productId)}</p><p className="text-xs text-slate-500 mt-1">{d.id} · {fmtDateTime(d.deliveredAt)}</p></button>))}</div>}
    </>
  );
}
