import React, { useState } from 'react';
import { Check, Eye, MessageSquare, Plus, Tag, Trash2, X } from 'lucide-react';
import { Badge, DataTable, EmptyState, IconBtn, PageHeader, Tabs } from '../components/ui';
import { Person, ProductCell } from '../components/common';
import { Toolbar, matches } from '../components/Toolbar';
import { useActions } from '../components/actions';
import { useAuth } from '../lib/auth';
import { useVisible, byDateDesc } from '../lib/hooks';
import { Q } from '../lib/store';
import { canApprove } from '../lib/workflow';
import { fmtDate, money } from '../lib/utils';

export default function LowPrice() {
  const A = useActions(); const { scope } = useAuth();
  const all = useVisible('low_price_requests').sort(byDateDesc());
  const [tab, setTab] = useState('all'); const [q, setQ] = useState('');
  const tabs = [['all', 'All'], ['Pending', 'Pending'], ['Counter Offered', 'Counter Offered'], ['Approved', 'Approved'], ['Rejected', 'Rejected']];
  const rows = all.filter(r => (tab === 'all' || r.status === tab) && matches(q, r.id, r.customerName, r.mobile, Q.productName(r.productId)));
  return (
    <>
      <PageHeader title="Low Price Requests" subtitle="Ask HO for a special price when a customer wants a lower price." actions={<button className="btn btn-primary" onClick={() => A.newLP()}><Plus size={17} />New Low Price Request</button>} />
      <Toolbar tabs={<Tabs value={tab} onChange={setTab} tabs={tabs.map(([k, l]) => ({ key: k, label: l, count: k === 'all' ? all.length : all.filter(r => r.status === k).length }))} />} q={q} setQ={setQ} placeholder="Search by ID, customer or product" />
      <DataTable rows={rows} onRowClick={r => A.viewLP(r.id)} empty={<EmptyState icon={Tag} title="No low price requests" message="When a customer asks for a lower price, create a request here." />}
        cols={[
          { h: 'Request', cell: r => <Person name={r.id} sub={fmtDate(r.createdAt)} /> },
          { h: 'Branch', hide: scope !== 'ALL', cell: r => Q.branchName(r.branch) },
          { h: 'Customer', cell: r => <Person name={r.customerName} sub={r.mobile} /> },
          { h: 'Product', cell: r => <ProductCell pid={r.productId} /> },
          { h: 'Current Price', cell: r => money(r.currentPrice) },
          { h: 'Requested', cell: r => <b>{money(r.requestedPrice)}</b> },
          { h: 'Approved / Counter', cell: r => r.status === 'Approved' ? <b className="text-emerald-700">{money(r.approvedPrice)}</b> : r.status === 'Counter Offered' ? <b className="text-violet-700">{money(r.counterPrice)}</b> : '-' },
          { h: 'Status', cell: r => <div className="flex flex-col items-start gap-1"><Badge status={r.status} />{r.usedBy && <span className="text-[11px] text-slate-500">Used in {r.usedBy}</span>}</div> },
          { h: 'Actions', cls: 'text-right', cell: r => <div className="flex justify-end gap-0.5">
            <IconBtn icon={Eye} tip="View" onClick={() => A.viewLP(r.id)} />
            {r.status === 'Pending' && canApprove(r) && <><IconBtn icon={Check} tip="Approve" tone="green" onClick={() => A.lpApprove(r.id)} /><IconBtn icon={MessageSquare} tip="Counter price" tone="blue" onClick={() => A.lpCounter(r.id)} /><IconBtn icon={X} tip="Reject" tone="red" onClick={() => A.lpReject(r.id)} /></>}
            {!r.usedBy && r.status !== 'Pending' && <IconBtn icon={Trash2} tip="Delete" onClick={() => A.delLP(r.id)} />}
          </div> }
        ]} />
    </>
  );
}
