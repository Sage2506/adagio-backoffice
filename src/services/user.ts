
import type { ILoginResponse, IUserCredentials } from "../types/auth";
import { api, OK } from "./api";
import { getMe } from "./permissions";
import type { IMeResponse } from "../types/permissions";
import axios from "axios";
import type { ICognitoOrphan, ICreateUserPayload, IPaginatedUsers, IReconcileUserPayload, IUser } from "../types/users";



export function logIn(args: { user: IUserCredentials }): Promise<ILoginResponse> {
  const { user } = args;
  return api.post<{ success?: boolean; challenge?: string; session?: string }>(`auth/login`, user).then<ILoginResponse>(response => {
    if (response.status === OK) {
      if (response.data.challenge === "NEW_PASSWORD_REQUIRED" && typeof response.data.session === "string") {
        return { success: false, challenge: "NEW_PASSWORD_REQUIRED", session: response.data.session, errors: [] };
      }
      if (!response.data.success) {
        return { success: false, errors: [{ msj: "Unexpected login response" }] };
      }
      return { success: true, errors: [] }
    } else {
      return { success: false, errors: [{ msj: response.status.toString() }] }
    }
  }).catch((error: unknown) => {
    const message = axios.isAxiosError<{ error?: string }>(error)
      ? error.response?.data?.error || error.message
      : error instanceof Error ? error.message : "Login failed";
    return { success: false, errors: [{ msj: message }] }
  })
}

export async function listUsers(params: string): Promise<IPaginatedUsers> {
  const response = await api.get<IPaginatedUsers>(`/users/paginated${params ? `?${params}` : ""}`);
  return response.data;
}

export async function createUser(payload: ICreateUserPayload): Promise<IUser> {
  return (await api.post<IUser>("/users", payload)).data;
}

export async function resetUserPassword(id: number): Promise<void> {
  await api.post(`/users/${id}/reset_password`);
}

export async function reconcileUser(payload: IReconcileUserPayload): Promise<IUser> {
  return (await api.post<IUser>("/users/reconcile", payload)).data;
}

export async function getCognitoOrphans(): Promise<ICognitoOrphan[]> {
  return (await api.get<ICognitoOrphan[]>("/users/cognito_orphans")).data;
}

export async function completeNewPassword(payload: { email: string; new_password: string; session: string }): Promise<void> {
  await api.post("/auth/complete_new_password", payload);
}

export async function forgotPassword(payload: { email: string }): Promise<void> {
  await api.post("/auth/forgot_password", payload);
}

export async function confirmForgotPassword(payload: { email: string; code: string; new_password: string }): Promise<void> {
  await api.post("/auth/confirm_forgot_password", payload);
}

export function refreshSession(): Promise<boolean> {
  return api.post("auth/refresh")
    .then(() => true)
    .catch((error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) return false;
      throw error;
    });
}

export function logOut(): Promise<void> {
  return api.post("auth/logout").then(() => undefined);
}

export function getCurrentUser(): Promise<IMeResponse | null> {
  return getMe()
    .catch((error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) return null;
      throw error;
    });
}