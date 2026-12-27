import { IUser } from '../models/User.js';
import { UserRole } from './roles.js';
import { Permission } from './permissions.js';
import { hasPermission } from './role-permissions.js';
import { canAssignToUser, canAccessStore, canAccessDepartment, AssignmentValidationResult } from './scope-access.js';

export class AccessControlService {
  /**
   * Basic permission check for a user
   */
  can(actor: IUser, permission: Permission): boolean {
    if (!actor || !actor.role) return false;
    return hasPermission(actor.role, permission);
  }

  /**
   * Mandatory Task Assignment Authorization
   */
  authorizeAssignment(actor: IUser, recipient: IUser): AssignmentValidationResult {
    // 1. Dispatcher must have task dispatch permission
    const hasDispatchPermission =
      this.can(actor, Permission.DISPATCH_TO_STORE_MANAGER) ||
      this.can(actor, Permission.DISPATCH_TO_FLOOR_ASSOCIATE) ||
      this.can(actor, Permission.DISPATCH_TO_EMPLOYEE);

    if (!hasDispatchPermission) {
      return {
        allowed: false,
        reason: 'You do not have permission to dispatch tasks.',
      };
    }

    // 2. Validate hierarchy and scope rules
    return canAssignToUser(actor, recipient);
  }

  /**
   * Mandatory Submission Review Authorization
   * ONLY Super Admin can approve, reject, or request resubmission
   */
  authorizeSubmissionReview(
    actor: IUser,
    action: 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUIRED'
  ): { allowed: boolean; reason?: string } {
    if (!actor) {
      return { allowed: false, reason: 'Authentication required.' };
    }

    // EXCLUSIVE APPROVAL AUTHORITY: Only Super Admin
    if (actor.role !== UserRole.SUPER_ADMIN) {
      return {
        allowed: false,
        reason: 'Forbidden: Only a Super Admin can approve, reject, or request resubmission for task submissions.',
      };
    }

    const permissionMap: Record<string, Permission> = {
      APPROVED: Permission.APPROVE_SUBMISSION,
      REJECTED: Permission.REJECT_SUBMISSION,
      CORRECTION_REQUIRED: Permission.REQUEST_RESUBMISSION,
    };

    const requiredPermission = permissionMap[action];
    if (!requiredPermission || !this.can(actor, requiredPermission)) {
      return {
        allowed: false,
        reason: `Forbidden: Lacking permission to perform '${action}'.`,
      };
    }

    return { allowed: true };
  }

  /**
   * Construct MongoDB filter based on user's authorized organizational scope
   */
  buildTaskScopeFilter(actor: IUser, baseFilter: any = {}): any {
    const filter = { ...baseFilter };

    if (actor.role === UserRole.SUPER_ADMIN || actor.role === UserRole.OWNER_COO || actor.role === UserRole.REGIONAL_MANAGER) {
      // Unrestricted organization-wide scope: allow query-level filtering
      return filter;
    }

    if (actor.role === UserRole.STORE_MANAGER) {
      // Constrained to assigned store
      filter.storeId = actor.storeId;
      return filter;
    }

    if (actor.role === UserRole.FLOOR_ASSOCIATE || actor.role === UserRole.FLOOR_SUPERVISOR) {
      // Constrained to assigned store and department
      if (actor.storeId) filter.storeId = actor.storeId;
      if (actor.departmentId) filter.departmentId = actor.departmentId;
      return filter;
    }

    if (actor.role === UserRole.EMPLOYEE) {
      // Employee sees only their own assigned tasks
      filter.assignedUserId = actor._id;
      return filter;
    }

    // Default safety fallback
    filter.assignedUserId = actor._id;
    return filter;
  }
}

export const accessControl = new AccessControlService();
