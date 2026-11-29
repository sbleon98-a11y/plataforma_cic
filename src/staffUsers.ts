import { supabase } from './supabaseClient';

export type StaffRole = 'Maestra' | 'Director' | 'Docente' | 'Recepción';

export type StaffPermissions = {
  canManageStudents: boolean;
  canViewModules: boolean;
  canEditModules: boolean;
  canManageQuestions: boolean;
  canViewGrades: boolean;
  canManageStaff: boolean;
};

export type StaffUser = {
  id: string;
  role: StaffRole;
  name: string;
  username: string;
  password: string;
  permissions: StaffPermissions;
};

export const DEFAULT_STAFF_USERS: StaffUser[] = [
  {
    id: 'admin-maestra',
    role: 'Maestra',
    name: 'Prof. Ing. Berenice De León Sánchez',
    username: 'maestra',
    password: '2026',
    permissions: {
      canManageStudents: true,
      canViewModules: true,
      canEditModules: true,
      canManageQuestions: true,
      canViewGrades: true,
      canManageStaff: true,
    },
  },
  {
    id: 'admin-director',
    role: 'Director',
    name: 'Dirección Académica CIC',
    username: 'director',
    password: '1234',
    permissions: {
      canManageStudents: true,
      canViewModules: true,
      canEditModules: true,
      canManageQuestions: true,
      canViewGrades: true,
      canManageStaff: true,
    },
  },
];

export const ROLE_PRESETS: Record<StaffRole, StaffPermissions> = {
  Maestra: {
    canManageStudents: true,
    canViewModules: true,
    canEditModules: true,
    canManageQuestions: true,
    canViewGrades: true,
    canManageStaff: true,
  },
  Director: {
    canManageStudents: true,
    canViewModules: true,
    canEditModules: true,
    canManageQuestions: true,
    canViewGrades: true,
    canManageStaff: true,
  },
  Docente: {
    canManageStudents: false,
    canViewModules: true,
    canEditModules: false,
    canManageQuestions: true,
    canViewGrades: true,
    canManageStaff: false,
  },
  Recepción: {
    canManageStudents: false,
    canViewModules: true,
    canEditModules: false,
    canManageQuestions: false,
    canViewGrades: true,
    canManageStaff: false,
  },
};

const STAFF_STORAGE_KEY = 'cic_staff_users';

export function readLocalStaff(): StaffUser[] {
  try {
    const raw = localStorage.getItem(STAFF_STORAGE_KEY);
    if (!raw) return DEFAULT_STAFF_USERS;
    const parsed = JSON.parse(raw) as StaffUser[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_STAFF_USERS;
  } catch {
    return DEFAULT_STAFF_USERS;
  }
}

export function saveLocalStaff(users: StaffUser[]): void {
  localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(users));
}

function toDbStaff(u: StaffUser) {
  return {
    id: u.id,
    role: u.role,
    name: u.name,
    username: u.username.trim().toLowerCase(),
    password: u.password.trim(),
    permissions: u.permissions,
  };
}

function fromDbStaff(r: Record<string, unknown>): StaffUser {
  const role = (r.role as StaffRole) || 'Docente';
  return {
    id: String(r.id),
    role,
    name: String(r.name ?? ''),
    username: String(r.username ?? ''),
    password: String(r.password ?? ''),
    permissions: {
      ...ROLE_PRESETS[role],
      ...((r.permissions as Partial<StaffPermissions>) || {}),
    },
  };
}

export async function syncStaffFromCloud(): Promise<StaffUser[]> {
  const local = readLocalStaff();
  if (!supabase) return local;

  const { data, error } = await supabase.from('cic_staff').select('*');
  if (error || !data) return local;

  if (data.length === 0) {
    await supabase.from('cic_staff').upsert(local.map(toDbStaff));
    return local;
  }

  const cloudUsers = data.map(fromDbStaff);
  saveLocalStaff(cloudUsers);
  return cloudUsers;
}

export async function upsertStaffUser(user: StaffUser): Promise<void> {
  if (!supabase) return;
  await supabase.from('cic_staff').upsert(toDbStaff(user));
}

export async function deleteStaffUserFromCloud(id: string): Promise<void> {
  if (!supabase) return;
  await supabase.from('cic_staff').delete().eq('id', id);
}

export async function authenticateStaff(
  username: string,
  password: string,
  currentList: StaffUser[]
): Promise<StaffUser | null> {
  const cleanUser = username.trim().toLowerCase();
  const cleanPass = password.trim();

  const localMatch = currentList.find(
    (u) => u.username.toLowerCase() === cleanUser && u.password === cleanPass
  );
  if (localMatch) return localMatch;

  if (supabase) {
    const { data } = await supabase
      .from('cic_staff')
      .select('*')
      .eq('username', cleanUser)
      .eq('password', cleanPass)
      .maybeSingle();
    if (data) return fromDbStaff(data);
  }

  return null;
}