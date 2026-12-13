import { Navigate } from "react-router";
import { LoadingStage } from "../utils/loadingBoundary";
import { useAuth } from "./useAuth";

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isLoading, authError, login } = useAuth();

  if (isLoading) {
    return <LoadingStage message="Checking your session..." />;
  }

  if (authError && !isAuthenticated) {
    return <div role="alert" className="rounded-xl border border-error-container bg-error-container px-4 py-3 text-on-error-container">{authError} <button type="button" className="underline" onClick={login}>Retry</button></div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;