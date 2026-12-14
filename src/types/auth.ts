export type ILoginResponse =
  | { success: true; errors: [] }
  | { success: false; challenge: "NEW_PASSWORD_REQUIRED"; session: string; errors: [] }
  | { success: false; errors: { msj: string }[] };

export interface IUserCredentials {
  email: string,
  password: string,
  remember_me?: boolean
}