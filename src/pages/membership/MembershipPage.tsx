import React, { useState } from 'react';
import { BadgePercent, Lock, Pill, Settings2, Users } from 'lucide-react';
import { useAppSelector } from '../../store/hooks';
import { isFullAccess } from '../../lib/permissions';
import { RulesTab } from './components/RulesTab';
import { MembersTab } from './components/MembersTab';
import { MedicineDiscountTab } from './components/MedicineDiscountTab';

const TABS = [
  { key: 'rules', label: 'Rules', icon: Settings2 },
  { key: 'members', label: 'Members & Points', icon: Users },
  { key: 'medicines', label: 'Medicine Discounts', icon: Pill },
] as const;

/** Membership of the pharmacy app: discount and points rules, members and their points (hospital admin only) */
export const MembershipPage: React.FC = () => {
  const user = useAppSelector((state) => state.auth.user);
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('rules');

  return (
    <div className="space-y-6 font-sans">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-dark flex items-center gap-2.5">
          <BadgePercent className="h-6 w-6 text-emerald-600" />
          <span>Membership & Points</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          ফার্মেসি যাকে মেম্বার করবে, শুধু সে এই ছাড় ও পয়েন্ট পাবে। নিয়ম এখান থেকে বদলানো যায়।
        </p>
      </div>

      {!isFullAccess(user) ? (
        <div className="p-6 rounded-2xl bg-white border border-slate-100 text-sm text-slate-600 flex items-center gap-3">
          <Lock className="h-5 w-5 text-slate-400" /> Only the hospital admin can see and change this page.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2" role="tablist">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`h-10 px-4 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors ${
                  tab === key ? 'bg-primary text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
          {tab === 'rules' ? <RulesTab /> : tab === 'members' ? <MembersTab /> : <MedicineDiscountTab />}
        </>
      )}
    </div>
  );
};

export default MembershipPage;
