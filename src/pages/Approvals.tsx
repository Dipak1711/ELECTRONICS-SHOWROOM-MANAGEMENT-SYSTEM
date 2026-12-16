import React, { useState } from 'react';
import { Check, CheckCheck, Eye, MessageSquare, X } from 'lucide-react';
import { Badge, DataTable, EmptyState, IconBtn, PageHeader, Tabs } from '../components/ui';
import { Person } from '../components/common';
import { Toolbar, Filter, matches } from '../components/Toolbar';
import { useActions } from '../components/actions';
import { useAuth, inScope } from '../lib/auth';
import { byDateDesc } from '../lib/hooks';
import { DB, Q } from '../lib/store';
import { canApprove } from '../lib/workflow';
import { fmtDate, money } from '../lib/utils';

export default function Approvals() {
  const A = useActions(); const { scope } = useAuth();
  const [tab, setTab] = useState('sale'); const [st, setSt] = useState('pending'); const [q, setQ] = useState('');
  const sets: any = {
    sale: { name: 'sale_requests', pending: 'Pending HO Approval' }, lp: { name: 'low_price_requests', pending: 'Pending' }, dl: { name: 'delivery_requests', pending: 'Pending' }
  };
  const get = (k: string) => inScope(DB.all(sets[k].name), scope).sort(byDateDesc());
  const cnt = (k: string) => get(k).filter(r => r.status === sets[k].pending).length;
  const rows = get(tab).filter(r => (st === 'all' || (st === 'pending' ? r.status === sets[tab].pending : r.status !== sets[tab].pending)) && matches(q, r.id, r.customerName, Q.productName(r.productId), Q.userName(r.createdBy)));
  const view = (r: any) => tab === 'sale' ? A.viewSale(r.id) : tab === 'lp' ? A.viewLP(r.id) : A.viewDelivery(r.id);
  const amount = (r: any) => tab === 'sale' ? money(r.total) : tab === 'lp' ? money(r.requestedPrice) : '-';
  return (
    <>
      <PageHeader title="Approval Center" subtitle="Review and decide every request from the branches in one place." />
      <Toolbar tabs={<Tabs value={tab} onChange={setTab} tabs={[{ key: 'sale', label: 'Sale Approvals', count: cnt('sale') }, { key: 'lp', label: 'Low Price Approvals', count: cnt('lp') }, { key: 'dl', label: 'Delivery Approvals', count: cnt('dl') }]} />} q={q} setQ={setQ} placeholder="Search request, customer or product">
        <Filter label="Status" value={st} onChange={v => setSt(v || 'pending')} options={[{ value: 'pending', label: 'Waiting for decision' }, { value: 'done', label: 'Decided' }, { value: 'all', label: 'All' }]} all="Waiting for decision" />
      </Toolbar>
      <DataTable defaultView="cards" rows={rows} onRowClick={view} empty={<EmptyState icon={CheckCheck} title="All caught up" message="There are no requests in this list." />}
        cols={[
          { h: 'Request ID', cell: r => <b>{r.id}</b> },
          { h: 'Branch', cell: r => Q.branchName(r.branch) },
          { h: 'Customer', cell: r => <Person name={r.customerName} sub={r.mobile} /> },
          { h: 'Product', cell: r => Q.productName(r.productId) },
          { h: tab === 'lp' ? 'Requested Price' : 'Amount', cell: r => <b>{amount(r)}</b> },
          { h: 'Request Date', cell: r => fmtDate(r.createdAt) },
          { h: 'Requested By', cell: r => Q.userName(r.createdBy) },
          { h: 'Status', cell: r => <Badge status={r.status} /> },
          { h: 'Actions', cls: 'text-right', cell: r => {
            const pend = r.status === sets[tab].pending && canApprove(r);
            return <div className="flex justify-end gap-0.5"><IconBtn icon={Eye} tip="View details" onClick={() => view(r)} />
              {pend && <><IconBtn icon={Check} tip="Approve" tone="green" onClick={() => tab === 'sale' ? A.approveSale(r.id) : tab === 'lp' ? A.lpApprove(r.id) : A.dlApprove(r.id)} />
                {tab === 'lp' && <IconBtn icon={MessageSquare} tip="Counter price" tone="blue" onClick={() => A.lpCounter(r.id)} />}
                <IconBtn icon={X} tip="Reject" tone="red" onClick={() => tab === 'sale' ? A.rejectSale(r.id) : tab === 'lp' ? A.lpReject(r.id) : A.dlReject(r.id)} /></>}</div>; } }
        ]} />
    </>
  );
}
