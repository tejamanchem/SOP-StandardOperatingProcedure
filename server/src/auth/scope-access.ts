import { IUser } from '../models/User.js';
import { UserRole } from './roles.js';

export interface AssignmentValidationResult {
  allowed: boolean;
  reason?: string;
}

export function canAssignToUser(actor: IUser, recipient: IUser): AssignmentValidationResult {
  // CRITICAL RULE 1: Never allow assignment to Super Admin (or Owner/COO)
  if (recipient.role === UserRole.SUPER_ADMIN || recipient.role === UserRole.OWNER_COO) {
    return {
      allowed: false,
      reason: 'Tasks cannot be assigned to Super Admin accounts.',
    };
  }

  // Self-assignment prohibition for executives
  if (actor._id.toString() === recipient._id.toString() && actor.role === UserRole.SUPER_ADMIN) {
    return {
      allowed: false,
      reason: 'Super Admin cannot assign tasks to themselves.',
    };
  }

  // Super Admin can dispatch to Store Manager, Floor Associate, and Employee across all authorized stores
  if (actor.role === UserRole.SUPER_ADMIN) {
    return { allowed: true };
  }

  // Owner/COO & Regional Manager
  if (actor.role === UserRole.OWNER_COO || actor.role === UserRole.REGIONAL_MANAGER) {
    return { allowed: true };
  }

  // Store Manager
  if (actor.role === UserRole.STORE_MANAGER) {
    // Cannot assign to another Store Manager
    if (recipient.role === UserRole.STORE_MANAGER) {
      return {
        allowed: false,
        reason: 'Store Managers cannot assign tasks upward or to other Store Managers.',
      };
    }

    // Must be within their authorized store scope
    const actorStore = actor.storeId ? actor.storeId.toString() : '';
    const recipientStore = recipient.storeId ? recipient.storeId.toString() : '';

    if (actorStore && recipientStore && actorStore !== recipientStore) {
      return {
        allowed: false,
        reason: 'Store Managers can only dispatch tasks within their authorized store scope.',
      };
    }

    return { allowed: true };
  }

  // Floor Associate / Supervisor
  if (actor.role === UserRole.FLOOR_ASSOCIATE || actor.role === UserRole.FLOOR_SUPERVISOR) {
    // Can only dispatch to Employees
    if (recipient.role !== UserRole.EMPLOYEE) {
      return {
        allowed: false,
        reason: 'Floor Associates can only assign tasks to Employees within their reporting team.',
      };
    }

    // Must match store scope
    const actorStore = actor.storeId ? actor.storeId.toString() : '';
    const recipientStore = recipient.storeId ? recipient.storeId.toString() : '';
    if (actorStore && recipientStore && actorStore !== recipientStore) {
      return {
        allowed: false,
        reason: 'Cannot assign tasks to employees outside your assigned store.',
      };
    }

    // Must match department/team scope if specified
    const actorDept = actor.departmentId ? actor.departmentId.toString() : '';
    const recipientDept = recipient.departmentId ? recipient.departmentId.toString() : '';
    if (actorDept && recipientDept && actorDept !== recipientDept) {
      return {
        allowed: false,
        reason: 'Floor Associates can only dispatch tasks to employees in their assigned department/team.',
      };
    }

    return { allowed: true };
  }

  // Employee: Cannot dispatch tasks
  if (actor.role === UserRole.EMPLOYEE) {
    return {
      allowed: false,
      reason: 'Employees do not have task dispatch privileges.',
    };
  }

  return {
    allowed: false,
    reason: `Role '${actor.role}' is not authorized to dispatch tasks.`,
  };
}

export function canAccessStore(actor: IUser, targetStoreId: string | undefined): boolean {
  if (actor.role === UserRole.SUPER_ADMIN || actor.role === UserRole.OWNER_COO || actor.role === UserRole.REGIONAL_MANAGER) {
    return true;
  }
  if (!targetStoreId) return true;
  const actorStore = actor.storeId ? actor.storeId.toString() : '';
  return actorStore === targetStoreId.toString();
}

export function canAccessDepartment(actor: IUser, targetDeptId: string | undefined): boolean {
  if (actor.role === UserRole.SUPER_ADMIN || actor.role === UserRole.OWNER_COO || actor.role === UserRole.REGIONAL_MANAGER || actor.role === UserRole.STORE_MANAGER) {
    return true;
  }
  if (!targetDeptId) return true;
  const actorDept = actor.departmentId ? actor.departmentId.toString() : '';
  return actorDept === targetDeptId.toString();
}
