import type { UserProfile } from '../store/slices/authSlice';

/**
 * Hospital pages a user can be given. One key per sidebar page.
 * Keep in sync with netro-backend/src/middleware/hospitalAccess.js
 */
export type HospitalPermission =
  | 'dashboard'
  | 'patients'
  | 'serials'
  | 'admission_pos'
  | 'admission_invoices'
  | 'test_pos'
  | 'lab_workstation'
  | 'test_invoices'
  | 'pharmacies'
  | 'shareholders'
  | 'departments'
  | 'doctors'
  | 'expenses'
  | 'staff'
  | 'equipment'
  | 'settings'
  | 'users';

export interface HospitalPage {
  key: HospitalPermission;
  label: string;
  desc: string;
  /** first path = where the sidebar link goes; the rest also belong to this page */
  paths: string[];
  group: 'Front desk' | 'Lab & tests' | 'Money' | 'Management';
}

export const HOSPITAL_PAGES: HospitalPage[] = [
  { key: 'dashboard', label: 'Dashboard', desc: 'Totals, income and charts', paths: ['/dashboard'], group: 'Money' },
  { key: 'patients', label: 'Patient Profiles', desc: 'Find and edit patients', paths: ['/patients'], group: 'Front desk' },
  { key: 'serials', label: 'Doctor Serials', desc: 'Book doctor serials and print tokens', paths: ['/serials'], group: 'Front desk' },
  { key: 'admission_pos', label: 'Admission POS', desc: 'Admit patients and take payment', paths: ['/admissions/new'], group: 'Front desk' },
  { key: 'admission_invoices', label: 'Admission Invoices', desc: 'All admission bills, discharge', paths: ['/admissions'], group: 'Front desk' },
  { key: 'test_pos', label: 'Lab & Test POS', desc: 'Bill diagnostic tests', paths: ['/tests/pos'], group: 'Lab & tests' },
  { key: 'lab_workstation', label: 'Lab Workstation', desc: 'Enter test results', paths: ['/tests/lab-workstation'], group: 'Lab & tests' },
  { key: 'test_invoices', label: 'Diagnostic Invoices', desc: 'All test bills', paths: ['/tests/invoices'], group: 'Lab & tests' },
  { key: 'expenses', label: 'Expenses', desc: 'Add and see hospital expenses', paths: ['/expenses'], group: 'Money' },
  { key: 'shareholders', label: 'Shareholder Panel', desc: 'Shareholders, plans and payouts', paths: ['/shareholders'], group: 'Money' },
  { key: 'pharmacies', label: 'Pharmacies', desc: 'See pharmacies and manage their staff (add/edit pharmacy: super admin only)', paths: ['/pharmacies', '/membership'], group: 'Management' },
  { key: 'departments', label: 'Departments', desc: 'Hospital departments', paths: ['/departments'], group: 'Management' },
  { key: 'doctors', label: 'Doctors', desc: 'Doctor list and schedules', paths: ['/doctors'], group: 'Management' },
  { key: 'staff', label: 'Staff & HR', desc: 'Staff, salary and attendance', paths: ['/staff'], group: 'Management' },
  { key: 'equipment', label: 'Equipment', desc: 'Machines and assets', paths: ['/equipment'], group: 'Management' },
  { key: 'settings', label: 'Settings & Rooms', desc: 'Rooms, beds, operations, test rates', paths: ['/settings'], group: 'Management' },
  { key: 'users', label: 'Users & Permissions', desc: 'Make logins and give pages (you can only give pages you have)', paths: ['/users'], group: 'Management' },
];

export const ALL_HOSPITAL_PERMISSIONS = HOSPITAL_PAGES.map((p) => p.key);

/** one-click sets for common jobs */
export const PERMISSION_PRESETS: { id: string; label: string; keys: HospitalPermission[] }[] = [
  { id: 'reception', label: 'Reception', keys: ['patients', 'serials', 'admission_pos', 'admission_invoices', 'test_pos', 'test_invoices', 'doctors'] },
  { id: 'lab', label: 'Lab', keys: ['test_pos', 'lab_workstation', 'test_invoices'] },
  { id: 'accounts', label: 'Accounts', keys: ['dashboard', 'admission_invoices', 'test_invoices', 'expenses', 'shareholders'] },
  { id: 'hr', label: 'HR', keys: ['departments', 'staff', 'equipment'] },
];

export const isSuperAdmin = (user?: Pick<UserProfile, 'role'> | null) => user?.role === 'super_admin';
export const isFullAccess = (user?: Pick<UserProfile, 'role'> | null) => user?.role === 'super_admin' || user?.role === 'admin';

/** pages this user can open (from the server; old saved logins fall back to their role) */
export const userPermissions = (user?: UserProfile | null): HospitalPermission[] => {
  if (!user) return [];
  if (isFullAccess(user)) return ALL_HOSPITAL_PERMISSIONS;
  if (Array.isArray(user.permissions)) return user.permissions.filter((k): k is HospitalPermission => ALL_HOSPITAL_PERMISSIONS.includes(k as HospitalPermission));
  return ['dashboard'];
};

export const can = (user: UserProfile | null | undefined, key: HospitalPermission) => userPermissions(user).includes(key);

/** which page a path belongs to (longest match first, so /admissions/new is Admission POS) */
export const pageForPath = (pathname: string): HospitalPage | null => {
  const p = pathname.replace(/\/+$/, '') || '/';
  let best: { page: HospitalPage; len: number } | null = null;
  for (const page of HOSPITAL_PAGES) {
    for (const base of page.paths) {
      const exact = p === base;
      const sub = p.startsWith(`${base}/`) && !(base === '/admissions' && p.startsWith('/admissions/new'));
      if ((exact || sub) && (!best || base.length > best.len)) best = { page, len: base.length };
    }
  }
  return best?.page || null;
};

export const ROLE_LABEL: Record<string, string> = {
  super_admin: 'Super admin',
  admin: 'Admin',
  custom: 'Custom pages',
  receptionist: 'Receptionist',
  lab_technician: 'Lab technician',
  accountant: 'Accountant',
  doctor: 'Doctor',
  hr_manager: 'HR manager',
  pharmacist: 'Pharmacist',
  staff: 'Staff',
  manager: 'Manager',
};
