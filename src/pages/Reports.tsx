import React, { useMemo, useState } from 'react';
import { Download, FileBarChart, Printer } from 'lucide-react';
import { EmptyState, PageHeader, Select, StatCard } from '../components/ui';
import { cn } from '../lib/utils';
import { Filter, Toolbar, matches } from '../components/Toolbar';
import { GroupBars } from '../components/charts';
import { useAuth, inScope } from '../lib/auth';
import { DB, Q } from '../lib/store';
import { downloadCSV, fmtDate, inRange, money, num, ymd, rangeFor } from '../lib/utils';
import { paymentStatus } from '../lib/workflow';
import { IndianRupee, Hash, Percent } from 'lucide-react';

type Col = { h: string; v: (r: any) => any; f?: 'money' | 'date' | 'num' };
type Out = { cols: Col[]; rows: any[]; summary: [string, string | number][]; chart?: { key: string; label: string } };
type Ctx = { range: [Date, Date]; scope: string };
const sum = (a: any[], f: (x: any) => number) => a.reduce((s, x) => s + f(x), 0);
const group = (rows: any[], key: (r: any) => string) => { const m: Record<string, any[]> = {}; rows.forEach(r => (m[key(r)] = m[key(r)] || []).push(r)); return m; };
const salesIn = (c: Ctx) => inScope(DB.all('sales'), c.scope).filter(s => inRange(s.date, c.range));
const salesCols = (): Col[] => [{ h: 'Sale ID', v: s => s.id }, { h: 'Date', v: s => s.date, f: 'date' }, { h: 'Branch', v: s => Q.branchName(s.branch) }, { h: 'Customer', v: s => Q.customer(s.customerId)?.name }, { h: 'Product', v: s => Q.productFull(s.productId) }, { h: 'Qty', v: s => s.qty, f: 'num' }, { h: 'Amount', v: s => s.total, f: 'money' }];
const totals = (rows: any[]): [string, string | number][] => [['Total Sales', rows.length], ['Total Amount', money(sum(rows, s => s.total))]];

const REPORTS: { id: string; name: string; desc: string; run: (c: Ctx) => Out }[] = [
  { id: 'daily', name: 'Daily Sales Report', desc: 'Sales day by day', run: c => {
    const g = group(salesIn(c), s => ymd(new Date(s.date))); const rows = Object.keys(g).sort().reverse().map(d => ({ d, n: g[d].length, amt: sum(g[d], s => s.total), disc: sum(g[d], s => s.discount) }));
    return { cols: [{ h: 'Date', v: r => r.d, f: 'date' }, { h: 'Sales', v: r => r.n, f: 'num' }, { h: 'Sales Amount', v: r => r.amt, f: 'money' }, { h: 'Discount Given', v: r => r.disc, f: 'money' }, { h: 'Average Sale', v: r => r.n ? Math.round(r.amt / r.n) : 0, f: 'money' }], rows, summary: [['Days with sales', rows.length], ['Total Sales', sum(rows, r => r.n)], ['Total Amount', money(sum(rows, r => r.amt))], ['Total Discount', money(sum(rows, r => r.disc))]], chart: { key: 'amt', label: 'd' } }; } },
  { id: 'monthly', name: 'Monthly Sales Report', desc: 'Sales month by month', run: c => {
    const g = group(salesIn(c), s => s.date.slice(0, 7)); const rows = Object.keys(g).sort().reverse().map(m => ({ m, n: g[m].length, amt: sum(g[m], s => s.total), disc: sum(g[m], s => s.discount) }));
    return { cols: [{ h: 'Month', v: r => new Date(r.m + '-01').toLocaleString('en', { month: 'long', year: 'numeric' }) }, { h: 'Sales', v: r => r.n, f: 'num' }, { h: 'Sales Amount', v: r => r.amt, f: 'money' }, { h: 'Discount Given', v: r => r.disc, f: 'money' }], rows, summary: [['Months', rows.length], ['Total Sales', sum(rows, r => r.n)], ['Total Amount', money(sum(rows, r => r.amt))]], chart: { key: 'amt', label: 'm' } }; } },
  { id: 'branch', name: 'Branch-wise Sales Report', desc: 'Compare branches', run: c => {
    const s = salesIn(c); const rows = Q.branches().filter((b: any) => c.scope === 'ALL' || b.id === c.scope).map((b: any) => { const x = s.filter(y => y.branch === b.id); return { b: b.name, n: x.length, qty: sum(x, y => y.qty), amt: sum(x, y => y.total), disc: sum(x, y => y.discount) }; });
    return { cols: [{ h: 'Branch', v: r => r.b }, { h: 'Sales', v: r => r.n, f: 'num' }, { h: 'Pieces Sold', v: r => r.qty, f: 'num' }, { h: 'Sales Amount', v: r => r.amt, f: 'money' }, { h: 'Discount Given', v: r => r.disc, f: 'money' }], rows, summary: totals(s), chart: { key: 'amt', label: 'b' } }; } },
  { id: 'product', name: 'Product-wise Sales Report', desc: 'Which products sell most', run: c => {
    const g = group(salesIn(c), s => s.productId); const rows = Object.keys(g).map(id => ({ p: Q.productFull(id), cat: Q.product(id)?.category, qty: sum(g[id], s => s.qty), amt: sum(g[id], s => s.total) })).sort((a, b) => b.amt - a.amt);
    return { cols: [{ h: 'Product', v: r => r.p }, { h: 'Category', v: r => r.cat }, { h: 'Pieces Sold', v: r => r.qty, f: 'num' }, { h: 'Sales Amount', v: r => r.amt, f: 'money' }], rows, summary: [['Products sold', rows.length], ['Pieces', sum(rows, r => r.qty)], ['Total Amount', money(sum(rows, r => r.amt))]], chart: { key: 'amt', label: 'p' } }; } },
  { id: 'staff', name: 'Staff-wise Sales Report', desc: 'Sales by salesperson', run: c => {
    const g = group(salesIn(c), s => s.staffId); const rows = Object.keys(g).map(id => ({ n: Q.userName(id), br: Q.branchName(Q.user(id)?.branch), cnt: g[id].length, amt: sum(g[id], s => s.total), disc: sum(g[id], s => s.discount) })).sort((a, b) => b.amt - a.amt);
    return { cols: [{ h: 'Staff', v: r => r.n }, { h: 'Branch', v: r => r.br }, { h: 'Sales', v: r => r.cnt, f: 'num' }, { h: 'Sales Amount', v: r => r.amt, f: 'money' }, { h: 'Discount Given', v: r => r.disc, f: 'money' }], rows, summary: [['Staff', rows.length], ['Total Amount', money(sum(rows, r => r.amt))]], chart: { key: 'amt', label: 'n' } }; } },
  { id: 'discount', name: 'Discount Report', desc: 'Discounts given on sales', run: c => {
    const rows = salesIn(c).filter(s => s.discount > 0).sort((a, b) => b.discount - a.discount);
    return { cols: [{ h: 'Sale ID', v: s => s.id }, { h: 'Date', v: s => s.date, f: 'date' }, { h: 'Branch', v: s => Q.branchName(s.branch) }, { h: 'Product', v: s => Q.productFull(s.productId) }, { h: 'List Price', v: s => s.listPrice, f: 'money' }, { h: 'Sold At', v: s => s.unitPrice, f: 'money' }, { h: 'Discount', v: s => s.discount, f: 'money' }, { h: 'Discount %', v: s => s.listPrice ? +((s.discount / (s.listPrice * s.qty)) * 100).toFixed(1) : 0 }, { h: 'Staff', v: s => Q.userName(s.staffId) }], rows, summary: [['Sales with discount', rows.length], ['Total Discount', money(sum(rows, s => s.discount))], ['Average Discount %', (rows.length ? sum(rows, s => s.listPrice ? s.discount / (s.listPrice * s.qty) * 100 : 0) / rows.length : 0).toFixed(1) + '%']] }; } },
  { id: 'lowprice', name: 'Low Price Approval Report', desc: 'Special price requests and decisions', run: c => {
    const rows = inScope(DB.all('low_price_requests'), c.scope).filter(r => inRange(r.createdAt, c.range)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { cols: [{ h: 'Request', v: r => r.id }, { h: 'Date', v: r => r.createdAt, f: 'date' }, { h: 'Branch', v: r => Q.branchName(r.branch) }, { h: 'Customer', v: r => r.customerName }, { h: 'Product', v: r => Q.productName(r.productId) }, { h: 'Current Price', v: r => r.currentPrice, f: 'money' }, { h: 'Requested', v: r => r.requestedPrice, f: 'money' }, { h: 'Approved / Counter', v: r => r.approvedPrice || r.counterPrice || 0, f: 'money' }, { h: 'Status', v: r => r.status }], rows, summary: [['Requests', rows.length], ['Approved', rows.filter(r => r.status === 'Approved').length], ['Rejected', rows.filter(r => r.status === 'Rejected').length], ['Pending', rows.filter(r => r.status === 'Pending').length]] }; } },
  { id: 'stock', name: 'Stock Report', desc: 'Current stock in each branch', run: c => {
    const rows = inScope(DB.all('stock'), c.scope).filter(s => Q.product(s.productId)).sort((a, b) => Q.productName(a.productId).localeCompare(Q.productName(b.productId)));
    return { cols: [{ h: 'Product', v: s => Q.productFull(s.productId) }, { h: 'Category', v: s => Q.product(s.productId).category }, { h: 'Branch', v: s => Q.branchName(s.branch) }, { h: 'Stock', v: s => s.qty, f: 'num' }, { h: 'NLC', v: s => Q.product(s.productId).nlc ? 'NLC' : 'Non-NLC' }, { h: 'Stock Value', v: s => s.qty * Q.price(s.productId).price, f: 'money' }], rows, summary: [['Total Stock', sum(rows, s => s.qty)], ['Stock Value', money(sum(rows, s => s.qty * Q.price(s.productId).price))], ['Out of Stock Items', rows.filter(s => s.qty === 0).length]] }; } },
  { id: 'nlc', name: 'NLC / Non-NLC Stock Report', desc: 'NLC and Non-NLC stock by category', run: c => {
    const st = inScope(DB.all('stock'), c.scope).filter(s => Q.product(s.productId)); const g = group(st, s => Q.product(s.productId).category);
    const rows = Object.keys(g).map(k => { const n = sum(g[k].filter(s => Q.product(s.productId).nlc), s => s.qty), t = sum(g[k], s => s.qty); return { k, n, o: t - n, t }; });
    return { cols: [{ h: 'Category', v: r => r.k }, { h: 'NLC Stock', v: r => r.n, f: 'num' }, { h: 'Non-NLC Stock', v: r => r.o, f: 'num' }, { h: 'Total Stock', v: r => r.t, f: 'num' }], rows, summary: [['NLC Stock', sum(rows, r => r.n)], ['Non-NLC Stock', sum(rows, r => r.o)], ['Total', sum(rows, r => r.t)]], chart: { key: 't', label: 'k' } }; } },
  { id: 'delivery', name: 'Delivery Report', desc: 'Delivery requests and results', run: c => {
    const rows = inScope(DB.all('delivery_requests'), c.scope).filter(r => inRange(r.createdAt, c.range)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { cols: [{ h: 'Delivery', v: r => r.id }, { h: 'Sale ID', v: r => r.saleId }, { h: 'Branch', v: r => Q.branchName(r.branch) }, { h: 'Customer', v: r => r.customerName }, { h: 'Product', v: r => Q.productName(r.productId) }, { h: 'Delivery Date', v: r => r.date, f: 'date' }, { h: 'Delivery Staff', v: r => r.staffId ? Q.userName(r.staffId) : '-' }, { h: 'Status', v: r => r.status }], rows, summary: [['Requests', rows.length], ['Delivered', rows.filter(r => r.status === 'Delivered').length], ['In Progress', rows.filter(r => ['Assigned', 'Out for Delivery', 'Approved'].includes(r.status)).length], ['Pending', rows.filter(r => r.status === 'Pending').length]] }; } },
  { id: 'collection', name: 'Payment Collection Report', desc: 'Money received in the period', run: c => {
    const rows: any[] = []; inScope(DB.all('payments'), c.scope).forEach(p => (p.entries || []).forEach((e: any) => { if (inRange(e.at, c.range)) rows.push({ ...e, saleId: p.saleId, customer: Q.customer(p.customerId)?.name, branch: p.branch }); }));
    rows.sort((a, b) => b.at.localeCompare(a.at)); const modes = group(rows, r => r.mode);
    return { cols: [{ h: 'Date', v: r => r.at, f: 'date' }, { h: 'Sale ID', v: r => r.saleId }, { h: 'Branch', v: r => Q.branchName(r.branch) }, { h: 'Customer', v: r => r.customer }, { h: 'Mode', v: r => r.mode }, { h: 'Reference', v: r => r.ref || '-' }, { h: 'Amount', v: r => r.amount, f: 'money' }], rows, summary: [['Total Collection', money(sum(rows, r => r.amount))], ['Payments', rows.length], ...Object.keys(modes).map(m => [m, money(sum(modes[m], r => r.amount))] as [string, string])] }; } },
  { id: 'pending', name: 'Pending Payment Report', desc: 'Customers who still need to pay', run: c => {
    const rows = inScope(DB.all('payments'), c.scope).filter(p => p.total - p.paid > 0).sort((a, b) => (b.total - b.paid) - (a.total - a.paid));
    return { cols: [{ h: 'Sale ID', v: p => p.saleId }, { h: 'Date', v: p => p.date, f: 'date' }, { h: 'Branch', v: p => Q.branchName(p.branch) }, { h: 'Customer', v: p => Q.customer(p.customerId)?.name }, { h: 'Mobile', v: p => Q.customer(p.customerId)?.mobile }, { h: 'Total', v: p => p.total, f: 'money' }, { h: 'Paid', v: p => p.paid, f: 'money' }, { h: 'Pending', v: p => p.total - p.paid, f: 'money' }, { h: 'Status', v: p => paymentStatus(p) }], rows, summary: [['Customers with pending payment', rows.length], ['Total Pending', money(sum(rows, p => p.total - p.paid))]] }; } }
];
const show = (c: Col, r: any) => { const v = c.v(r); return c.f === 'money' ? money(v) : c.f === 'date' ? fmtDate(v) : c.f === 'num' ? num(v) : v ?? '-'; };
const csvVal = (c: Col, r: any) => { const v = c.v(r); return c.f === 'date' ? ymd(new Date(v)) : v; };

export default function Reports() {
  const { scope: topScope, isHO } = useAuth(); const company = Q.settings().company || {};
  const [id, setId] = useState('daily'); const [pk, setPk] = useState('month'); const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [br, setBr] = useState(''); const [q, setQ] = useState('');
  const scope = topScope !== 'ALL' ? topScope : (isHO && br ? br : 'ALL');
  const range = rangeFor(pk as any, from, to);
  const rep = REPORTS.find(r => r.id === id)!;
  const out = useMemo(() => rep.run({ range, scope }), [id, pk, from, to, scope, DB.all('sales').length, DB.all('payments').length, JSON.stringify(DB.all('payments').map(p => p.paid))]);
  const rows = out.rows.filter(r => !q.trim() || matches(q, ...out.cols.map(c => String(show(c, r)))));
  const chartData = out.chart ? rows.slice(0, 31).reverse().map(r => ({ label: String(out.chart!.label === 'd' ? fmtDate(r.d).slice(0, 6) : r[out.chart!.label]).slice(0, 14), value: r[out.chart!.key] })) : null;
  const usesDates = !['stock', 'nlc', 'pending'].includes(id);
  const exportCsv = () => downloadCSV(`${rep.name.replace(/\s+/g, '_')}_${ymd(new Date())}`, out.cols.map(c => c.h), rows.map(r => out.cols.map(c => csvVal(c, r))));
  return (
    <>
      <PageHeader title="Reports" subtitle="Choose a report, set the dates, then print or download it." actions={<><button className="btn btn-ghost" onClick={exportCsv}><Download size={16} />Export CSV</button><button className="btn btn-primary" onClick={() => window.print()}><Printer size={16} />Print</button></>} />
      <div className="grid lg:grid-cols-[250px_1fr] gap-5">
        <div className="no-print">
          <div className="lg:hidden"><Select value={id} onChange={setId} options={REPORTS.map(r => ({ value: r.id, label: r.name }))} /></div>
          <div className="hidden lg:block card p-2 space-y-0.5 sticky top-20">{REPORTS.map(r => <button key={r.id} onClick={() => setId(r.id)} className={cn('w-full text-left px-3 py-2.5 rounded-xl transition', id === r.id ? 'bg-brand-50 text-brand-700' : 'hover:bg-slate-50')}><span className="block text-sm font-semibold">{r.name}</span><span className="block text-[11px] text-slate-500">{r.desc}</span></button>)}</div>
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3 mb-4 no-print">
            {usesDates && <><div className="w-44"><Select value={pk} onChange={setPk} options={[{ value: 'today', label: 'Today' }, { value: 'yesterday', label: 'Yesterday' }, { value: 'week', label: 'This Week' }, { value: 'month', label: 'This Month' }, { value: 'custom', label: 'Custom / All Time' }]} /></div>
              {pk === 'custom' && <><input type="date" className="input !w-40" value={from} onChange={e => setFrom(e.target.value)} /><span className="text-slate-400">to</span><input type="date" className="input !w-40" value={to} onChange={e => setTo(e.target.value)} /></>}</>}
            {isHO && topScope === 'ALL' && <Filter value={br} onChange={setBr} options={Q.branches().map((b: any) => ({ value: b.id, label: b.name }))} all="All branches" />}
            <input className="input !w-56" placeholder="Search in report..." value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <div id="print-area">
            <div className="hidden print:block mb-4"><h2 className="text-xl font-bold">{company.name}</h2><p className="text-sm">{rep.name} · {scope === 'ALL' ? 'All branches' : Q.branchName(scope)}{usesDates ? ` · ${fmtDate(range[0])} to ${fmtDate(range[1])}` : ''}</p></div>
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-4">{out.summary.slice(0, 4).map(([l, v], i) => <StatCard key={l} label={l} value={v} icon={i === 0 ? Hash : i === 3 ? Percent : IndianRupee} tone={['blue', 'green', 'violet', 'amber'][i]} />)}</div>
            {chartData && chartData.length > 1 && <div className="card p-5 mb-4 no-print"><GroupBars data={chartData.map(d => ({ label: d.label, Amount: d.value }))} keys={['Amount']} height={220} money={out.chart!.key !== 't' && out.chart!.key !== 'n'} /></div>}
            {rows.length === 0 ? <div className="card"><EmptyState icon={FileBarChart} title="No data for these filters" message="Try a wider date range." /></div> :
              <div className="card overflow-hidden"><div className="overflow-x-auto"><table className="rt w-full"><thead><tr>{out.cols.map(c => <th key={c.h} className="th">{c.h}</th>)}</tr></thead>
                <tbody className="divide-y divide-slate-100">{rows.slice(0, 500).map((r, i) => <tr key={i}>{out.cols.map(c => <td key={c.h} data-label={c.h} className={cn('td', c.f === 'money' && 'font-semibold')}>{show(c, r)}</td>)}</tr>)}</tbody></table></div>
                <p className="px-4 py-3 text-xs text-slate-500 border-t border-slate-100">{rows.length} row(s)</p></div>}
          </div>
        </div>
      </div>
    </>
  );
}
