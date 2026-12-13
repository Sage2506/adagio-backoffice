import { useQuery } from "@tanstack/react-query";
import type { IMeResponse, IPaginatedUsers, IPermission, IPermissionInput, IPermissionUpdate, IPermissionUser } from "../types/permissions";
import api from "./api";

export async function getMe(signal?: AbortSignal): Promise<IMeResponse> {
  const response = await api.get<IMeResponse>("/auth/me", { signal });
  return response.data;
}

export function useMe(enabled = true) {
  return useQuery({
    queryKey: ["me"],
    queryFn: ({ signal }) => getMe(signal),
    enabled,
    staleTime: Infinity,
    retry: false,
  });
}

export async function listPermissionUsers(params: string): Promise<IPaginatedUsers> {
  const response = await api.get<IPaginatedUsers>(`/permissions/users${params ? `?${params}` : ""}`);
  return response.data;
}

export async function getPermissionsForUser(userId: number): Promise<IPermissionUser> {
  const response = await api.get<IPermissionUser>(`/users/${userId}/permissions`);
  return response.data;
}

export async function updatePermissionsForUser(userId: number, permissions: IPermissionUpdate[]): Promise<IPermissionUser> {
  const response = await api.put<IPermissionUser>(`/users/${userId}/permissions`, { permissions });
  return response.data;
}

export async function listPermissionsCatalog(): Promise<IPermission[]> {
  const response = await api.get<IPermission[]>("/permissions");
  return response.data;
}

export async function createPermission(payload: IPermissionInput): Promise<IPermission> {
  const response = await api.post<IPermission>("/permissions", { permission: payload });
  return response.data;
}

export async function deactivatePermission(key: string): Promise<void> {
  await api.delete(`/permissions/${encodeURIComponent(key)}`);
}
