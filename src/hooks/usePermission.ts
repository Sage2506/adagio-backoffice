import { useMemo } from "react";
import { useMe } from "../services/permissions";
import { PERMISSION_CATEGORIES } from "../types/permissions";

export function usePermission(key: string): boolean {
  const { data } = useMe();
  return data?.permissions.some(permission => permission.key === key && permission.granted) ?? false;
}

export function usePermissionsByCategory() {
  const { data } = useMe();
  return useMemo(() => PERMISSION_CATEGORIES.map(category => ({
    category,
    permissions: (data?.permissions ?? [])
      .filter(permission => permission.category === category)
      .map(({ key, granted }) => ({ key, granted })),
  })), [data]);
}
