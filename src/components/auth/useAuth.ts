import { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getCurrentUser, logOut as logOutRequest, refreshSession } from '../../services/user';
import { useMe } from '../../services/permissions';
import { clearDemoReadOnly, setDemoReadOnlyForEmail } from '../../utils/demoMode';

const JWT_REFRESH_BEFORE_EXPIRY_MS = 10 * 60 * 1000;

export const useAuth = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isDemoReadOnly, setIsDemoReadOnly] = useState(false);
  const [authError, setAuthError] = useState("");
  const queryClient = useQueryClient();
  const { data: user } = useMe(isAuthenticated);

  const checkAuth = useCallback(async () => {
    // The JWT lives in an HttpOnly cookie, invisible to JS, so the only way
    // to know if the session is valid is asking the backend.
    try {
      let currentUser = await getCurrentUser();

      if (!currentUser) {
        const refreshed = await refreshSession();
        if (refreshed) {
          currentUser = await getCurrentUser();
        }
      }

      if (currentUser) {
        queryClient.setQueryData(['me'], currentUser);
      } else {
        queryClient.removeQueries({ queryKey: ['me'] });
      }
      setIsAuthenticated(!!currentUser);
      setIsDemoReadOnly(setDemoReadOnlyForEmail(currentUser?.email));
      setAuthError("");
    } catch {
      setAuthError("Unable to check your session. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [queryClient]);

  const refreshAuthSilently = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      const refreshed = await refreshSession();

      if (refreshed) {
        await checkAuth();
        return;
      }

      clearDemoReadOnly();
      queryClient.removeQueries({ queryKey: ['me'] });
      setIsDemoReadOnly(false);
      setIsAuthenticated(false);
    } catch {
      setAuthError("Unable to refresh your session. Please try again.");
    }
  }, [checkAuth, isAuthenticated, queryClient]);

  useEffect(() => {
    checkAuth();

    const handleUnauthorized = () => {
      clearDemoReadOnly();
      queryClient.removeQueries({ queryKey: ['me'] });
      setIsDemoReadOnly(false);
      setIsAuthenticated(false);
    };

    window.addEventListener('unauthorized', handleUnauthorized);
    const handlePermissionForbidden = () => {
      void queryClient.invalidateQueries({ queryKey: ['me'] });
    };
    window.addEventListener('permission-forbidden', handlePermissionForbidden);

    return () => {
      window.removeEventListener('unauthorized', handleUnauthorized);
      window.removeEventListener('permission-forbidden', handlePermissionForbidden);
    };
  }, [checkAuth, queryClient]);

  useEffect(() => {
    if (!isAuthenticated) return;

    // JWT is stored in an HttpOnly cookie, so JS cannot read its expiry.
    // We refresh shortly before the backend's 1-hour session expires.
    const timeoutId = window.setInterval(() => {
      refreshAuthSilently();
    }, 50 * 60 * 1000 - JWT_REFRESH_BEFORE_EXPIRY_MS);

    return () => window.clearInterval(timeoutId);
  }, [isAuthenticated, refreshAuthSilently]);

  const login = useCallback(async () => {
    await checkAuth();
  }, [checkAuth]);

  const logout = useCallback(async () => {
    await logOutRequest();
    clearDemoReadOnly();
    queryClient.removeQueries({ queryKey: ['me'] });
    setIsDemoReadOnly(false);
    setIsAuthenticated(false);
  }, [queryClient]);

  return {
    isAuthenticated,
    isDemoReadOnly,
    isLoading,
    authError,
    login,
    logout,
    user: isAuthenticated ? user ?? null : null
  };
};