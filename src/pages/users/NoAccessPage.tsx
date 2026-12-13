import React from 'react';
import { ShieldOff } from 'lucide-react';
import { useAppSelector } from '../../store/hooks';

/** a login with no pages yet */
export const NoAccessPage: React.FC = () => {
  const user = useAppSelector((s) => s.auth.user);
  return (
    <div className="h-full flex items-center justify-center p-6">
      <div className="max-w-md text-center bg-white rounded-3xl border border-slate-100 p-8">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
          <ShieldOff className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-lg font-black text-dark">No pages yet</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Hi {user?.name?.split(' ')[0] || 'there'}, your login works, but no page has been given to you. Ask the super admin to give you access.
        </p>
        <p className="mt-1 text-xs text-slate-400">আপনাকে এখনো কোনো পেজের অনুমতি দেওয়া হয়নি।</p>
      </div>
    </div>
  );
};

export default NoAccessPage;
