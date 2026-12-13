import type { UserProfile } from '../store/slices/authSlice';
import { pageForPath, userPermissions, HOSPITAL_PAGES } from './permissions';

/**
 * Which pages a logged-in user may open.
 *  - shareholder: their own shares + hospital expenses & equipment (view-only)
 *  - everyone else: the pages they were given (super admin / admin: all)
 */
const SHAREHOLDER_PATHS = ['/my-shares', '/expenses', '/equipment'];

const normalize = (role?: string | null) => (role || '').toLowerCase();

export const isRestrictedRole = (role?: string | null) => normalize(role) === 'shareholder';

/** first page this user can open */
export const homePathFor = (user?: UserProfile | null): string => {
  if (!user) return '/';
  if (normalize(user.role) === 'shareholder') return SHAREHOLDER_PATHS[0];
  const mine = userPermissions(user);
  const first = HOSPITAL_PAGES.find((p) => mine.includes(p.key));
  return first ? first.paths[0] : '/no-access';
};

/** @deprecated kept for older imports: use homePathFor(user) */
export const homePathForRole = (role?: string | null): string => (normalize(role) === 'shareholder' ? SHAREHOLDER_PATHS[0] : '/dashboard');

export const isPathAllowed = (user: UserProfile | null | undefined, pathname: string): boolean => {
  if (!user) return false;
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/no-access') return true;
  if (normalize(user.role) === 'shareholder') return SHAREHOLDER_PATHS.includes(path); // exact page only
  if (path === '/my-shares') return false;
  const page = pageForPath(path);
  if (!page) return true; // pages that are not permission pages
  return userPermissions(user).includes(page.key);
};

/** @deprecated kept for older imports */
export const isPathAllowedForRole = (role: string | null | undefined, pathname: string): boolean =>
  normalize(role) !== 'shareholder' || SHAREHOLDER_PATHS.includes(pathname.replace(/\/+$/, '') || '/');
