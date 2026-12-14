import type { ILinks, PaginationPage } from "./common";
import type { UserRole } from "./permissions";

export interface IUser {
  id: number;
  name: string;
  last_name: string;
  email: string;
  phone_number: string | null;
  role: UserRole;
}

export interface IReconcileUserPayload {
  name: string;
  last_name: string;
  email: string;
  phone_number: string;
  role: "user" | "admin";
}

export interface ICreateUserPayload extends IReconcileUserPayload {
  temporary_password: string;
}

export type IResetPasswordPayload = Record<string, never>;

export interface ICognitoOrphan {
  email: string | null;
  username: string;
  status: string;
  email_verified: boolean;
  enabled: boolean;
  created_at: string;
}

export interface IPaginatedUsers {
  data: IUser[];
  pages: PaginationPage[];
  links: ILinks;
  total: number;
}
