import React, { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Search, Star, X } from 'lucide-react';
import { useAdjustMemberPointsMutation, useGetMemberTransactionsQuery, useGetMembersQuery, type Member, type PointsTransaction } from '../../../store/api/membershipApi';
import { Pagination } from '../../../components/common/Pagination';
import { NoticeBar, cardClass, errorText, inputClass, taka, when, type Notice } from './shared';

const TYPE_LABEL: Record<PointsTransaction['type'], string> = { earn: 'Earned', redeem: 'Used', refund: 'Returned', adjust: 'By admin' };

export const MembersTab: React.FC = () => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'members' | 'all'>('members');
  const [sort, setSort] = useState<'recent' | 'points'>('recent');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Member | null>(null);
  const limit = 15;
  const { data, isLoading, isFetching, error } = useGetMembersQuery({ search: search.trim() || undefined, filter, sort, page, limit });
  const s = data?.summary;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Members', value: s ? s.members.toLocaleString() : '—', hint: 'ফার্মেসি মেম্বার করেছে' },
          { label: 'Points not used yet', value: s ? s.points.toLocaleString() : '—', hint: s ? `মূল্য ${taka(s.pointsWorth)}` : '' },
          { label: 'Member discount given', value: s ? taka(s.memberDiscount) : '—', hint: 'এ পর্যন্ত মোট' },
          { label: 'Points discount given', value: s ? taka(s.pointsDiscount) : '—', hint: s ? `${s.used.toLocaleString()} পয়েন্ট ব্যবহার` : '' },
        ].map((c) => (
          <div key={c.label} className={`${cardClass} p-4`}>
            <div className="text-xs font-semibold text-slate-500">{c.label}</div>
            <div className="text-xl font-black text-dark mt-1">{c.value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{c.hint}</div>
          </div>
        ))}
      </div>

      <div className={`${cardClass} p-4 space-y-4`}>
        <div className="flex flex-wrap gap-3">
          <label className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Name, phone or Member ID"
              className={`${inputClass} w-full pl-9`}
            />
          </label>
          <select aria-label="Who to show" value={filter} onChange={(e) => { setFilter(e.target.value as 'members' | 'all'); setPage(1); }} className={inputClass}>
            <option value="members">Members only</option>
            <option value="all">All app accounts</option>
          </select>
          <select aria-label="Sort" value={sort} onChange={(e) => { setSort(e.target.value as 'recent' | 'points'); setPage(1); }} className={inputClass}>
            <option value="recent">Newest first</option>
            <option value="points">Most points first</option>
          </select>
        </div>
        {error ? <NoticeBar notice={{ ok: false, text: errorText(error, 'Could not load the members.') }} /> : null}
        <div className={`overflow-x-auto ${isFetching ? 'opacity-60' : ''}`}>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="py-2 pr-3 font-semibold">Customer</th>
                <th className="py-2 pr-3 font-semibold">Member ID</th>
                <th className="py-2 pr-3 font-semibold">Member since</th>
                <th className="py-2 pr-3 font-semibold text-right">Points</th>
                <th className="py-2 font-semibold" />
              </tr>
            </thead>
            <tbody>
              {(data?.data || []).map((m) => (
                <tr key={m.id} className="border-b border-slate-50">
                  <td className="py-2.5 pr-3">
                    <div className="font-bold text-dark">{m.name}</div>
                    <div className="text-slate-500">{m.phone}</div>
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-slate-600">{m.memberCode}</td>
                  <td className="py-2.5 pr-3 text-slate-600">{m.isMember ? when(m.memberSince) : <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">Not a member</span>}</td>
                  <td className="py-2.5 pr-3 text-right">
                    <div className="font-black text-base text-dark">{m.points.toLocaleString()}</div>
                    <div className="text-slate-500">{taka(m.worth)}</div>
                  </td>
                  <td className="py-2.5 text-right">
                    <button type="button" onClick={() => setOpen(m)} className="h-8 px-3 rounded-lg border border-slate-200 font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">
                      Points
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!isLoading && !error && !data?.data?.length && (
            <p className="py-8 text-center text-sm text-slate-500">{search ? 'Nobody found.' : 'এখনো কেউ মেম্বার নেই। ফার্মেসি প্যানেলের Customers পেজ থেকে মেম্বার করুন।'}</p>
          )}
        </div>
        <Pagination currentPage={page} totalPages={data?.pagination.totalPages || 1} totalItems={data?.pagination.total} itemsPerPage={limit} onPageChange={setPage} noun="customers" />
      </div>
      {open && <PointsModal member={open} onClose={() => setOpen(null)} />}
    </div>
  );
};

const PointsModal: React.FC<{ member: Member; onClose: () => void }> = ({ member, onClose }) => {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useGetMemberTransactionsQuery({ id: member.id, page });
  const [adjust, { isLoading: saving }] = useAdjustMemberPointsMutation();
  const [mode, setMode] = useState<1 | -1>(1);
  const [points, setPoints] = useState('');
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState<Notice>(null);
  const rows = data?.data.transactions || [];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    try {
      const res = await adjust({ id: member.id, points: mode * Number(points), note: note.trim() }).unwrap();
      setNotice({ ok: true, text: res.message });
      setPoints('');
      setNote('');
    } catch (err) {
      setNotice({ ok: false, text: errorText(err, 'Could not change the points.') });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`Points of ${member.name}`} onClick={(e) => e.stopPropagation()} className="bg-white rounded-3xl w-full max-w-lg max-h-[88vh] flex flex-col shadow-xl">
        <div className="p-5 flex items-start justify-between border-b border-slate-100">
          <div>
            <h2 className="font-black text-dark flex items-center gap-2"><Star className="h-4 w-4 text-amber-500" /> {member.name}</h2>
            <p className="text-xs text-slate-500">{member.phone} · {member.memberCode}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"><X className="h-4 w-4" /></button>
        </div>
        <div className="p-5 overflow-y-auto space-y-4">
          <NoticeBar notice={notice} />
          <form onSubmit={submit} className="rounded-2xl bg-slate-50 p-4 space-y-3">
            <div className="text-xs font-bold text-dark">Add or take points · পয়েন্ট যোগ বা কমানো</div>
            <div className="flex gap-2">
              <select aria-label="Add or take" value={mode} onChange={(e) => setMode(Number(e.target.value) as 1 | -1)} className={inputClass}>
                <option value={1}>Add +</option>
                <option value={-1}>Take −</option>
              </select>
              <input aria-label="Points" value={points} onChange={(e) => setPoints(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="Points" className={`${inputClass} w-28`} />
              <input aria-label="Reason" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Reason (the member sees it)" className={`${inputClass} flex-1 min-w-0`} />
            </div>
            <button type="submit" disabled={!Number(points) || note.trim().length < 3 || saving} className="h-9 px-4 rounded-xl bg-primary text-white text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
              {saving ? 'Saving…' : 'Save'}
            </button>
          </form>
          <ul className="divide-y divide-slate-100">
            {rows.map((t) => (
              <li key={t.id} className="py-2.5 flex items-center gap-3 text-xs">
                {t.points > 0 ? <ArrowUpRight className="h-4 w-4 text-emerald-600 shrink-0" /> : <ArrowDownRight className="h-4 w-4 text-rose-600 shrink-0" />}
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-dark">{TYPE_LABEL[t.type]}{t.refNo ? ` · #${t.refNo}` : ''}</div>
                  <div className="text-slate-500 break-words">{[when(t.createdAt), t.note, t.byName].filter(Boolean).join(' · ')}</div>
                </div>
                <div className="text-right">
                  <div className={`font-black ${t.points > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{t.points > 0 ? '+' : ''}{t.points}</div>
                  <div className="text-slate-500">{t.balanceAfter ?? ''}</div>
                </div>
              </li>
            ))}
          </ul>
          {!isLoading && !rows.length && <p className="text-center text-sm text-slate-500 py-4">No points yet.</p>}
          <Pagination currentPage={page} totalPages={data?.pagination.totalPages || 1} totalItems={data?.pagination.total} itemsPerPage={30} onPageChange={setPage} noun="entries" />
        </div>
      </div>
    </div>
  );
};
