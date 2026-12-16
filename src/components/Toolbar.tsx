import React from 'react';
import { FilterX } from 'lucide-react';
import { SearchBox, Select } from './ui';

export function Toolbar({ q, setQ, placeholder, children, tabs }: { q: string; setQ: (v: string) => void; placeholder?: string; children?: React.ReactNode; tabs?: React.ReactNode }) {
  const kids = React.Children.toArray(children).filter(Boolean) as React.ReactElement<any>[];
  const kidList = kids.flatMap(k => (k.type === React.Fragment ? React.Children.toArray((k.props as any).children) : [k])) as React.ReactElement<any>[];
  const active = !!q || kidList.some(k => k?.props?.onChange && k.props.value);
  const clear = () => { setQ(''); kidList.forEach(k => k?.props?.onChange && k.props.value && k.props.onChange('')); };
  const clearBtn = active && <button className="btn btn-ghost h-10 text-red-600 hover:bg-red-50" onClick={clear}><FilterX size={16} />Clear</button>;
  const slot = <span id="view-slot" className="ml-auto" />;
  const row = (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex-1 min-w-[240px]"><SearchBox value={q} onChange={setQ} placeholder={placeholder} /></div>
      {children}{clearBtn}{slot}
    </div>);
  return (
    <div className="card p-3 my-3 no-print">
      {tabs && <div className="mb-3 pb-3 border-b border-slate-100 overflow-x-auto">{tabs}</div>}
      {row}
    </div>
  );
}
export const Filter = ({ value, onChange, options, all }: { value: string; onChange: (v: string) => void; options: any[]; all: string; label?: string }) => (
  <div className="w-full sm:w-44"><Select value={value} onChange={onChange} options={options} placeholder={all} /></div>
);
export const matches = (q: string, ...vals: any[]) => { const s = q.trim().toLowerCase(); return !s || vals.join(' ').toLowerCase().includes(s); };
