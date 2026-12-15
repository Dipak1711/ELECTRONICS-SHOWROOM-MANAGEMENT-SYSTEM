import React, { useState } from 'react';
import { Activity as Act } from 'lucide-react';
import { DataTable, EmptyState, PageHeader } from '../components/ui';
import { Filter, Toolbar, matches } from '../components/Toolbar';
import { DB, Q } from '../lib/store';
import { fmtDateTime } from '../lib/utils';
import { ROLE_LABEL, useAuth, inScope } from '../lib/auth';

export default function Activity() {
  const { scope } = useAuth(); const [q, setQ] = useState(''); const [mod, setMod] = useState(''); const [usr, setUsr] = useState('');
  const all = DB.all('activity_logs').filter(l => scope === 'ALL' || l.branch === scope).sort((a, b) => b.at.localeCompare(a.at));
  const rows = all.filter(l => (!mod || l.module === mod) && (!usr || l.userId === usr) && matches(q, l.action, l.ref, l.userName));
  return (
    <>
      <PageHeader title="Activity Logs" subtitle="Who did what, and when." />
      <Toolbar q={q} setQ={setQ} placeholder="Search action, user or reference">
        <Filter value={mod} onChange={setMod} options={Array.from(new Set(all.map(l => l.module))).sort()} all="All modules" />
        <Filter value={usr} onChange={setUsr} options={DB.all('users').map((u: any) => ({ value: u.id, label: u.name }))} all="All users" /></Toolbar>
      <DataTable rows={rows} empty={<EmptyState icon={Act} title="No activity found" />} cols={[
        { h: 'Date & Time', cell: l => fmtDateTime(l.at) }, { h: 'User', cell: l => <div><p className="font-semibold">{l.userName}</p><p className="text-xs text-slate-500">{ROLE_LABEL[l.role] || ''}</p></div> },
        { h: 'Action', cell: l => l.action }, { h: 'Module', cell: l => l.module }, { h: 'Reference', cell: l => <span className="font-mono text-xs">{l.ref || '-'}</span> }]} />
    </>
  );
}
