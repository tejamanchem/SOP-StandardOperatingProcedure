export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  OWNER_COO = 'OWNER_COO',
  REGIONAL_MANAGER = 'REGIONAL_MANAGER',
  STORE_MANAGER = 'STORE_MANAGER',
  FLOOR_ASSOCIATE = 'FLOOR_ASSOCIATE',
  FLOOR_SUPERVISOR = 'FLOOR_SUPERVISOR',
  EMPLOYEE = 'EMPLOYEE',
}

export const ROLE_LABELS: Record<string, string> = {
  [UserRole.SUPER_ADMIN]: 'Super Admin',
  [UserRole.OWNER_COO]: 'COO / Owner',
  [UserRole.REGIONAL_MANAGER]: 'Regional Manager',
  [UserRole.STORE_MANAGER]: 'Store Manager',
  [UserRole.FLOOR_ASSOCIATE]: 'Floor Associate',
  [UserRole.FLOOR_SUPERVISOR]: 'Floor Associate',
  [UserRole.EMPLOYEE]: 'Retail Employee',
};

export const ROLE_HIERARCHY_LEVEL: Record<string, number> = {
  [UserRole.SUPER_ADMIN]: 40,
  [UserRole.OWNER_COO]: 38,
  [UserRole.REGIONAL_MANAGER]: 35,
  [UserRole.STORE_MANAGER]: 30,
  [UserRole.FLOOR_ASSOCIATE]: 20,
  [UserRole.FLOOR_SUPERVISOR]: 20,
  [UserRole.EMPLOYEE]: 10,
};

export function isSuperAdmin(role?: string): boolean {
  return role === UserRole.SUPER_ADMIN;
}

export function isStoreManager(role?: string): boolean {
  return role === UserRole.STORE_MANAGER;
}

export function isFloorAssociate(role?: string): boolean {
  return role === UserRole.FLOOR_ASSOCIATE || role === UserRole.FLOOR_SUPERVISOR;
}

export function isEmployee(role?: string): boolean {
  return role === UserRole.EMPLOYEE;
}
