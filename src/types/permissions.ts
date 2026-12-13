import type { ILinks, PaginationPage } from "./common";

export const PERMISSION_CATEGORIES = ["orders", "users", "academics", "finance"] as const;
export type PermissionCategory = typeof PERMISSION_CATEGORIES[number];
export type UserRole = "user" | "admin" | "super_admin";

export interface IPermission {
  id: number;
  key: string;
  name: string;
  category: PermissionCategory;
  is_active: boolean;
}

export interface IUserPermission {
  key: string;
  category: PermissionCategory;
  granted: boolean;
}

export interface IMeResponse {
  email: string;
  role: UserRole;
  permissions: IUserPermission[];
}

export interface IPermissionUser extends IMeResponse {
  id: number;
}

export interface IPaginatedUsers {
  data: Pick<IPermissionUser, "id" | "email" | "role">[];
  links: ILinks;
  pages: PaginationPage[];
  total: number;
}

export type IPermissionUpdate = Pick<IUserPermission, "key" | "granted">;
export type IPermissionInput = Pick<IPermission, "key" | "name" | "category">;
