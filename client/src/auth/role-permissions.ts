import { UserRole } from './roles';
import { Permission } from './permissions';

export const rolePermissions: Record<string, Permission[]> = {
  [UserRole.SUPER_ADMIN]: [
    Permission.VIEW_ANALYTICS_GLOBAL,
    Permission.VIEW_ANALYTICS_SCOPED,
    Permission.VIEW_ALL_TASKS,
    Permission.VIEW_SCOPED_TASKS,
    Permission.VIEW_OWN_TASKS,
    Permission.CREATE_SOP,
    Permission.EDIT_SOP,
    Permission.DISPATCH_TO_STORE_MANAGER,
    Permission.DISPATCH_TO_FLOOR_ASSOCIATE,
    Permission.DISPATCH_TO_EMPLOYEE,
    Permission.REASSIGN_TASK,
    Permission.VIEW_SCOPED_SUBMISSIONS,
    Permission.VIEW_OWN_SUBMISSIONS,
    // Exclusive approval permissions
    Permission.APPROVE_SUBMISSION,
    Permission.REJECT_SUBMISSION,
    Permission.REQUEST_RESUBMISSION,
    Permission.MANAGE_USERS,
    Permission.MANAGE_ROLES,
    Permission.MANAGE_STORES,
    Permission.MANAGE_GLOBAL_SETTINGS,
    Permission.MANAGE_OWN_PROFILE,
    Permission.VIEW_NOTIFICATIONS,
  ],

  [UserRole.OWNER_COO]: [
    Permission.VIEW_ANALYTICS_GLOBAL,
    Permission.VIEW_ANALYTICS_SCOPED,
    Permission.VIEW_ALL_TASKS,
    Permission.VIEW_SCOPED_TASKS,
    Permission.VIEW_OWN_TASKS,
    Permission.CREATE_SOP,
    Permission.EDIT_SOP,
    Permission.DISPATCH_TO_STORE_MANAGER,
    Permission.DISPATCH_TO_FLOOR_ASSOCIATE,
    Permission.DISPATCH_TO_EMPLOYEE,
    Permission.REASSIGN_TASK,
    Permission.VIEW_SCOPED_SUBMISSIONS,
    Permission.VIEW_OWN_SUBMISSIONS,
    Permission.MANAGE_OWN_PROFILE,
    Permission.VIEW_NOTIFICATIONS,
  ],

  [UserRole.REGIONAL_MANAGER]: [
    Permission.VIEW_ANALYTICS_GLOBAL,
    Permission.VIEW_ANALYTICS_SCOPED,
    Permission.VIEW_SCOPED_TASKS,
    Permission.VIEW_OWN_TASKS,
    Permission.DISPATCH_TO_STORE_MANAGER,
    Permission.DISPATCH_TO_FLOOR_ASSOCIATE,
    Permission.DISPATCH_TO_EMPLOYEE,
    Permission.REASSIGN_TASK,
    Permission.VIEW_SCOPED_SUBMISSIONS,
    Permission.VIEW_OWN_SUBMISSIONS,
    Permission.MANAGE_OWN_PROFILE,
    Permission.VIEW_NOTIFICATIONS,
  ],

  [UserRole.STORE_MANAGER]: [
    Permission.VIEW_ANALYTICS_SCOPED,
    Permission.VIEW_SCOPED_TASKS,
    Permission.VIEW_OWN_TASKS,
    Permission.DISPATCH_TO_FLOOR_ASSOCIATE,
    Permission.DISPATCH_TO_EMPLOYEE,
    Permission.REASSIGN_TASK,
    Permission.START_OWN_TASK,
    Permission.UPDATE_OWN_TASK,
    Permission.SUBMIT_OWN_TASK,
    Permission.VIEW_SCOPED_SUBMISSIONS,
    Permission.VIEW_OWN_SUBMISSIONS,
    Permission.MANAGE_OWN_PROFILE,
    Permission.VIEW_NOTIFICATIONS,
  ],

  [UserRole.FLOOR_ASSOCIATE]: [
    Permission.VIEW_SCOPED_TASKS,
    Permission.VIEW_OWN_TASKS,
    Permission.DISPATCH_TO_EMPLOYEE,
    Permission.START_OWN_TASK,
    Permission.UPDATE_OWN_TASK,
    Permission.SUBMIT_OWN_TASK,
    Permission.VIEW_SCOPED_SUBMISSIONS,
    Permission.VIEW_OWN_SUBMISSIONS,
    Permission.MANAGE_OWN_PROFILE,
    Permission.VIEW_NOTIFICATIONS,
  ],

  [UserRole.FLOOR_SUPERVISOR]: [
    Permission.VIEW_SCOPED_TASKS,
    Permission.VIEW_OWN_TASKS,
    Permission.DISPATCH_TO_EMPLOYEE,
    Permission.START_OWN_TASK,
    Permission.UPDATE_OWN_TASK,
    Permission.SUBMIT_OWN_TASK,
    Permission.VIEW_SCOPED_SUBMISSIONS,
    Permission.VIEW_OWN_SUBMISSIONS,
    Permission.MANAGE_OWN_PROFILE,
    Permission.VIEW_NOTIFICATIONS,
  ],

  [UserRole.EMPLOYEE]: [
    Permission.VIEW_OWN_TASKS,
    Permission.START_OWN_TASK,
    Permission.UPDATE_OWN_TASK,
    Permission.SUBMIT_OWN_TASK,
    Permission.VIEW_OWN_SUBMISSIONS,
    Permission.MANAGE_OWN_PROFILE,
    Permission.VIEW_NOTIFICATIONS,
  ],
};

export function hasPermission(role?: string, permission?: Permission): boolean {
  if (!role || !permission) return false;
  const permissions = rolePermissions[role];
  if (!permissions) return false;
  return permissions.includes(permission);
}
