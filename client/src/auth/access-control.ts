import { UserRole } from './roles';
import { Permission } from './permissions';
import { hasPermission } from './role-permissions';
import { User } from '../types';

export interface AssignmentEligibility {
  allowed: boolean;
  reason?: string;
}

export function canAssignTo(actor?: User | null, recipient?: any): AssignmentEligibility {
  if (!actor || !recipient) {
    return { allowed: false, reason: 'Invalid actor or recipient' };
  }

  // CRITICAL RULE 1: Tasks can NEVER be assigned to Super Admin
  if (recipient.role === UserRole.SUPER_ADMIN || recipient.role === UserRole.OWNER_COO) {
    return {
      allowed: false,
      reason: 'Critical restriction: Tasks cannot be assigned to Super Admin accounts.',
    };
  }

  // Self-assignment restriction for executives
  if ((recipient.id === actor.id || recipient._id === actor.id) && actor.role === UserRole.SUPER_ADMIN) {
    return {
      allowed: false,
      reason: 'Super Admin accounts cannot assign tasks to themselves.',
    };
  }

  // Super Admin can dispatch to Store Managers, Floor Associates, and Employees across all stores
  if (actor.role === UserRole.SUPER_ADMIN || actor.role === UserRole.OWNER_COO || actor.role === UserRole.REGIONAL_MANAGER) {
    return { allowed: true };
  }

  // Store Manager
  if (actor.role === UserRole.STORE_MANAGER) {
    if (recipient.role === UserRole.STORE_MANAGER) {
      return {
        allowed: false,
        reason: 'Store Managers cannot dispatch tasks to other Store Managers.',
      };
    }

    const actorStoreId = actor.store?._id || actor.store;
    const recipientStoreId = recipient.store?._id || recipient.storeId?._id || recipient.storeId;

    if (actorStoreId && recipientStoreId && actorStoreId.toString() !== recipientStoreId.toString()) {
      return {
        allowed: false,
        reason: 'Store Managers can only dispatch tasks within their assigned showroom store.',
      };
    }

    return { allowed: true };
  }

  // Floor Associate / Supervisor
  if (actor.role === UserRole.FLOOR_ASSOCIATE || actor.role === UserRole.FLOOR_SUPERVISOR) {
    if (recipient.role !== UserRole.EMPLOYEE) {
      return {
        allowed: false,
        reason: 'Floor Associates can only dispatch tasks to Employees within their department.',
      };
    }

    const actorStoreId = actor.store?._id || actor.store;
    const recipientStoreId = recipient.store?._id || recipient.storeId?._id || recipient.storeId;
    if (actorStoreId && recipientStoreId && actorStoreId.toString() !== recipientStoreId.toString()) {
      return {
        allowed: false,
        reason: 'Cannot assign to employees outside your store.',
      };
    }

    const actorDeptId = actor.department?._id || actor.department;
    const recipientDeptId = recipient.department?._id || recipient.departmentId?._id || recipient.departmentId;
    if (actorDeptId && recipientDeptId && actorDeptId.toString() !== recipientDeptId.toString()) {
      return {
        allowed: false,
        reason: 'Floor Associates can only dispatch tasks to employees in their assigned department.',
      };
    }

    return { allowed: true };
  }

  return {
    allowed: false,
    reason: 'Employees do not have task dispatch privileges.',
  };
}

export function canReviewSubmissions(role?: string): boolean {
  // CRITICAL RULE 2: Exclusively Super Admin
  return role === UserRole.SUPER_ADMIN;
}

export function canDispatchTasks(role?: string): boolean {
  return (
    hasPermission(role, Permission.DISPATCH_TO_STORE_MANAGER) ||
    hasPermission(role, Permission.DISPATCH_TO_FLOOR_ASSOCIATE) ||
    hasPermission(role, Permission.DISPATCH_TO_EMPLOYEE)
  );
}
