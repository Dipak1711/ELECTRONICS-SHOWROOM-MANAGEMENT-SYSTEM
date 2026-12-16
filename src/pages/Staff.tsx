import React, { useState } from 'react';
import { BarChart3, Pencil, Plus, Power, Trash2, Users } from 'lucide-react';
import { Badge, DataTable, Drawer, EmptyState, Field, IconBtn, FormPage, Modal, PageHeader, Row, Select, useForm, useUI } from '../components/ui';
import { Person } from '../components/common';
import { Filter, Toolbar, matches } from '../components/Toolbar';
import { useAuth, ROLE_LABEL } from '../lib/auth';
import { DB, Q, logActivity } from '../lib/store';
import { isMobile, money, inRange, rangeFor } from '../lib/utils';
import { deleteUser } from '../lib/workflow';
import { tryRun } from '../components/forms';

function StaffForm({ id, onClose }: { id?: string; onClose: () => void }) {
  const ui = useUI(); const u = id ? DB.find('users', id) : null;
  const { v, set, errors, setErrors } = useForm<any>({ name: u?.name || '', empId: u?.empId || 'EMP-' + String(DB.all('users').length + 1).padStart(3, '0'), mobile: u?.mobile || '', email: u?.email || '', branch: u?.branch || '', role: u?.role || 'branch_staff', username: u?.username || '', password: u?.password || '', status: u?.status || 'Active' });
  const save = () => {
    const e: Record<string, string> = {}; const users = DB.all('users').filter((x: any) => x.id !== id);
    if (!v.name.trim()) e.name = 'Enter the name'; if (!v.empId.trim()) e.empId = 'Enter employee ID'; else if (users.some((x: any) => x.empId === v.empId)) e.empId = 'Employee ID already used';
    if (!isMobile(v.mobile)) e.mobile = 'Enter a valid 10-digit mobile number';
    if (!/^\S+@\S+\.\S+$/.test(v.email)) e.email = 'Enter a valid email'; else if (users.some((x: any) => x.email.toLowerCase() === v.email.toLowerCase())) e.email = 'Email already used';
    if (!v.branch) e.branch = 'Choose a branch';
    if (!/^[A-Za-z0-9._-]{3,}$/.test(v.username)) e.username = 'At least 3 letters or numbers, no spaces'; else if (users.some((x: any) => x.username.toLowerCase() === v.username.toLowerCase())) e.username = 'Username already used';
    if (v.password.length < 6) e.password = 'At least 6 characters';
    if (u && u.role === 'ho_admin' && v.role !== 'ho_admin' && users.filter((x: any) => x.role === 'ho_admin' && x.status === 'Active').length === 0) e.role = 'There must be at least one HO Admin';
    setErrors(e); if (Object.keys(e).length) return;
    if (u) DB.update('users', u.id, v); else DB.insert('users', { ...v }, 'USR', 3);
    logActivity(u ? 'Edited staff ' + v.name : 'Added staff ' + v.name, 'Staff', u?.id || v.empId); ui.toast(u ? 'Staff updated' : 'Staff added'); onClose();
  };
  return (
    <FormPage title={u ? 'Edit Staff' : 'Add Staff'} size="lg" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save}>Save Staff</button></>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Employee Name" required error={errors.name}><input className="input" value={v.name} onChange={e => set({ name: e.target.value })} /></Field>
        <Field label="Employee ID" required error={errors.empId}><input className="input" value={v.empId} onChange={e => set({ empId: e.target.value })} /></Field>
        <Field label="Mobile Number" required error={errors.mobile}><input className="input" maxLength={10} inputMode="numeric" value={v.mobile} onChange={e => set({ mobile: e.target.value.replace(/\D/g, '') })} /></Field>
        <Field label="Email" required error={errors.email}><input className="input" type="email" value={v.email} onChange={e => set({ email: e.target.value })} /></Field>
        <Field label="Branch" required error={errors.branch}><Select value={v.branch} onChange={x => set({ branch: x })} options={Q.branches().map((b: any) => ({ value: b.id, label: b.name }))} placeholder="Choose branch" /></Field>
        <Field label="Role" required error={errors.role}><Select value={v.role} onChange={x => set({ role: x })} options={Object.entries(ROLE_LABEL).map(([k, l]) => ({ value: k, label: l }))} /></Field>
        <Field label="Username" required error={errors.username}><input className="input" value={v.username} onChange={e => set({ username: e.target.value })} /></Field>
        <Field label="Password" required error={errors.password}><input className="input" value={v.password} onChange={e => set({ password: e.target.value })} /></Field>
        <Field label="Status"><Select value={v.status} onChange={x => set({ status: x })} options={['Active', 'Inactive']} /></Field>
      </div>
    </FormPage>
  );
}
function stats(u: any, range?: [Date, Date]) {
  const sales = DB.all('sales').filter((s: any) => s.staffId === u.id && (!range || inRange(s.date, range)));
  const dls = DB.all('delivery_requests').filter((d: any) => d.staffId === u.id);
  return { sales: sales.length, amount: sales.reduce((a: number, s: any) => a + s.total, 0), disc: sales.reduce((a: number, s: any) => a + s.discount, 0), reqs: DB.all('sale_requests').filter((r: any) => r.staffId === u.id).length, delivered: dls.filter((d: any) => d.status === 'Delivered').length, open: dls.filter((d: any) => ['Assigned', 'Out for Delivery'].includes(d.status)).length };
}
export default function Staff() {
  const ui = useUI(); const { user, isHO, scope } = useAuth();
  const [q, setQ] = useState(''); const [role, setRole] = useState(''); const [st, setSt] = useState(''); const [edit, setEdit] = useState<string | null | ''>(null); const [perf, setPerf] = useState('');
  const rows = DB.all('users').filter((u: any) => (isHO ? (scope === 'ALL' || u.branch === scope) : u.branch === user.branch) && (!role || u.role === role) && (!st || u.status === st) && matches(q, u.name, u.empId, u.mobile, u.username));
  const toggle = async (u: any) => {
    if (u.id === user.id) { ui.toast('You cannot switch off your own account.', 'error'); return; }
    const r = await ui.confirm({ title: u.status === 'Active' ? 'Deactivate this staff member?' : 'Activate this staff member?', message: `${u.name} will ${u.status === 'Active' ? 'no longer be able to log in' : 'be able to log in again'}.`, tone: u.status === 'Active' ? 'danger' : 'success' });
    if (r.ok) { DB.update('users', u.id, { status: u.status === 'Active' ? 'Inactive' : 'Active' }); logActivity((u.status === 'Active' ? 'Deactivated ' : 'Activated ') + u.name, 'Staff', u.id); ui.toast('Status updated'); }
  };
  const del = async (u: any) => { const r = await ui.confirm({ title: 'Delete this staff member?', message: u.name + ' will be removed permanently.', confirmText: 'Delete', tone: 'danger' }); if (r.ok) tryRun(ui, () => deleteUser(u.id), 'Staff deleted'); };
  const pu = perf ? DB.find('users', perf) : null; const ps = pu ? stats(pu) : null; const pm = pu ? stats(pu, rangeFor('month')) : null;
  if (edit !== null && isHO) return <StaffForm id={edit || undefined} onClose={() => setEdit(null)} />;
  return (
    <>
      <PageHeader title={isHO ? 'Staff Management' : 'Staff'} subtitle={isHO ? 'Add people, give them a role and a branch.' : `Staff working at ${Q.branchName(user.branch)}.`} actions={isHO && <button className="btn btn-primary" onClick={() => setEdit('')}><Plus size={17} />Add Staff</button>} />
      <Toolbar q={q} setQ={setQ} placeholder="Search name, ID, mobile or username"><Filter value={role} onChange={setRole} options={Object.entries(ROLE_LABEL).map(([k, l]) => ({ value: k, label: l }))} all="All roles" /><Filter value={st} onChange={setSt} options={['Active', 'Inactive']} all="All status" /></Toolbar>
      <DataTable defaultView="cards" rows={rows} onRowClick={(u: any) => setPerf(u.id)} empty={<EmptyState icon={Users} title="No staff found" />} cols={[
        { h: 'Employee', cell: (u: any) => <Person name={u.name} sub={u.empId} /> }, { h: 'Mobile', cell: (u: any) => <Person name={u.mobile} sub={u.email} /> }, { h: 'Branch', cell: (u: any) => Q.branchName(u.branch) },
        { h: 'Role', cell: (u: any) => ROLE_LABEL[u.role] }, { h: 'Username', cell: (u: any) => u.username }, { h: 'Status', cell: (u: any) => <Badge status={u.status} /> },
        { h: 'Actions', cls: 'text-right', cell: (u: any) => <div className="flex justify-end"><IconBtn icon={BarChart3} tip="Performance" onClick={() => setPerf(u.id)} />{isHO && <><IconBtn icon={Pencil} tip="Edit / change role / assign branch" onClick={() => setEdit(u.id)} /><IconBtn icon={Power} tip={u.status === 'Active' ? 'Deactivate' : 'Activate'} tone={u.status === 'Active' ? 'red' : 'green'} onClick={() => toggle(u)} /><IconBtn icon={Trash2} tip="Delete" onClick={() => del(u)} /></>}</div> }]} />
      {pu && ps && pm && <Drawer title={pu.name} subtitle={`${ROLE_LABEL[pu.role]} · ${Q.branchName(pu.branch)}`} onClose={() => setPerf('')}>
        <h4 className="font-bold mb-2">This month</h4><Row label="Sales made">{pm.sales}</Row><Row label="Sales amount">{money(pm.amount)}</Row><Row label="Discount given">{money(pm.disc)}</Row>
        <h4 className="font-bold mt-6 mb-2">All time</h4><Row label="Sale requests created">{ps.reqs}</Row><Row label="Sales made">{ps.sales}</Row><Row label="Sales amount">{money(ps.amount)}</Row>
        {pu.role === 'delivery_staff' && <><Row label="Deliveries completed">{ps.delivered}</Row><Row label="Deliveries in progress">{ps.open}</Row></>}</Drawer>}
    </>
  );
}
