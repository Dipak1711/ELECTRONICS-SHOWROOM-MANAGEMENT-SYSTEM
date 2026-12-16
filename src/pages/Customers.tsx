import React, { useState } from 'react';
import { Contact, Eye, Pencil, Plus, Phone, Trash2 } from 'lucide-react';
import { Badge, DataTable, Drawer, EmptyState, Field, IconBtn, FormPage, Modal, PageHeader, Row, Select, Tabs, useForm, useUI } from '../components/ui';
import { Person } from '../components/common';
import { Toolbar, matches } from '../components/Toolbar';
import { useActions } from '../components/actions';
import { tryRun } from '../components/forms';
import { useAuth, inScope } from '../lib/auth';
import { useVisible } from '../lib/hooks';
import { DB, Q, logActivity } from '../lib/store';
import { fmtDate, isMobile, money } from '../lib/utils';
import { paymentStatus, deleteCustomer } from '../lib/workflow';

export function useCustomerStats() {
  const sales = useVisible('sales');
  return (id: string) => { const s = sales.filter(x => x.customerId === id); return { count: s.length, amount: s.reduce((a, x) => a + x.total, 0), last: s.map(x => x.date).sort().pop() || '' }; };
}
function CustomerForm({ id, onClose }: { id?: string; onClose: () => void }) {
  const ui = useUI(); const { scope, user } = useAuth(); const c = id ? Q.customer(id) : null;
  const { v, set, errors, setErrors } = useForm<any>({ name: c?.name || '', mobile: c?.mobile || '', altMobile: c?.altMobile || '', address: c?.address || '', branch: c?.branch || (scope !== 'ALL' ? scope : ''), remarks: c?.remarks || '' });
  const save = () => {
    const e: Record<string, string> = {};
    if (!v.name.trim()) e.name = 'Enter the name';
    if (!isMobile(v.mobile)) e.mobile = 'Enter a valid 10-digit mobile number';
    const dup = DB.all('customers').find((x: any) => x.mobile === v.mobile && x.id !== id);
    if (dup) e.mobile = `Already saved as ${dup.name} (${dup.id})`;
    if (v.altMobile && !isMobile(v.altMobile)) e.altMobile = 'Enter a valid 10-digit number';
    if (!v.address.trim()) e.address = 'Enter the address'; if (!v.branch) e.branch = 'Choose a branch';
    setErrors(e); if (Object.keys(e).length) return;
    if (c) DB.update('customers', c.id, (r: any) => { Object.assign(r, { name: v.name.trim(), mobile: v.mobile, altMobile: v.altMobile, address: v.address.trim(), remarks: v.remarks }); r.branches = r.branches || [r.branch]; if (!r.branches.includes(v.branch)) r.branches.push(v.branch); });
    else DB.insert('customers', { name: v.name.trim(), mobile: v.mobile, altMobile: v.altMobile, address: v.address.trim(), branch: v.branch, branches: [v.branch], remarks: v.remarks }, 'CUS', 3);
    logActivity(c ? 'Edited customer' : 'Added customer', 'Customers', c?.id || v.mobile); ui.toast(c ? 'Customer updated' : 'Customer added'); onClose();
  };
  return (
    <FormPage title={c ? 'Edit Customer' : 'Add Customer'} onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save}>Save Customer</button></>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Customer Name" required error={errors.name}><input className="input" value={v.name} onChange={e => set({ name: e.target.value })} /></Field>
        <Field label="Mobile Number" required error={errors.mobile}><input className="input" inputMode="numeric" maxLength={10} value={v.mobile} onChange={e => set({ mobile: e.target.value.replace(/\D/g, '') })} /></Field>
        <Field label="Alternate Number" error={errors.altMobile}><input className="input" inputMode="numeric" maxLength={10} value={v.altMobile} onChange={e => set({ altMobile: e.target.value.replace(/\D/g, '') })} /></Field>
        <Field label="Branch" required error={errors.branch}>{user.role === 'ho_admin' ? <Select value={v.branch} onChange={x => set({ branch: x })} options={Q.branches().map((b: any) => ({ value: b.id, label: b.name }))} placeholder="Choose branch" /> : <input className="input" disabled value={Q.branchName(v.branch)} />}</Field>
        <Field label="Address" required error={errors.address} className="sm:col-span-2"><textarea className="input" value={v.address} onChange={e => set({ address: e.target.value })} /></Field>
        <Field label="Remarks" className="sm:col-span-2"><textarea className="input" value={v.remarks} onChange={e => set({ remarks: e.target.value })} /></Field>
      </div>
    </FormPage>
  );
}
function Profile({ id, onClose, onEdit }: { id: string; onClose: () => void; onEdit: () => void }) {
  const A = useActions(); const c = Q.customer(id); const [tab, setTab] = useState('p');
  const sales = useVisible('sales').filter(s => s.customerId === id).sort((a, b) => b.date.localeCompare(a.date));
  const dls = useVisible('delivery_requests').filter(d => d.customerId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const total = sales.reduce((a, s) => a + s.total, 0);
  return (
    <Drawer title={c.name} subtitle={`${c.id} · ${Q.branchName(c.branch)}`} onClose={onClose} footer={<><a className="btn btn-ghost" href={`tel:${c.mobile}`}><Phone size={16} />Call</a><button className="btn btn-primary" onClick={onEdit}><Pencil size={16} />Edit</button></>}>
      <div className="grid grid-cols-3 gap-3 mb-5">{[['Purchases', sales.length], ['Total Spent', money(total)], ['Last Purchase', sales[0] ? fmtDate(sales[0].date) : '-']].map(([l, v]) => <div key={l as string} className="rounded-xl bg-slate-50 p-3"><p className="text-[11px] text-slate-500 font-semibold">{l}</p><p className="font-bold text-sm mt-0.5">{v}</p></div>)}</div>
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'p', label: 'Details' }, { key: 's', label: 'Purchase History', count: sales.length }, { key: 'd', label: 'Delivery History', count: dls.length }]} />
      <div className="mt-4">
        {tab === 'p' && <><Row label="Mobile">{c.mobile}</Row>{c.altMobile && <Row label="Alternate">{c.altMobile}</Row>}<Row label="Address">{c.address}</Row><Row label="Customer since">{fmtDate(c.createdAt)}</Row>{c.remarks && <Row label="Remarks">{c.remarks}</Row>}</>}
        {tab === 's' && (sales.length ? <div className="space-y-2">{sales.map(s => { const p = DB.find('payments', s.paymentId); return <div key={s.id} className="rounded-xl border border-slate-200 p-3 text-sm"><div className="flex justify-between"><b>{Q.productFull(s.productId)}</b><b>{money(s.total)}</b></div><p className="text-xs text-slate-500 mt-1">{s.id} · {fmtDate(s.date)} · Qty {s.qty} {p && <Badge status={paymentStatus(p)} />}</p></div>; })}</div> : <EmptyState title="No purchases yet" />)}
        {tab === 'd' && (dls.length ? <div className="space-y-2">{dls.map(d => <button key={d.id} onClick={() => A.viewDelivery(d.id)} className="w-full text-left rounded-xl border border-slate-200 p-3 text-sm hover:bg-slate-50"><div className="flex justify-between"><b>{Q.productName(d.productId)}</b><Badge status={d.status} /></div><p className="text-xs text-slate-500 mt-1">{d.id} · {fmtDate(d.date)}</p></button>)}</div> : <EmptyState title="No deliveries yet" />)}
      </div>
    </Drawer>
  );
}
export default function Customers() {
  const { scope } = useAuth(); const [q, setQ] = useState(''); const [edit, setEdit] = useState<string | null | ''>(null); const [view, setView] = useState('');
  const ui = useUI(); const stats = useCustomerStats();
  const del = async (c: any) => { const r = await ui.confirm({ title: 'Delete this customer?', message: c.name + ' will be removed permanently.', confirmText: 'Delete', tone: 'danger' }); if (r.ok) tryRun(ui, () => deleteCustomer(c.id), 'Customer deleted'); };
  const rows = DB.all('customers').filter((c: any) => scope === 'ALL' || (c.branches || [c.branch]).includes(scope)).filter((c: any) => matches(q, c.name, c.mobile, c.id, c.address)).sort((a: any, b: any) => a.name.localeCompare(b.name));
  if (edit !== null) return <CustomerForm id={edit || undefined} onClose={() => setEdit(null)} />;
  return (
    <>
      <PageHeader title="Customers" subtitle="Everyone who has bought from the showrooms." actions={<button className="btn btn-primary" onClick={() => setEdit('')}><Plus size={17} />Add Customer</button>} />
      <Toolbar q={q} setQ={setQ} placeholder="Search by name, mobile or ID" />
      <DataTable defaultView="cards" rows={rows} onRowClick={(c: any) => setView(c.id)} empty={<EmptyState icon={Contact} title="No customers found" />} cols={[
        { h: 'Customer', cell: (c: any) => <Person name={c.name} sub={c.id} /> }, { h: 'Mobile', cell: (c: any) => <Person name={c.mobile} sub={c.altMobile} /> },
        { h: 'Branch', cell: (c: any) => Q.branchName(c.branch) }, { h: 'Purchases', cell: (c: any) => stats(c.id).count }, { h: 'Total Amount', cell: (c: any) => <b>{money(stats(c.id).amount)}</b> },
        { h: 'Last Purchase', cell: (c: any) => fmtDate(stats(c.id).last) },
        { h: 'Actions', cls: 'text-right', cell: (c: any) => <div className="flex justify-end"><IconBtn icon={Eye} tip="View profile" onClick={() => setView(c.id)} /><IconBtn icon={Pencil} tip="Edit" onClick={() => setEdit(c.id)} /><IconBtn icon={Trash2} tip="Delete" onClick={() => del(c)} /></div> }]} />
      {view && <Profile id={view} onClose={() => setView('')} onEdit={() => { setEdit(view); setView(''); }} />}
    </>
  );
}
