import { Navigate } from "react-router";
import { useMe } from "../../services/permissions";
import type { UserRole } from "../../types/permissions";
import { LoadingStage } from "../utils/loadingBoundary";

export default function RequirePermission({ children, permission, roles }: {
  children: React.ReactNode;
  permission: string;
  roles?: UserRole[];
}) {
  const { data, isPending } = useMe();

  if (isPending) return <LoadingStage message="Checking your permissions..." />;
  if (!data || !data.permissions.some(item => item.key === permission && item.granted) ||
      (roles && !roles.includes(data.role))) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}
