import React from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart } from 'recharts';
import { money } from '../lib/utils';

const C = ['#2563eb', '#0ea5e9', '#8b5cf6', '#10b981', '#f59e0b'];
const short = (n: number) => n >= 10000000 ? (n / 10000000).toFixed(1) + 'Cr' : n >= 100000 ? (n / 100000).toFixed(1) + 'L' : n >= 1000 ? Math.round(n / 1000) + 'K' : String(n);
export function SalesArea({ data }: { data: { label: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ left: -10, right: 8, top: 8 }}>
        <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2563eb" stopOpacity={0.3} /><stop offset="100%" stopColor="#2563eb" stopOpacity={0} /></linearGradient></defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
        <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} tickFormatter={short} />
        <Tooltip formatter={(v: any) => [money(v), 'Sales']} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} />
        <Area type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2.5} fill="url(#g1)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
export function GroupBars({ data, keys, height = 260, money: m = true }: { data: any[]; keys: string[]; height?: number; money?: boolean }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ left: -10, right: 8, top: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} tickFormatter={m ? short : undefined} />
        <Tooltip formatter={(v: any) => (m ? money(v) : v)} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} />
        {keys.length > 1 && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />}
        {keys.map((k, i) => <Bar key={k} dataKey={k} fill={C[i % C.length]} radius={[6, 6, 0, 0]} maxBarSize={44} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}
export function HBars({ data, valueFmt = (v: number) => String(v) }: { data: { label: string; value: number }[]; valueFmt?: (v: number) => string }) {
  const max = Math.max(1, ...data.map(d => d.value));
  return (
    <div className="space-y-3">
      {data.map((d, i) => (
        <div key={d.label}><div className="flex justify-between text-sm mb-1"><span className="font-semibold truncate pr-2">{d.label}</span><span className="text-slate-600 font-semibold shrink-0">{valueFmt(d.value)}</span></div>
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full transition-all" style={{ width: `${(d.value / max) * 100}%`, background: C[i % C.length] }} /></div></div>
      ))}
    </div>
  );
}
