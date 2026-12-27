export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  OWNER_COO = 'OWNER_COO',
  REGIONAL_MANAGER = 'REGIONAL_MANAGER',
  STORE_MANAGER = 'STORE_MANAGER',
  FLOOR_ASSOCIATE = 'FLOOR_ASSOCIATE',
  FLOOR_SUPERVISOR = 'FLOOR_SUPERVISOR',
  EMPLOYEE = 'EMPLOYEE',
}

// Normalized 4-tier hierarchy rank (higher number = higher privilege)
export const ROLE_HIERARCHY_LEVEL: Record<string, number> = {
  [UserRole.SUPER_ADMIN]: 40,
  [UserRole.OWNER_COO]: 38,
  [UserRole.REGIONAL_MANAGER]: 35,
  [UserRole.STORE_MANAGER]: 30,
  [UserRole.FLOOR_ASSOCIATE]: 20,
  [UserRole.FLOOR_SUPERVISOR]: 20, // alias for Floor Associate
  [UserRole.EMPLOYEE]: 10,
};

export function isSuperAdmin(role: string): boolean {
  return role === UserRole.SUPER_ADMIN;
}

export function isStoreManager(role: string): boolean {
  return role === UserRole.STORE_MANAGER;
}

export function isFloorAssociate(role: string): boolean {
  return role === UserRole.FLOOR_ASSOCIATE || role === UserRole.FLOOR_SUPERVISOR;
}

export function isEmployee(role: string): boolean {
  return role === UserRole.EMPLOYEE;
}
