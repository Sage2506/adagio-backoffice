import { useEffect, useState } from "react";

export const LoadingSpinner = ({ message }: { message: string }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const intervalId = window.setInterval(() => {
      const elapsed = Math.min((performance.now() - start) / 60_000, 1);
      const newProgressState = Math.floor(99 * (1 - (1 - elapsed) ** 2));
      setProgress(previous => Math.max(previous, newProgressState));
      if (elapsed === 1) window.clearInterval(intervalId);
    }, 100);

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex min-h-screen w-full items-center justify-center bg-background px-6 text-on-surface"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <div
          className="h-10 w-10 animate-spin rounded-full border-4 border-primary-fixed border-t-primary"
          aria-hidden="true"
        />
        <p className="font-body-md text-body-md text-on-surface-variant">
          {message}
        </p>
        <div className="w-48" aria-live="off">
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-surface-container"
            role="progressbar"
            aria-label="Loading progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            aria-valuetext={`${progress}% estimated`}
          >
            <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 font-body-md text-body-md text-on-surface-variant">{progress}% estimated</p>
        </div>
        {progress >= 43 && (
          <p className="font-body-md text-body-md text-on-surface-variant">
            This is taking longer than expected. We're still working on it.
          </p>
        )}
      </div>
    </div>
  );
};