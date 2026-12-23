import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { useGetDiscountMedicinesQuery, useGetMembershipSettingsQuery, useSetMedicineDiscountsMutation } from '../../../store/api/membershipApi';
import { Pagination } from '../../../components/common/Pagination';
import { NoticeBar, cardClass, errorText, inputClass, type Notice } from './shared';

/** The most a member (or anyone) can get off a medicine: 0 = no discount, empty = the full member discount */
export const MedicineDiscountTab: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [limitedOnly, setLimitedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<string[]>([]);
  const [value, setValue] = useState('');
  const [notice, setNotice] = useState<Notice>(null);
  const limit = 20;
  const { data: rules } = useGetMembershipSettingsQuery();
  const { data, isLoading, isFetching, error } = useGetDiscountMedicinesQuery({ search: search.trim() || undefined, category: category || undefined, filter: limitedOnly ? 'limited' : undefined, page, limit });
  const [save, { isLoading: saving }] = useSetMedicineDiscountsMutation();
  const rows = data?.data || [];
  const percent = rules?.data.discountPercent ?? 10;
  const allPicked = rows.length > 0 && rows.every((r) => picked.includes(r.id));
  const invalid = value !== '' && !(Number(value) >= 0 && Number(value) <= 100);

  const apply = async (target: { ids?: string[]; category?: string }, max: number | null) => {
    setNotice(null);
    try {
      const res = await save({ ...target, maxDiscountPercent: max }).unwrap();
      setNotice({ ok: true, text: res.message });
      setPicked([]);
    } catch (e) {
      setNotice({ ok: false, text: errorText(e, 'Could not save.') });
    }
  };
  const applyCategory = () => {
    const c = data?.categories.find((x) => x.category === category);
    const to = value === '' ? 'the full member discount' : `at most ${value}% discount`;
    if (window.confirm(`Set ${to} for all ${c?.count ?? ''} medicines in "${category}"?`)) apply({ category }, value === '' ? null : Number(value));
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-sky-50 border border-sky-100 text-xs text-sky-950">
        কোনো ওষুধে ছাড় কম বা একেবারে না দিতে চাইলে এখানে সেট করুন। <b>0%</b> মানে ছাড় নেই, <b>খালি</b> মানে পুরো মেম্বার ছাড় ({percent}%)। এই সীমা POS-এ হাতে দেওয়া ছাড়েও লাগে।
      </div>
      <NoticeBar notice={notice} />
      <div className={`${cardClass} p-4 space-y-4`}>
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); setPicked([]); }} placeholder="Medicine or generic" className={`${inputClass} w-full pl-9`} />
          </label>
          <select aria-label="Category" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); setPicked([]); }} className={`${inputClass} max-w-[220px]`}>
            <option value="">All categories</option>
            {(data?.categories || []).filter((c) => c.category).map((c) => (
              <option key={c.category} value={c.category || ''}>{c.category} ({c.count})</option>
            ))}
          </select>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer">
            <input type="checkbox" checked={limitedOnly} onChange={(e) => { setLimitedOnly(e.target.checked); setPage(1); setPicked([]); }} className="h-4 w-4 accent-[#008A3D]" />
            Only limited ({data?.limited ?? 0})
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl bg-slate-50 text-xs">
          <span className="font-bold text-dark">Max discount</span>
          <input aria-label="Max discount percent" value={value} onChange={(e) => /^\d*\.?\d*$/.test(e.target.value) && setValue(e.target.value)} inputMode="decimal" placeholder="full" className={`${inputClass} w-20 text-right ${invalid ? 'border-rose-400' : ''}`} />
          <span className="font-semibold text-slate-500">%</span>
          <button type="button" disabled={!picked.length || invalid || saving} onClick={() => apply({ ids: picked }, value === '' ? null : Number(value))} className="h-10 px-4 rounded-xl bg-primary text-white font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
            Set for {picked.length} chosen
          </button>
          {category && (
            <button type="button" disabled={invalid || saving} onClick={applyCategory} className="h-10 px-4 rounded-xl border border-slate-300 bg-white font-bold text-slate-700 cursor-pointer disabled:opacity-40">
              Set for all "{category}"
            </button>
          )}
        </div>

        {error ? <NoticeBar notice={{ ok: false, text: errorText(error, 'Could not load the medicines.') }} /> : null}
        <div className={`overflow-x-auto ${isFetching ? 'opacity-60' : ''}`}>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="py-2 pr-3 w-8">
                  <input type="checkbox" aria-label="Choose all on this page" checked={allPicked} onChange={() => setPicked(allPicked ? [] : rows.map((r) => r.id))} className="h-4 w-4 accent-[#008A3D]" />
                </th>
                <th className="py-2 pr-3 font-semibold">Medicine</th>
                <th className="py-2 pr-3 font-semibold">Category</th>
                <th className="py-2 font-semibold text-right">Member gets</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => {
                const gets = m.maxDiscountPercent === null ? percent : Math.min(percent, m.maxDiscountPercent);
                return (
                  <tr key={m.id} className="border-b border-slate-50">
                    <td className="py-2.5 pr-3">
                      <input type="checkbox" aria-label={`Choose ${m.name}`} checked={picked.includes(m.id)} onChange={() => setPicked((p) => (p.includes(m.id) ? p.filter((x) => x !== m.id) : [...p, m.id]))} className="h-4 w-4 accent-[#008A3D]" />
                    </td>
                    <td className="py-2.5 pr-3"><div className="font-bold text-dark">{m.name}</div><div className="text-slate-500">{m.generic}</div></td>
                    <td className="py-2.5 pr-3 text-slate-600">{m.category}</td>
                    <td className="py-2.5 text-right">
                      <span className={`px-2 py-1 rounded-full font-bold ${gets === 0 ? 'bg-rose-50 text-rose-700' : m.maxDiscountPercent !== null ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>
                        {gets === 0 ? 'No discount' : `${gets}%`}
                      </span>
                      {m.maxDiscountPercent !== null && <div className="text-slate-500 mt-1">limit {m.maxDiscountPercent}%</div>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!isLoading && !error && !rows.length && <p className="py-8 text-center text-sm text-slate-500">No medicine found.</p>}
        </div>
        <Pagination currentPage={page} totalPages={data?.pagination.totalPages || 1} totalItems={data?.pagination.total} itemsPerPage={limit} onPageChange={(p) => { setPage(p); setPicked([]); }} noun="medicines" />
      </div>
    </div>
  );
};
