import { useEffect, useState } from "react";

export default function PermissionForbiddenBanner() {
  const [permission, setPermission] = useState("");

  useEffect(() => {
    let timer: ReturnType<typeof window.setTimeout> | undefined;
    const handleForbidden = (event: Event) => {
      const key = (event as CustomEvent<{ permission: string }>).detail.permission;
      setPermission(key);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setPermission(""), 5000);
    };
    window.addEventListener("permission-forbidden", handleForbidden);
    return () => {
      window.removeEventListener("permission-forbidden", handleForbidden);
      window.clearTimeout(timer);
    };
  }, []);

  if (!permission) return null;
  return <div role="alert" className="mb-4 rounded-xl border border-error-container bg-error-container px-4 py-3 text-body-md text-on-error-container">You do not have permission: {permission}.</div>;
}
