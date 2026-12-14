import { memo, useState } from "react";
import axios from "axios";
import { Navigate } from "react-router";
import { completeNewPassword, confirmForgotPassword, forgotPassword, logIn } from "../../services/user";
import { useAuth } from "./useAuth";
import { LoadingStage } from "../utils/loadingBoundary";

const inputStyle = "block w-full rounded-md bg-white px-3 py-1.5 text-base text-gray-900 outline-1 -outline-offset-1 outline-gray-300 focus:outline-2 focus:outline-indigo-600 sm:text-sm/6";
const errorStyle = "rounded-xl border border-error-container bg-error-container px-4 py-3 text-body-md text-on-error-container";

function requestError(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ error?: string }>(error)) return error.response?.data?.error || fallback;
  return fallback;
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [challenge, setChallenge] = useState<{ session: string; email: string } | null>(null);
  const [step, setStep] = useState<"login" | "forgot-email" | "forgot-code">("login");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { isAuthenticated, isLoading: authLoading, authError, login } = useAuth();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsLoading(true);
    try {
      if (challenge) {
        if (newPassword !== confirmPassword) {
          setError("Passwords do not match.");
          return;
        }
        await completeNewPassword({ email: challenge.email, session: challenge.session, new_password: newPassword });
        setChallenge(null);
        setNewPassword("");
        setConfirmPassword("");
        await login();
      } else if (step === "forgot-email") {
        await forgotPassword({ email });
        setStep("forgot-code");
      } else if (step === "forgot-code") {
        await confirmForgotPassword({ email, code, new_password: newPassword });
        setStep("login");
        setCode("");
        setNewPassword("");
        setPassword("");
        setMessage("Your password has been reset. Please sign in.");
      } else {
        const result = await logIn({ user: { email, password, remember_me: rememberMe } });
        if (result.success) {
          await login();
        } else if ("challenge" in result) {
          setChallenge({ session: result.session, email });
          setPassword("");
        } else {
          setError(result.errors.map(item => item.msj).join(" "));
        }
      }
    } catch (requestFailure: unknown) {
      if (challenge && axios.isAxiosError<{ error?: string }>(requestFailure) &&
          requestFailure.response?.status === 401 && requestFailure.response.data?.error === "challenge_expired") {
        setChallenge(null);
        setNewPassword("");
        setConfirmPassword("");
        setError("Your session expired, please log in again");
      } else if (axios.isAxiosError<{ error?: string }>(requestFailure) && requestFailure.response?.data?.error === "invalid_code") {
        setError("Invalid or expired code. Please try again.");
      } else {
        setError(requestError(requestFailure, "Unable to complete your request. Please try again."));
      }
    } finally {
      setIsLoading(false);
    }
  }

  if (authLoading) return <LoadingStage message="Checking your session..." />;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  return (
    <div className="flex w-full min-h-full flex-col justify-center px-6 py-12 lg:px-8">
      <div className="mt-10 sm:mx-auto sm:w-full sm:max-w-sm">
        <form className="space-y-6" onSubmit={submit}>
          <p className="text-on-background">{challenge ? "Set your new password" : step === "forgot-email" ? "Forgot password" : step === "forgot-code" ? "Enter your reset code" : "Please sign in"}</p>
          {error && <div role="alert" className={errorStyle}>{error}</div>}
          {authError && <div role="alert" className={errorStyle}>{authError}</div>}
          {message && <p role="status" className="text-on-surface">{message}</p>}
          {!challenge && step !== "forgot-code" && <label className="block text-sm/6 font-medium text-on-background">Email address
            <input className={inputStyle} type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} />
          </label>}
          {!challenge && step === "login" && <>
            <label className="block text-sm/6 font-medium text-on-background">Password
              <input className={inputStyle} type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
            </label>
            <label className="flex items-center gap-2 text-sm text-on-background">
              <input type="checkbox" checked={rememberMe} onChange={event => setRememberMe(event.target.checked)} /> Remember me
            </label>
          </>}
          {step === "forgot-code" && !challenge && <label className="block text-sm/6 font-medium text-on-background">Code
            <input className={inputStyle} required autoComplete="one-time-code" value={code} onChange={event => setCode(event.target.value)} />
          </label>}
          {(challenge || step === "forgot-code") && <>
            <label className="block text-sm/6 font-medium text-on-background">New password
              <input className={inputStyle} type="password" autoComplete="new-password" required value={newPassword} onChange={event => setNewPassword(event.target.value)} />
            </label>
            <p className="text-sm text-on-surface-variant">At least 8 characters, mixed case and a number.</p>
            {challenge && <label className="block text-sm/6 font-medium text-on-background">Confirm new password
              <input className={inputStyle} type="password" autoComplete="new-password" required value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} />
            </label>}
          </>}
          <button type="submit" disabled={isLoading || authLoading} className="flex w-full justify-center rounded-md bg-indigo-600 px-3 py-1.5 text-sm/6 font-semibold text-white disabled:opacity-50">
            {isLoading ? "Please wait..." : challenge ? "Set password" : step === "forgot-email" ? "Send code" : step === "forgot-code" ? "Reset password" : "Login"}
          </button>
          {!challenge && <button type="button" className="text-primary underline" onClick={() => { setStep(step === "login" ? "forgot-email" : "login"); setError(""); setMessage(""); }}>
            {step === "login" ? "Forgot password?" : "Back to login"}
          </button>}
        </form>
      </div>
    </div>
  );
}

export default memo(Login);
