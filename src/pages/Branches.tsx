import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, MapPin, Pencil, Phone, Plus } from 'lucide-react';
import { Badge, Field, FormPage, Modal, PageHeader, Select, useForm, useUI } from '../components/ui';
import { useAuth } from '../lib/auth';
import { DB, Q, logActivity } from '../lib/store';
import { inRange, money, rangeFor } from '../lib/utils';
import { tryRun } from '../components/forms';

export function BranchForm({ id, onClose }: { id?: string; onClose: () => void }) {
  const ui = useUI(); const b = id ? DB.find('branches', id) : null;
  const { v, set, errors, setErrors } = useForm<any>({ code: b?.id || '', name: b?.name || '', type: b?.type || 'Branch', address: b?.address || '', phone: b?.phone || '', active: b ? b.active !== false : true });
  const save = () => {
    const e: Record<string, string> = {};
    if (!b && !/^[A-Za-z]{2,5}$/.test(v.code)) e.code = 'Use 2 to 5 letters, e.g. MOD';
    if (!b && DB.find('branches', v.code.toUpperCase())) e.code = 'This code is already used';
    if (!v.name.trim()) e.name = 'Enter the branch name'; if (!v.address.trim()) e.address = 'Enter the address';
    setErrors(e); if (Object.keys(e).length) return;
    if (b) DB.update('branches', b.id, { name: v.name.trim().toUpperCase(), type: v.type, address: v.address, phone: v.phone, active: v.active });
    else DB.insert('branches', { id: v.code.toUpperCase(), name: v.name.trim().toUpperCase(), type: v.type, address: v.address, phone: v.phone, active: true });
    logActivity(b ? 'Updated branch' : 'Added branch', 'Settings', v.name); ui.toast('Branch saved'); onClose();
  };
  return (
    <FormPage title={b ? 'Edit Branch' : 'Add Branch'} onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save}>Save Branch</button></>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Branch Code" required error={errors.code}><input className="input" disabled={!!b} value={v.code} onChange={e => set({ code: e.target.value.toUpperCase() })} maxLength={5} /></Field>
        <Field label="Branch Name" required error={errors.name}><input className="input" value={v.name} onChange={e => set({ name: e.target.value })} /></Field>
        <Field label="Type"><Select value={v.type} onChange={x => set({ type: x })} options={['Head Office', 'Branch']} /></Field>
        <Field label="Phone"><input className="input" value={v.phone} onChange={e => set({ phone: e.target.value })} /></Field>
        <Field label="Address" required error={errors.address} className="sm:col-span-2"><textarea className="input" value={v.address} onChange={e => set({ address: e.target.value })} /></Field>
        {b && <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-4 accent-brand-600" checked={v.active} onChange={e => set({ active: e.target.checked })} />Branch is active</label>}
      </div>
    </FormPage>
  );
}
export default function Branches() {
  const { setBranchFilter } = useAuth(); const go = useNavigate(); const [edit, setEdit] = useState<string | null | ''>(null);
  const month = rangeFor('month');
  if (edit !== null) return <BranchForm id={edit || undefined} onClose={() => setEdit(null)} />;
  return (
    <>
      <PageHeader title="Branch Management" subtitle="Open a branch to see its own dashboard." actions={<button className="btn btn-primary" onClick={() => setEdit('')}><Plus size={17} />Add Branch</button>} />
      <div className="grid md:grid-cols-2 gap-4">
        {DB.all('branches').map((b: any) => {
          const sales = DB.all('sales').filter(s => s.branch === b.id && inRange(s.date, month));
          const staff = DB.all('users').filter(u => u.branch === b.id && u.status === 'Active').length;
          const stock = DB.all('stock').filter(s => s.branch === b.id).reduce((a: number, s: any) => a + s.qty, 0);
          return (
            <div key={b.id} className="card p-6">
              <div className="flex items-start justify-between">
                <div className="flex gap-3"><span className="size-12 rounded-xl bg-brand-50 text-brand-600 grid place-items-center"><Building2 size={22} /></span><div><h3 className="font-bold text-lg">{b.name}</h3><div className="flex gap-2 mt-1"><Badge tone={b.type === 'Head Office' ? 'violet' : 'blue'}>{b.type}</Badge><Badge status={b.active !== false ? 'Active' : 'Inactive'} /></div></div></div>
                <button className="icon-btn" data-tip="Edit branch" onClick={() => setEdit(b.id)}><Pencil size={17} /></button>
              </div>
              <div className="mt-4 space-y-1.5 text-sm text-slate-600"><p className="flex gap-2"><MapPin size={16} className="shrink-0 mt-0.5" />{b.address}</p><p className="flex gap-2"><Phone size={16} />{b.phone}</p></div>
              <div className="grid grid-cols-3 gap-3 mt-5">{[['Sales this month', money(sales.reduce((a, s) => a + s.total, 0))], ['Stock', stock], ['Staff', staff]].map(([l, v]) => <div key={l as string} className="rounded-xl bg-slate-50 p-3"><p className="text-[11px] text-slate-500 font-semibold">{l}</p><p className="font-bold">{v}</p></div>)}</div>
              <button className="btn btn-soft w-full mt-4" onClick={() => { setBranchFilter(b.id); go('/dashboard'); }}>Open Branch Dashboard<ArrowRight size={16} /></button>
            </div>);
        })}
      </div>
    </>
  );
}
