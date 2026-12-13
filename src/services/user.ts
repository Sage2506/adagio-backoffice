
import type { ILoginResponse, IUserCredentials } from "../types/auth";
import type { IErrorResponse } from "../types/errors";
import { api, OK } from "./api";
import { getMe } from "./permissions";
import type { IMeResponse } from "../types/permissions";
import axios from "axios";



export function logIn(args: { user: IUserCredentials }): Promise<ILoginResponse | IErrorResponse> {
  const { user } = args;
  return api.post<ILoginResponse>(`auth/login`, user).then(response => {
    if (response.status === OK) {
      return { success: true, errors: [] }
    } else {
      return { success: false, errors: [{ msj: response.status.toString() }] }
    }
  }).catch(error => {
    return { success: false, errors: [{ msj: error.message }] }
  })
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