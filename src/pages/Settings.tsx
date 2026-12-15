import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Download, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { Field, PageHeader, Tabs, useUI, Badge } from '../components/ui';
import { BranchForm } from './Branches';
import { FLEX_PAGES, PAGE_TITLE, ROLE_LABEL } from '../lib/auth';
import { DB, Q, logActivity } from '../lib/store';
import { cn, downloadJSON, resizeImage } from '../lib/utils';

const save = (patch: any) => { DB.setObj('settings', { ...Q.settings(), ...patch }); };

function ListEditor({ title, field, inUse }: { title: string; field: string; inUse: (v: string) => boolean }) {
  const ui = useUI(); const list: string[] = Q.settings()[field]; const [v, setV] = useState('');
  const add = () => { const t = v.trim(); if (!t) return; if (list.some(x => x.toLowerCase() === t.toLowerCase())) { ui.toast('Already in the list', 'error'); return; } save({ [field]: [...list, t] }); logActivity(`Added ${title}: ${t}`, 'Settings'); setV(''); ui.toast('Added'); };
  const del = async (x: string) => { if (inUse(x)) { ui.toast(`${x} is used by existing records and cannot be removed.`, 'error'); return; } const r = await ui.confirm({ title: `Remove ${x}?`, confirmText: 'Remove', tone: 'danger' }); if (r.ok) { save({ [field]: list.filter(y => y !== x) }); ui.toast('Removed'); } };
  return (
    <div className="card p-6 max-w-2xl"><h3 className="font-bold mb-4">{title}</h3>
      <div className="flex gap-2 mb-5"><input className="input" placeholder={`Add new ${title.toLowerCase().replace(/s$/, '')}`} value={v} onChange={e => setV(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} /><button className="btn btn-primary" onClick={add}><Plus size={16} />Add</button></div>
      <div className="flex flex-wrap gap-2">{list.map(x => <span key={x} className="inline-flex items-center gap-1.5 pl-3 pr-1.5 h-9 rounded-full bg-slate-100 text-sm font-semibold">{x}<button className="size-6 rounded-full hover:bg-red-100 hover:text-red-600 grid place-items-center" onClick={() => del(x)} aria-label={'Remove ' + x}><X size={14} /></button></span>)}</div></div>
  );
}
function Company() {
  const ui = useUI(); const c = Q.settings().company; const [v, setV] = useState({ ...c }); const fr = useRef<HTMLInputElement>(null);
  const set = (p: any) => setV({ ...v, ...p });
  return (
    <div className="card p-6 max-w-3xl space-y-4"><h3 className="font-bold">Company Information</h3>
      <div className="flex items-center gap-4"><div className="size-16 rounded-2xl bg-slate-100 grid place-items-center overflow-hidden">{v.logo ? <img src={v.logo} className="size-full object-contain" /> : <Building2 className="text-slate-400" />}</div>
        <input type="file" accept="image/*" className="hidden" ref={fr} onChange={async e => { const f = e.target.files?.[0]; if (f) try { set({ logo: await resizeImage(f, 256, 0.9) }); } catch (x: any) { ui.toast(x.message, 'error'); } }} />
        <button className="btn btn-ghost" onClick={() => fr.current?.click()}><Upload size={16} />Company Logo</button>{v.logo && <button className="text-sm font-semibold text-red-600" onClick={() => set({ logo: '' })}>Remove</button>}</div>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Company Name"><input className="input" value={v.name} onChange={e => set({ name: e.target.value })} /></Field><Field label="Tagline"><input className="input" value={v.tagline} onChange={e => set({ tagline: e.target.value })} /></Field>
        <Field label="Phone"><input className="input" value={v.phone} onChange={e => set({ phone: e.target.value })} /></Field><Field label="Email"><input className="input" value={v.email} onChange={e => set({ email: e.target.value })} /></Field>
        <Field label="GST Number"><input className="input" value={v.gst} onChange={e => set({ gst: e.target.value })} /></Field><Field label="Address" className="sm:col-span-2"><textarea className="input" value={v.address} onChange={e => set({ address: e.target.value })} /></Field></div>
      <button className="btn btn-primary" onClick={() => { if (!v.name.trim()) { ui.toast('Company name is required', 'error'); return; } save({ company: v }); logActivity('Updated company information', 'Settings'); ui.toast('Company information saved'); }}>Save Changes</button></div>
  );
}
function Permissions() {
  const ui = useUI(); const perms = Q.settings().permissions || {};
  const DEF: any = { sales: [1, 1], lowprice: [1, 1], deliveries: [1, 1], stock: [1, 1], pricelist: [1, 1], customers: [1, 1], payments: [1, 1], staff: [1, 0], reports: [1, 0] };
  const get = (p: string, ri: number) => perms[p]?.[ri === 0 ? 'branch_manager' : 'branch_staff'] ?? !!DEF[p][ri];
  const toggle = (p: string, ri: number) => { const role = ri === 0 ? 'branch_manager' : 'branch_staff'; const n = { ...perms, [p]: { ...(perms[p] || {}), [role]: !get(p, ri) } }; save({ permissions: n }); logActivity(`Changed ${ROLE_LABEL[role]} access to ${PAGE_TITLE[p]}`, 'Settings'); ui.toast('Access updated'); };
  return (
    <div className="card p-6 max-w-3xl"><h3 className="font-bold">Role & Permissions</h3><p className="text-sm text-slate-500 mb-4">Choose which pages each role can open. HO Admin always has full access. Delivery Staff only use delivery pages.</p>
      <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs uppercase text-slate-500"><th className="py-2">Page</th><th>Branch Manager</th><th>Branch Staff</th></tr></thead><tbody className="divide-y divide-slate-100">
        {FLEX_PAGES.map(p => <tr key={p}><td className="py-3 font-semibold">{PAGE_TITLE[p]}</td>{[0, 1].map(ri => <td key={ri}><button onClick={() => toggle(p, ri)} className={cn('w-11 h-6 rounded-full relative transition', get(p, ri) ? 'bg-brand-600' : 'bg-slate-300')} aria-label="toggle"><span className={cn('absolute top-0.5 size-5 bg-white rounded-full transition-all shadow', get(p, ri) ? 'left-[22px]' : 'left-0.5')} /></button></td>)}</tr>)}</tbody></table></div></div>
  );
}
export default function Settings() {
  const ui = useUI(); const go = useNavigate(); const [tab, setTab] = useState('company'); const S = Q.settings(); const [edit, setEdit] = useState<string | null | ''>(null);
  const [lim, setLim] = useState(String(S.general?.lowStockLimit ?? 2)); const [slots, setSlots] = useState((S.general?.timeSlots || []).join('\n'));
  const reset = async () => {
    const r = await ui.confirm({ title: 'Reset all data?', message: 'All records will be removed and the starting data will be restored. This cannot be undone.', confirmText: 'Yes, reset everything', tone: 'danger' });
    if (r.ok) { DB.reset(); ui.toast('Data has been reset'); }
  };
  const NOTIFY: [string, string][] = [['sale', 'Sale requests'], ['lowprice', 'Low price requests'], ['delivery', 'Deliveries'], ['stock', 'Stock updates'], ['price', 'Price changes']];
  if (edit !== null) return <BranchForm id={edit || undefined} onClose={() => setEdit(null)} />;
  return (
    <>
      <PageHeader title="Settings" subtitle="Company details, lists, access and data." />
      <Tabs value={tab} onChange={setTab} tabs={[['company', 'Company'], ['branches', 'Branches'], ['users', 'Users'], ['perm', 'Roles & Permissions'], ['cat', 'Product Categories'], ['brand', 'Brands'], ['pay', 'Payment Modes'], ['notify', 'Notifications'], ['general', 'General'], ['data', 'Data']].map(([k, l]) => ({ key: k, label: l }))} />
      <div className="mt-4">
        {tab === 'company' && <Company />}
        {tab === 'branches' && <div className="space-y-3 max-w-3xl">{DB.all('branches').map((b: any) => <div key={b.id} className="card p-4 flex items-center gap-4"><span className="size-11 rounded-xl bg-brand-50 text-brand-600 grid place-items-center"><Building2 size={20} /></span><div className="flex-1 min-w-0"><p className="font-bold">{b.name} <span className="text-xs text-slate-400 font-medium">({b.id})</span></p><p className="text-sm text-slate-500 truncate">{b.address}</p></div><Badge status={b.active !== false ? 'Active' : 'Inactive'} /><button className="btn btn-ghost btn-sm" onClick={() => setEdit(b.id)}>Edit</button></div>)}<button className="btn btn-primary" onClick={() => setEdit('')}><Plus size={16} />Add Branch</button></div>}
        {tab === 'users' && <div className="card p-6 max-w-2xl"><h3 className="font-bold">User Management</h3><p className="text-sm text-slate-500 my-2">Add staff, change roles and branches, and switch accounts on or off.</p><p className="text-sm mb-4"><b>{DB.all('users').filter((u: any) => u.status === 'Active').length}</b> active users in total.</p><button className="btn btn-primary" onClick={() => go('/staff')}>Open Staff Management</button></div>}
        {tab === 'perm' && <Permissions />}
        {tab === 'cat' && <ListEditor title="Product Categories" field="categories" inUse={v => DB.all('products').some((p: any) => p.category === v)} />}
        {tab === 'brand' && <ListEditor title="Brands" field="brands" inUse={v => DB.all('products').some((p: any) => p.brand === v)} />}
        {tab === 'pay' && <ListEditor title="Payment Modes" field="paymentModes" inUse={v => DB.all('payments').some((p: any) => p.mode === v) || ['Cash'].includes(v)} />}
        {tab === 'notify' && <div className="card p-6 max-w-xl"><h3 className="font-bold mb-1">Notification Preferences</h3><p className="text-sm text-slate-500 mb-4">Choose which events create notifications.</p>
          {NOTIFY.map(([k, l]) => { const on = S.notify?.[k] !== false; return <div key={k} className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0"><span className="font-semibold text-sm">{l}</span><button onClick={() => { save({ notify: { ...S.notify, [k]: !on } }); ui.toast('Preference saved'); }} className={cn('w-11 h-6 rounded-full relative transition', on ? 'bg-brand-600' : 'bg-slate-300')}><span className={cn('absolute top-0.5 size-5 bg-white rounded-full transition-all shadow', on ? 'left-[22px]' : 'left-0.5')} /></button></div>; })}</div>}
        {tab === 'general' && <div className="card p-6 max-w-xl space-y-4"><h3 className="font-bold">General Settings</h3>
          <Field label="Low stock warning" hint="Show a warning when stock is this number or less."><input className="input" type="number" min={0} value={lim} onChange={e => setLim(e.target.value)} /></Field>
          <Field label="Delivery time slots" hint="One slot on each line."><textarea className="input" rows={4} value={slots} onChange={e => setSlots(e.target.value)} /></Field>
          <button className="btn btn-primary" onClick={() => { const t = slots.split('\n').map(x => x.trim()).filter(Boolean); if (!(+lim >= 0) || !t.length) { ui.toast('Please check the values', 'error'); return; } save({ general: { ...S.general, lowStockLimit: +lim, timeSlots: t } }); ui.toast('Settings saved'); }}>Save Settings</button></div>}
        {tab === 'data' && <div className="card p-6 max-w-xl space-y-4"><h3 className="font-bold">Data</h3>
          <p className="text-sm text-slate-500">All information is stored in this browser. Download a backup copy any time.</p>
          <button className="btn btn-ghost" onClick={() => downloadJSON('showroom-backup', DB.exportAll())}><Download size={16} />Download Backup</button>
          <div className="pt-4 border-t border-slate-100"><p className="text-sm font-semibold text-red-700 mb-2">Reset all data</p><p className="text-sm text-slate-500 mb-3">Removes every record and restores the original starting data.</p><button className="btn btn-danger" onClick={reset}><RotateCcw size={16} />Reset All Data</button></div></div>}
      </div>
    </>
  );
}
