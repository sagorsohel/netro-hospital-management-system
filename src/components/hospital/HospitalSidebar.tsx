import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { logout } from '../../store/slices/authSlice';
import {
  LayoutGrid,
  Building2,
  Stethoscope,
  Receipt,
  Users,
  Cpu,
  Settings,
  LogOut,
  UserCheck,
  BedDouble,
  FlaskConical,
  ClipboardList,
  CalendarClock,
  PieChart,
  Barcode,
  Store,
  Ticket,
  FileText,
  KeyRound,
  BadgePercent,
} from 'lucide-react';
import { userPermissions, type HospitalPermission } from '../../lib/permissions';

export const HospitalSidebar: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAppSelector((state) => state.auth.user);
  const currentRole = (user?.role || 'admin').toLowerCase();

  const allNavItems: { id: string; path: string; label: string; icon: React.ElementType; perm?: HospitalPermission; shareholderOnly?: boolean; shareholderToo?: boolean; adminOnly?: boolean }[] = [
    // Shareholder portal only
    { id: 'my-shares', path: '/my-shares', label: 'My Shares', icon: Ticket, shareholderOnly: true },
    { id: 'dashboard', path: '/dashboard', label: 'Dashboard', icon: LayoutGrid, perm: 'dashboard' },
    { id: 'patients', path: '/patients', label: 'Patient Profiles', icon: UserCheck, perm: 'patients' },
    { id: 'serials', path: '/serials', label: 'Doctor Serials', icon: CalendarClock, perm: 'serials' },
    { id: 'admission-pos', path: '/admissions/new', label: 'Admission POS', icon: BedDouble, perm: 'admission_pos' },
    { id: 'admissions', path: '/admissions', label: 'Admission Invoices', icon: FileText, perm: 'admission_invoices' },
    { id: 'test-pos', path: '/tests/pos', label: 'Lab & Test POS', icon: FlaskConical, perm: 'test_pos' },
    { id: 'lab-workstation', path: '/tests/lab-workstation', label: 'Lab Workstation', icon: Barcode, perm: 'lab_workstation' },
    { id: 'test-invoices', path: '/tests/invoices', label: 'Diagnostic Invoices', icon: ClipboardList, perm: 'test_invoices' },
    { id: 'pharmacies', path: '/pharmacies', label: 'Pharmacies', icon: Store, perm: 'pharmacies' },
    { id: 'membership', path: '/membership', label: 'Membership & Points', icon: BadgePercent, perm: 'pharmacies', adminOnly: true },
    { id: 'shareholders', path: '/shareholders', label: 'Shareholder Panel', icon: PieChart, perm: 'shareholders' },
    { id: 'departments', path: '/departments', label: 'Departments', icon: Building2, perm: 'departments' },
    { id: 'doctors', path: '/doctors', label: 'Doctors', icon: Stethoscope, perm: 'doctors' },
    { id: 'expenses', path: '/expenses', label: 'Expenses', icon: Receipt, perm: 'expenses', shareholderToo: true },
    { id: 'staff', path: '/staff', label: 'Staff & HR', icon: Users, perm: 'staff' },
    { id: 'equipment', path: '/equipment', label: 'Equipment', icon: Cpu, perm: 'equipment', shareholderToo: true },
    { id: 'users', path: '/users', label: 'Users & Permissions', icon: KeyRound, perm: 'users' },
    { id: 'settings', path: '/settings', label: 'Settings & Rooms', icon: Settings, perm: 'settings' },
  ];

  // only the pages this user was given
  const mine = userPermissions(user);
  const isShareholder = currentRole === 'shareholder';
  const navItems = allNavItems.filter((item) => {
    if (isShareholder) return Boolean(item.shareholderOnly || item.shareholderToo);
    if (item.shareholderOnly) return false;
    if (item.adminOnly && !['admin', 'super_admin'].includes(currentRole)) return false;
    return !item.perm || mine.includes(item.perm);
  });

  const handleSignOut = () => {
    dispatch(logout());
    navigate('/');
  };

  const isItemActive = (path: string) => {
    if (path === '/dashboard') {
      return location.pathname === '/dashboard';
    }
    // "Admission POS" (/admissions/new) and "Admission Invoices" (/admissions) are separate items
    if (path === '/admissions') return location.pathname === '/admissions';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <aside className="w-56 h-full bg-white rounded-3xl p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100/90 flex flex-col justify-between shrink-0 select-none overflow-hidden">
      {/* Navigation Menu with Semantic Link Elements */}
      <nav
        className="space-y-1.5 overflow-y-auto no-scrollbar flex-1 pr-0.5"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item.path);

          return (
            <Link
              key={item.id}
              to={item.path}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-primary text-white shadow-sm shadow-primary/25'
                  : 'text-slate-600 hover:text-dark hover:bg-slate-50'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-slate-500'}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User Info & Sign Out Footer */}
      <div className="pt-4 border-t border-slate-100 space-y-3 shrink-0">
        {/* User Card */}
        <div className="flex items-center gap-2.5 px-2">
          <div className="h-9 w-9 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xs ring-1 ring-primary/30 shrink-0">
            {user?.name
              ? user.name
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')
              : 'RM'}
          </div>
          <div className="overflow-hidden text-left">
            <h5 className="text-xs font-bold text-dark truncate">
              {user?.name || 'Admin User'}
            </h5>
            <p className="text-[10px] text-slate-400 truncate">
              {user?.email || user?.phone || ''}
            </p>
          </div>
        </div>

        {/* Red Outlined Sign Out Button */}
        <button
          onClick={handleSignOut}
          type="button"
          className="w-full py-2 px-3 rounded-xl border border-accent/40 text-accent hover:bg-accent/10 transition-colors text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

export default HospitalSidebar;
