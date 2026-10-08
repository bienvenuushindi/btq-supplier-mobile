import type {User} from '@/types';

export function userRole(user?: User | null) {
  return (typeof user?.role === 'string' ? user.role : user?.role?.name || '').toLowerCase();
}

export function isAdmin(user?: User | null) {
  return userRole(user) === 'admin';
}
