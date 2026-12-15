import React, { useState } from 'react';
import { CheckCircle2, Clock, CreditCard, Eye, ReceiptText, Wallet, PieChart } from 'lucide-react';
import { Badge, DataTable, EmptyState, IconBtn, PageHeader, StatCard, Tabs } from '../components/ui';
import { Person } from '../components/common';
import { Toolbar, matches } from '../components/Toolbar';
import { useActions } from '../components/actions';
import { useAuth } from '../lib/auth';
import { useVisible } from '../lib/hooks';
import { Q } from '../lib/store';
import { paymentStatus } from '../lib/workflow';
import { fmtDate, money } from '../lib/utils';

export default function Payments() {
  const A = useActions(); const { scope } = useAuth();
  const all = useVisible('payments').map(p => ({ ...p, st: paymentStatus(p) })).sort((a, b) => b.date.localeCompare(a.date));
  const [tab, setTab] = useState('all'); const [q, setQ] = useState('');
  const rows = all.filter(p => (tab === 'all' || p.st === tab) && matches(q, p.id, p.saleId, Q.customer(p.customerId)?.name, p.ref, p.mode));
  const sum = (a: any[], k: string) => a.reduce((s, x) => s + x[k], 0);
  return (
    <>
      <PageHeader title="Payments" subtitle="Money received and money still pending for every sale." />
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
        <StatCard label="Total Collections" value={money(sum(all, 'paid'))} icon={Wallet} tone="green" /><StatCard label="Paid Payments" value={all.filter(p => p.st === 'Paid').length} icon={CheckCircle2} tone="blue" />
        <StatCard label="Partial Payments" value={all.filter(p => p.st === 'Partial').length} icon={PieChart} tone="amber" /><StatCard label="Pending Amount" value={money(sum(all, 'total') - sum(all, 'paid'))} sub={`${all.filter(p => p.st === 'Pending').length} fully pending`} icon={Clock} tone="red" />
      </div>
      <Toolbar tabs={<Tabs value={tab} onChange={setTab} tabs={['all', 'Paid', 'Partial', 'Pending'].map(k => ({ key: k, label: k === 'all' ? 'All' : k, count: k === 'all' ? all.length : all.filter(p => p.st === k).length }))} />} q={q} setQ={setQ} placeholder="Search payment, sale, customer or reference" />
      <DataTable rows={rows} onRowClick={p => A.viewPayment(p.id)} empty={<EmptyState icon={CreditCard} title="No payments found" />} cols={[
        { h: 'Payment', cell: p => <Person name={p.id} sub={fmtDate(p.date)} /> }, { h: 'Sale ID', cell: p => p.saleId }, { h: 'Branch', hide: scope !== 'ALL', cell: p => Q.branchName(p.branch) },
        { h: 'Customer', cell: p => Q.customer(p.customerId)?.name }, { h: 'Total', cell: p => money(p.total) }, { h: 'Paid', cell: p => <b className="text-emerald-700">{money(p.paid)}</b> },
        { h: 'Pending', cell: p => p.total - p.paid > 0 ? <b className="text-red-600">{money(p.total - p.paid)}</b> : '-' },
        { h: 'Mode', cell: p => <Person name={p.mode} sub={p.ref} /> }, { h: 'Status', cell: p => <Badge status={p.st} /> },
        { h: 'Actions', cls: 'text-right', cell: p => <div className="flex justify-end"><IconBtn icon={Eye} tip="View" onClick={() => A.viewPayment(p.id)} />{p.total - p.paid > 0 && <IconBtn icon={ReceiptText} tip="Record payment" tone="green" onClick={() => A.pay(p.id)} />}</div> }]} />
    </>
  );
}
