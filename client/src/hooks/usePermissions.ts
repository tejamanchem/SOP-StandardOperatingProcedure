import { useAuth } from '../context/AuthContext';
import { Permission } from '../auth/permissions';
import { UserRole, isSuperAdmin, isStoreManager, isFloorAssociate, isEmployee } from '../auth/roles';
import { hasPermission } from '../auth/role-permissions';
import { canAssignTo, canReviewSubmissions, canDispatchTasks } from '../auth/access-control';

export function usePermissions() {
  const { user } = useAuth();
  const role = user?.role;

  const can = (permission: Permission): boolean => {
    return hasPermission(role, permission);
  };

  const checkAssign = (recipient: any) => {
    return canAssignTo(user, recipient);
  };

  return {
    user,
    role,
    can,
    canAssignTo: checkAssign,
    canReview: canReviewSubmissions(role),
    canDispatch: canDispatchTasks(role),
    isSuperAdmin: isSuperAdmin(role),
    isStoreManager: isStoreManager(role),
    isFloorAssociate: isFloorAssociate(role),
    isEmployee: isEmployee(role),
  };
}
