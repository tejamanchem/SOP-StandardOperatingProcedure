import React, { ReactNode } from 'react';
import { Permission } from '../../auth/permissions';
import { usePermissions } from '../../hooks/usePermissions';
import { AccessDenied } from './AccessDenied';

interface ProtectedRouteProps {
  permission: Permission;
  children: ReactNode;
  onGoHome?: () => void;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  permission,
  children,
  onGoHome,
}) => {
  const { can } = usePermissions();

  if (!can(permission)) {
    return <AccessDenied requiredPermission={permission} onGoHome={onGoHome} />;
  }

  return <>{children}</>;
};
