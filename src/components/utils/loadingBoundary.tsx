import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { LoadingSpinner } from "./loadingSpiner";

type RegisterLoading = (message: string) => () => void;

const LoadingContext = createContext<RegisterLoading | null>(null);

export function LoadingProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const active = useRef(new Map<symbol, string>());
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);

  const register = useCallback<RegisterLoading>((nextMessage) => {
    mounted.current = true;
    if (clearTimer.current !== null) {
      clearTimeout(clearTimer.current);
      clearTimer.current = null;
    }
    const token = Symbol();
    active.current.set(token, nextMessage);
    setMessage(nextMessage);

    return () => {
      if (!mounted.current) return;
      active.current.delete(token);
      const remaining = Array.from(active.current.values()).at(-1);
      if (remaining !== undefined) {
        setMessage(remaining);
      } else {
        // Keep the spinner mounted while one loading phase replaces another.
        clearTimer.current = setTimeout(() => {
          clearTimer.current = null;
          setMessage(null);
        }, 0);
      }
    };
  }, []);

  useEffect(() => {
    mounted.current = true;
    const activeStages = active.current;
    return () => {
      mounted.current = false;
      activeStages.clear();
      if (clearTimer.current !== null) {
        clearTimeout(clearTimer.current);
        clearTimer.current = null;
      }
    };
  }, []);

  return (
    <LoadingContext.Provider value={register}>
      {children}
      {message !== null && <LoadingSpinner message={message} />}
    </LoadingContext.Provider>
  );
}

export function LoadingStage({ message }: { message: string }) {
  const register = useContext(LoadingContext);
  useEffect(() => {
    if (register === null) throw new Error("LoadingStage requires LoadingProvider");
    return register(message);
  }, [register, message]);
  return null;
}
