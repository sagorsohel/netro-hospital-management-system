import React, { useEffect, useMemo, useState } from 'react';
import { Coins, History, Percent, Pill, Save } from 'lucide-react';
import {
  useGetMembershipSettingsLogQuery,
  useGetMembershipSettingsQuery,
  useUpdateMembershipSettingsMutation,
  type MembershipSettings,
  type MembershipSettingsPayload,
} from '../../../store/api/membershipApi';
import { NoticeBar, cardClass, errorText, inputClass, taka, when, type Notice } from './shared';

const FIELD_LABEL: Record<string, string> = {
  discountEnabled: 'Member discount',
  discountPercent: 'Discount %',
  minOrderAmount: 'Minimum order',
  pointsEnabled: 'Points',
  earnPerAmount: 'Taka for points',
  earnPoints: 'Points given',
  redeemPoints: 'Points to use',
  redeemAmount: 'Taka off',
  protectCost: 'Never below buying price',
  refillDays: 'Refill notice (days)',
};
const NUMBERS = ['discountPercent', 'minOrderAmount', 'earnPerAmount', 'earnPoints', 'redeemPoints', 'redeemAmount', 'refillDays'] as const;
type NumberKey = (typeof NUMBERS)[number];
type BoolKey = 'discountEnabled' | 'pointsEnabled' | 'protectCost';
type Form = Record<NumberKey, string> & Record<BoolKey, boolean>;

const toForm = (s: MembershipSettings): Form => ({
  discountEnabled: s.discountEnabled,
  pointsEnabled: s.pointsEnabled,
  protectCost: s.protectCost,
  ...(Object.fromEntries(NUMBERS.map((k) => [k, String(s[k])])) as Record<NumberKey, string>),
});
const show = (v: number | boolean) => (typeof v === 'boolean' ? (v ? 'On' : 'Off') : v);

export const RulesTab: React.FC = () => {
  const { data, isLoading, error } = useGetMembershipSettingsQuery();
  const { data: log } = useGetMembershipSettingsLogQuery();
  const [save, { isLoading: saving }] = useUpdateMembershipSettingsMutation();
  const [form, setForm] = useState<Form | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const saved = data?.data;

  useEffect(() => {
    if (saved) setForm(toForm(saved));
  }, [saved]);

  const changes = useMemo<MembershipSettingsPayload>(() => {
    if (!form || !saved) return {};
    const out: Record<string, number | boolean> = {};
    for (const k of NUMBERS) if (form[k].trim() !== '' && Number(form[k]) !== saved[k]) out[k] = Number(form[k]);
    for (const k of ['discountEnabled', 'pointsEnabled', 'protectCost'] as const) if (form[k] !== saved[k]) out[k] = form[k];
    return out as MembershipSettingsPayload;
  }, [form, saved]);
  const empty = form ? NUMBERS.filter((k) => form[k].trim() === '' || !Number.isFinite(Number(form[k]))) : [];
  const dirty = Object.keys(changes).length > 0;

  if (isLoading || (!form && !error)) return <div className={`${cardClass} p-8 text-sm text-slate-500`}>Loading the rules…</div>;
  if (error || !form) return <NoticeBar notice={{ ok: false, text: errorText(error, 'Could not load the rules. Is the backend updated and running?') }} />;

  const n = (k: NumberKey) => Number(form[k]) || 0;
  const setNumber = (k: NumberKey, v: string) => /^\d*\.?\d*$/.test(v) && setForm({ ...form, [k]: v });
  const number = (k: NumberKey, suffix: string, disabled = false) => (
    <span className="inline-flex items-center gap-1.5">
      <input
        value={form[k]}
        disabled={disabled}
        inputMode="decimal"
        aria-label={FIELD_LABEL[k]}
        onChange={(e) => setNumber(k, e.target.value)}
        className={`${inputClass} w-24 text-right ${empty.includes(k) ? 'border-rose-400' : ''}`}
      />
      <span className="text-xs font-semibold text-slate-500">{suffix}</span>
    </span>
  );
  const toggle = (k: BoolKey, label: string) => (
    <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-600">
      <input type="checkbox" checked={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.checked })} className="h-4 w-4 accent-[#008A3D]" />
      {label}
    </label>
  );

  // a ৳1,500 bill with the numbers typed now
  const bill = 1500;
  const gets = form.discountEnabled && bill >= n('minOrderAmount');
  const off = gets ? (bill * n('discountPercent')) / 100 : 0;
  const earned = form.pointsEnabled && n('earnPerAmount') > 0 ? Math.floor((bill - off) / n('earnPerAmount')) * n('earnPoints') : 0;

  const onSave = async () => {
    setNotice(null);
    try {
      const res = await save(changes).unwrap();
      setNotice({ ok: true, text: res.message });
    } catch (e) {
      setNotice({ ok: false, text: errorText(e, 'Could not save the rules.') });
    }
  };

  return (
    <div className="grid lg:grid-cols-3 gap-5 items-start">
      <div className="lg:col-span-2 space-y-5">
        <NoticeBar notice={notice} />

        <section className={`${cardClass} p-5 space-y-4`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-black text-dark flex items-center gap-2"><Percent className="h-4 w-4 text-primary" /> Member discount · ছাড়</h2>
            {toggle('discountEnabled', 'On')}
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-700">
            <span className="inline-flex items-center gap-2">ওষুধে ছাড় {number('discountPercent', '%', !form.discountEnabled)}</span>
            <span className="inline-flex items-center gap-2">কমপক্ষে অর্ডার {number('minOrderAmount', '৳', !form.discountEnabled)}</span>
          </div>
          <p className="text-xs text-slate-500">
            0 দিলে যেকোনো অর্ডারে ছাড় পাবে। কোনো ওষুধে কম বা ছাড় না দিতে চাইলে "Medicine Discounts" ট্যাবে সেট করুন। ডেলিভারি চার্জে ছাড় নেই।
          </p>
          <div className="pt-3 border-t border-slate-100">
            {toggle('protectCost', 'Never sell below the buying price')}
            <p className="text-xs text-slate-500 mt-1">চালু থাকলে মেম্বার ছাড়ের পরে কোনো ওষুধের দাম কেনা দামের নিচে নামবে না।</p>
          </div>
        </section>

        <section className={`${cardClass} p-5 space-y-4`}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-black text-dark flex items-center gap-2"><Coins className="h-4 w-4 text-amber-500" /> Points · পয়েন্ট</h2>
            {toggle('pointsEnabled', 'On')}
          </div>
          <div className="space-y-3 text-sm text-slate-700">
            <div className="flex flex-wrap items-center gap-2">প্রতি {number('earnPerAmount', '৳', !form.pointsEnabled)} কেনায় {number('earnPoints', 'পয়েন্ট পাবে', !form.pointsEnabled)}</div>
            <div className="flex flex-wrap items-center gap-2">{number('redeemPoints', 'পয়েন্টে', !form.pointsEnabled)} {number('redeemAmount', '৳ ছাড় পাবে', !form.pointsEnabled)}</div>
          </div>
          <p className="text-xs text-slate-500">
            পয়েন্ট ছাড়ের পরের ওষুধের দামের ওপর। ডেলিভারি হলে বা টাকা পুরো শোধ হলে পয়েন্ট জমা হয়। এই হার বদলালে জমানো পয়েন্টের দামও বদলে যায়।
          </p>
        </section>

        <section className={`${cardClass} p-5 space-y-3`}>
          <h2 className="text-sm font-black text-dark flex items-center gap-2"><Pill className="h-4 w-4 text-secondary" /> Medicine running out · ওষুধ শেষ</h2>
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700">ওষুধ শেষ হওয়ার {number('refillDays', 'দিন আগে নোটিফিকেশন যাবে')}</div>
        </section>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onSave}
            disabled={!dirty || empty.length > 0 || saving}
            className="h-11 px-6 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save rules'}
          </button>
          {dirty && (
            <button type="button" onClick={() => saved && setForm(toForm(saved))} className="h-11 px-4 rounded-xl text-xs font-bold text-slate-500 hover:text-dark cursor-pointer">
              Undo
            </button>
          )}
          <span className="text-xs text-slate-500">নতুন নিয়ম শুধু পরের বিলগুলোতে লাগবে।</span>
        </div>
      </div>

      <aside className="space-y-5">
        <div className="rounded-3xl p-5 bg-emerald-50 border border-emerald-100 text-sm text-emerald-950 space-y-2">
          <h3 className="font-black">উদাহরণ: {taka(bill)} টাকার ওষুধ</h3>
          <p>{gets ? `মেম্বার ছাড় ${taka(off)}, দিতে হবে ${taka(bill - off)}` : 'এই অর্ডারে মেম্বার ছাড় নেই'}</p>
          <p>পয়েন্ট পাবে: <b>{earned}</b></p>
          {form.pointsEnabled && <p>{n('redeemPoints')} পয়েন্ট জমলে {taka(n('redeemAmount'))} ছাড়</p>}
        </div>
        <div className={`${cardClass} p-5`}>
          <h3 className="text-sm font-black text-dark flex items-center gap-2 mb-3"><History className="h-4 w-4 text-slate-500" /> Who changed the rules</h3>
          {log?.data?.length ? (
            <ul className="space-y-3 max-h-96 overflow-y-auto">
              {log.data.map((row) => (
                <li key={row.id} className="text-xs text-slate-600">
                  <div className="font-bold text-dark">{row.byName || 'Admin'} <span className="font-medium text-slate-500">· {when(row.createdAt)}</span></div>
                  {row.changes.map((c) => (
                    <div key={c.field}>{FIELD_LABEL[c.field] || c.field}: {show(c.from)} → <b>{show(c.to)}</b></div>
                  ))}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500">No changes yet.</p>
          )}
        </div>
      </aside>
    </div>
  );
};
