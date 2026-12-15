import React from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart, Pie, PieChart } from 'recharts';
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

export function Spark({ values, color = '#3b82f6' }: { values: number[]; color?: string }) {
  const w = 110, h = 38, max = Math.max(1, ...values), n = Math.max(values.length - 1, 1);
  const pts = values.map((v, i) => [(i / n) * w, h - 3 - (v / max) * (h - 8)]);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="min-w-0 flex-1 max-w-[120px]">
      <path d={`${line} L${w} ${h} L0 ${h} Z`} fill={color} opacity="0.12" /><path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export const DONUT_COLORS = ['#2563eb', '#f59e0b', '#8b5cf6', '#10b981', '#cbd5e1'];
export function Donut({ data, center, sub, size = 170 }: { data: { name: string; value: number }[]; center: string; sub: string; size?: number }) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <PieChart width={size} height={size}>
        <Pie data={data} dataKey="value" innerRadius={size * 0.34} outerRadius={size * 0.48} paddingAngle={2} startAngle={90} endAngle={-270} stroke="none">
          {data.map((_, i) => <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />)}
        </Pie>
      </PieChart>
      <div className="absolute inset-0 grid place-items-center text-center pointer-events-none"><div><p className="text-xl font-bold leading-tight">{center}</p><p className="text-[11px] text-slate-500">{sub}</p></div></div>
    </div>
  );
}
