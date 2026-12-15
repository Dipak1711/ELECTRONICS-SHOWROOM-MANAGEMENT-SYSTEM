import React from 'react';
import { FilterX } from 'lucide-react';
import { SearchBox, Select } from './ui';

export function Toolbar({ q, setQ, placeholder, children, tabs }: { q: string; setQ: (v: string) => void; placeholder?: string; children?: React.ReactNode; tabs?: React.ReactNode }) {
  const kids = React.Children.toArray(children).filter(Boolean) as React.ReactElement<any>[];
  const kidList = kids.flatMap(k => (k.type === React.Fragment ? React.Children.toArray((k.props as any).children) : [k])) as React.ReactElement<any>[];
  const active = !!q || kidList.some(k => k?.props?.onChange && k.props.value);
  const clear = () => { setQ(''); kidList.forEach(k => k?.props?.onChange && k.props.value && k.props.onChange('')); };
  const clearBtn = active && <button className="btn btn-ghost h-10 text-red-600 hover:bg-red-50" onClick={clear}><FilterX size={16} />Clear</button>;
  if (tabs) return (
    <div className="card p-2.5 my-3 flex flex-wrap items-center justify-between gap-3 no-print">
      <div className="min-w-0 max-w-full">{tabs}</div>
      <div className="flex flex-wrap items-center gap-3 ml-auto">
        <div className="w-full sm:w-72"><SearchBox value={q} onChange={setQ} placeholder={placeholder} /></div>
        {children}{clearBtn}
      </div>
    </div>
  );
  return (
    <div className="flex flex-wrap items-center gap-3 my-3 no-print">
      <div className="flex-1 min-w-[240px] max-w-lg"><SearchBox value={q} onChange={setQ} placeholder={placeholder} /></div>
      {children}{clearBtn}
    </div>
  );
}
export const Filter = ({ value, onChange, options, all }: { value: string; onChange: (v: string) => void; options: any[]; all: string; label?: string }) => (
  <div className="w-full sm:w-44"><Select value={value} onChange={onChange} options={options} placeholder={all} /></div>
);
export const matches = (q: string, ...vals: any[]) => { const s = q.trim().toLowerCase(); return !s || vals.join(' ').toLowerCase().includes(s); };
