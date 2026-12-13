import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Pencil,
  Phone,
  Plus,
  Power,
  Search,
  ShieldCheck,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import { useAppSelector } from '../../store/hooks';
import {
  useCreateHospitalUserMutation,
  useDeleteHospitalUserMutation,
  useGetHospitalUsersQuery,
  useUpdateHospitalUserMutation,
  type HospitalUserInput,
} from '../../store/api/authApi';
import type { UserProfile } from '../../store/slices/authSlice';
import { DeleteConfirmModal } from '../../components/common/DeleteConfirmModal';
import {
  HOSPITAL_PAGES,
  PERMISSION_PRESETS,
  ROLE_LABEL,
  isFullAccess,
  isSuperAdmin,
  userPermissions,
  type HospitalPermission,
} from '../../lib/permissions';

const GROUPS = ['Front desk', 'Lab & tests', 'Money', 'Management'] as const;

const roleBadge = (role: string) =>
  role === 'super_admin'
    ? 'bg-amber-100 text-amber-800 border-amber-200'
    : role === 'admin'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
      : 'bg-slate-100 text-slate-700 border-slate-200';

/**
 * Users & Permissions: make logins (phone/email + password) and choose exactly which pages
 * each person sees. Super admin: everything incl. pharmacies. Admin: every page.
 */
export const UsersPermissionsPage: React.FC = () => {
  const me = useAppSelector((s) => s.auth.user);
  const { data, isLoading, isError, error } = useGetHospitalUsersQuery();
  const [update] = useUpdateHospitalUserMutation();
  const [remove, removeState] = useDeleteHospitalUserMutation();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<UserProfile | 'new' | null>(null);
  const [deleting, setDeleting] = useState<UserProfile | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.data || []).filter(
      (u) => !q || u.name.toLowerCase().includes(q) || (u.phone || '').includes(q) || (u.email || '').toLowerCase().includes(q)
    );
  }, [data, search]);

  const canTouch = (u: UserProfile) => u.id !== me?.id && (u.role !== 'super_admin' || isSuperAdmin(me));

  const toggleActive = async (u: UserProfile) => {
    setMsg(null);
    try {
      const res = await update({ id: u.id, body: { isActive: !u.isActive } }).unwrap();
      setMsg({ ok: true, text: u.isActive ? `${u.name} can't log in now.` : res.message });
    } catch (e: any) {
      setMsg({ ok: false, text: e?.data?.message || 'Could not save.' });
    }
  };
  const doDelete = async () => {
    if (!deleting) return;
    try {
      const res = await remove(deleting.id).unwrap();
      setMsg({ ok: true, text: res.message });
    } catch (e: any) {
      setMsg({ ok: false, text: e?.data?.message || 'Could not delete.' });
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-4 pb-12">
      <div className="bg-white rounded-3xl p-6 border border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-primary uppercase tracking-wider mb-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Logins & page access</span>
          </div>
          <h1 className="text-2xl font-black text-dark tracking-tight">Users & Permissions</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Make a login with a phone number and password, then tick the pages that person can see and work on. They see only those pages.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setMsg(null);
            setEditing('new');
          }}
          className="h-10 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm shadow-primary/25"
        >
          <Plus className="h-4 w-4" /> New login
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5 flex gap-2.5">
          <Crown className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <b className="text-amber-900">Super admin</b>
            <p className="text-amber-800/80 mt-0.5">Every page. The only one who can add, edit or switch off pharmacies and make other super admins.</p>
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3.5 flex gap-2.5">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <b className="text-emerald-900">Admin</b>
            <p className="text-emerald-800/80 mt-0.5">Every page, but can't add or edit pharmacies.</p>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 flex gap-2.5">
          <UserCog className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
          <div>
            <b className="text-dark">Custom pages</b>
            <p className="text-slate-500 mt-0.5">Only the pages you tick — in the menu and in what they can do.</p>
          </div>
        </div>
      </div>

      {msg && (
        <div className={`p-3 rounded-2xl text-xs font-semibold ${msg.ok ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}>
          {msg.text}
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone or email"
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
            />
          </div>
          <span className="text-[11px] text-slate-400">{list.length} login(s)</span>
        </div>

        {isLoading ? (
          <div className="h-40 flex items-center justify-center text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : isError ? (
          <div className="p-6 text-sm text-rose-600 font-semibold">{(error as any)?.data?.message || 'Could not load users.'}</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {list.map((u) => {
              const pages = userPermissions(u);
              const full = isFullAccess(u);
              return (
                <div key={u.id} className={`p-4 flex flex-col lg:flex-row lg:items-center gap-3 ${u.isActive === false ? 'opacity-60' : ''}`}>
                  <div className="flex items-center gap-3 lg:w-72 shrink-0">
                    <div className="h-10 w-10 rounded-full bg-primary/10 text-primary font-black flex items-center justify-center text-xs">
                      {u.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-dark truncate flex items-center gap-1.5">
                        {u.name}
                        {u.id === me?.id && <span className="text-[10px] font-bold text-primary">(you)</span>}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate flex items-center gap-1">
                        {u.phone && (
                          <>
                            <Phone className="h-3 w-3" /> {u.phone}
                          </>
                        )}
                        {u.phone && u.email && ' · '}
                        {u.email}
                      </div>
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-full border text-[10.5px] font-bold ${roleBadge(u.role)}`}>
                        {u.role === 'super_admin' && <Crown className="inline h-3 w-3 mr-0.5 -mt-0.5" />}
                        {ROLE_LABEL[u.role] || u.role}
                      </span>
                      {u.isActive === false && <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10.5px] font-bold">Switched off</span>}
                      {full ? (
                        <span className="text-[11px] text-slate-500">All pages{u.role === 'super_admin' ? ' + pharmacy control' : ''}</span>
                      ) : pages.length === 0 ? (
                        <span className="text-[11px] text-amber-700 font-semibold">No pages yet</span>
                      ) : (
                        pages.map((k) => (
                          <span key={k} className="px-1.5 py-0.5 rounded-md bg-slate-50 border border-slate-100 text-[10.5px] text-slate-600">
                            {HOSPITAL_PAGES.find((p) => p.key === k)?.label || k}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    {canTouch(u) ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setMsg(null);
                            setEditing(u);
                          }}
                          className="h-8 px-3 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleActive(u)}
                          title={u.isActive === false ? 'Let them log in again' : 'Stop this login'}
                          aria-label={u.isActive === false ? `Switch on ${u.name}` : `Switch off ${u.name}`}
                          className={`h-8 w-8 rounded-xl border flex items-center justify-center cursor-pointer ${
                            u.isActive === false ? 'border-emerald-200 text-emerald-600 hover:bg-emerald-50' : 'border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50'
                          }`}
                        >
                          <Power className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(u)}
                          title="Delete login"
                          aria-label={`Delete ${u.name}`}
                          className="h-8 w-8 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-400">
                        <Lock className="h-3 w-3" /> {u.id === me?.id ? 'Your own login' : 'Super admin only'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editing && (
        <UserModal
          user={editing === 'new' ? null : editing}
          me={me}
          onClose={() => setEditing(null)}
          onSaved={(text) => {
            setMsg({ ok: true, text });
            setEditing(null);
          }}
        />
      )}

      <DeleteConfirmModal
        isOpen={Boolean(deleting)}
        title="Delete this login?"
        itemName={deleting?.name}
        message={`${deleting?.name} will not be able to log in any more. Their old work (bills, entries) stays. To stop them for a while, switch the login off instead.`}
        confirmText="Yes, delete login"
        isLoading={removeState.isLoading}
        onConfirm={doDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
};

/** make or edit one login */
const UserModal: React.FC<{ user: UserProfile | null; me: UserProfile | null; onClose: () => void; onSaved: (text: string) => void }> = ({
  user,
  me,
  onClose,
  onSaved,
}) => {
  const isNew = !user;
  const meSuper = isSuperAdmin(me);
  const meFull = isFullAccess(me);
  const myPages = userPermissions(me);
  const legacyRole = user && !['super_admin', 'admin', 'custom'].includes(user.role);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [role, setRole] = useState<string>(user ? (legacyRole ? 'custom' : user.role) : 'custom');
  const [pages, setPages] = useState<HospitalPermission[]>(() => (user ? userPermissions(user) : ['dashboard']));
  const [error, setError] = useState('');
  const [create, createState] = useCreateHospitalUserMutation();
  const [update, updateState] = useUpdateHospitalUserMutation();
  const saving = createState.isLoading || updateState.isLoading;

  const roles = [
    ...(meSuper ? [{ k: 'super_admin', label: 'Super admin', hint: 'Everything + pharmacies' }] : []),
    ...(meFull ? [{ k: 'admin', label: 'Admin', hint: 'Every page' }] : []),
    { k: 'custom', label: 'Custom pages', hint: 'Only ticked pages' },
  ];
  const canGive = (k: HospitalPermission) => meFull || myPages.includes(k);
  const toggle = (k: HospitalPermission) => setPages((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));

  const save = async () => {
    setError('');
    if (name.trim().length < 2) return setError("Write the person's name.");
    if (!phone.trim() && !email.trim()) return setError('Give a phone number (or an email) to log in with.');
    if (isNew && password.length < 6) return setError('Password must be at least 6 characters.');
    if (!isNew && password && password.length < 6) return setError('New password must be at least 6 characters.');
    const body: HospitalUserInput = { name: name.trim(), phone: phone.trim(), email: email.trim() };
    if (password) body.password = password;
    const before = user ? userPermissions(user) : [];
    const samePages = before.length === pages.length && before.every((k) => pages.includes(k));
    const accessChanged = isNew || legacyRole || role !== user?.role || (role === 'custom' && !samePages);
    if (accessChanged && user?.id !== me?.id) {
      body.role = role;
      if (role === 'custom') body.permissions = pages;
    }
    try {
      const res = isNew ? await create(body).unwrap() : await update({ id: user!.id, body }).unwrap();
      onSaved(res.message);
    } catch (e: any) {
      setError(e?.data?.message || 'Could not save.');
    }
  };

  const input = 'w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white';
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50" onClick={() => !saving && onClose()} />
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-3xl shadow-2xl">
        <div className="sticky top-0 z-10 bg-white px-6 pt-5 pb-3 border-b border-slate-100 flex items-start justify-between">
          <div>
            <h3 className="text-base font-black text-dark">{isNew ? 'New login' : `Edit ${user!.name}`}</h3>
            <p className="text-xs text-slate-500">Login details and the pages they can use.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="h-8 w-8 rounded-full text-slate-400 hover:bg-slate-100 flex items-center justify-center cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-4 space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="font-bold text-slate-700">Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rafiqul Islam" className={`${input} mt-1.5`} autoFocus />
            </div>
            <div>
              <label className="font-bold text-slate-700">Phone number (to log in)</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="017XXXXXXXX" inputMode="tel" className={`${input} mt-1.5`} />
            </div>
            <div>
              <label className="font-bold text-slate-700">
                Email <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@netro.com" type="email" className={`${input} mt-1.5`} />
            </div>
            <div className="sm:col-span-2">
              <label className="font-bold text-slate-700">{isNew ? 'Password' : 'New password'}</label>
              <div className="relative mt-1.5">
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type={showPw ? 'text' : 'password'}
                  placeholder={isNew ? 'At least 6 characters' : 'Leave empty to keep the old password'}
                  autoComplete="new-password"
                  className={`${input} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">They log in with the phone number (or email) and this password. Tell them the password yourself.</p>
            </div>
          </div>

          {user?.id === me?.id ? (
            <div className="p-3 rounded-2xl bg-slate-50 text-slate-600 flex items-center gap-2">
              <Lock className="h-4 w-4" /> You can't change your own access. Another super admin can.
            </div>
          ) : (
            <>
              <div>
                <label className="font-bold text-slate-700">Access</label>
                <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {roles.map((r) => (
                    <button
                      key={r.k}
                      type="button"
                      onClick={() => setRole(r.k)}
                      aria-pressed={role === r.k}
                      className={`p-3 rounded-2xl border text-left cursor-pointer transition ${role === r.k ? 'border-primary bg-primary/5' : 'border-slate-200 hover:border-slate-300'}`}
                    >
                      <div className={`font-black flex items-center gap-1 ${role === r.k ? 'text-primary' : 'text-dark'}`}>
                        {r.k === 'super_admin' && <Crown className="h-3.5 w-3.5 text-amber-500" />}
                        {r.label}
                      </div>
                      <div className="text-[11px] text-slate-500">{r.hint}</div>
                    </button>
                  ))}
                </div>
                {legacyRole && (
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Was “{ROLE_LABEL[user!.role] || user!.role}”. Saving makes it “Custom pages” with the ticks below.
                  </p>
                )}
              </div>

              {role === 'custom' && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="font-bold text-slate-700">
                      Pages they can see and use <span className="font-normal text-slate-400">({pages.length} ticked)</span>
                    </label>
                    <div className="flex flex-wrap gap-1">
                      {PERMISSION_PRESETS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPages(p.keys.filter(canGive))}
                          className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10.5px] font-bold text-slate-700 cursor-pointer"
                        >
                          {p.label}
                        </button>
                      ))}
                      <button type="button" onClick={() => setPages([])} className="px-2 py-1 rounded-lg text-[10.5px] font-bold text-slate-500 hover:bg-slate-50 cursor-pointer">
                        Clear
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 space-y-3">
                    {GROUPS.map((g) => (
                      <div key={g}>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">{g}</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {HOSPITAL_PAGES.filter((p) => p.group === g).map((p) => {
                            const on = pages.includes(p.key);
                            const allowed = canGive(p.key);
                            return (
                              <label
                                key={p.key}
                                className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition ${
                                  on ? 'border-primary/50 bg-primary/5' : 'border-slate-200'
                                } ${allowed ? 'cursor-pointer hover:border-slate-300' : 'opacity-50 cursor-not-allowed'}`}
                                title={allowed ? undefined : "You don't have this page, so you can't give it"}
                              >
                                <input type="checkbox" checked={on} disabled={!allowed} onChange={() => toggle(p.key)} className="mt-0.5 h-4 w-4 accent-primary" />
                                <span>
                                  <span className="block font-bold text-dark">{p.label}</span>
                                  <span className="block text-[10.5px] text-slate-500">{p.desc}</span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {role !== 'custom' && (
                <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-800 flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4" />
                  {role === 'super_admin' ? 'All pages, and full control of pharmacies.' : 'All pages (not adding or editing pharmacies).'}
                </div>
              )}
            </>
          )}

          {error && <div className="p-2.5 rounded-2xl bg-rose-50 text-rose-700 font-semibold">{error}</div>}
        </div>

        <div className="sticky bottom-0 bg-white px-6 py-4 border-t border-slate-100 flex gap-2">
          <button type="button" onClick={onClose} className="flex-1 h-11 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer">
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="flex-[2] h-11 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            {isNew ? 'Create login' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UsersPermissionsPage;
