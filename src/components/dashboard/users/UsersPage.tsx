import { useEffect, useState } from "react";
import { Transition, TransitionChild } from "@headlessui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { Link } from "react-router";
import { usePagination } from "../../../hooks/usePagination";
import { createUser, getCognitoOrphans, listUsers, reconcileUser, resetUserPassword } from "../../../services/user";
import type { ICognitoOrphan, IReconcileUserPayload, IUser } from "../../../types/users";
import PaginationComponent from "../../utils/paginationComponent";

const errorStyle = "rounded-xl border border-error-container bg-error-container px-4 py-3 text-body-md text-on-error-container";
const primaryStyle = "rounded-lg bg-primary px-5 py-2.5 font-medium text-on-primary shadow-sm transition-colors hover:bg-surface-tint disabled:opacity-50 disabled:cursor-not-allowed";
const inputStyle = "w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2.5 text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary";
const emptyForm: IReconcileUserPayload = { name: "", last_name: "", email: "", phone_number: "", role: "user" };

function errorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ error?: string; errors?: string[] }>(error)) {
    const data = error.response?.data;
    if (data?.errors?.length) return data.errors.join(" ");
    if (data?.error) return data.error;
  }
  return fallback;
}

function UserModal({ orphan, onClose, onSuccess }: { orphan?: ICognitoOrphan; onClose: () => void; onSuccess: (message: string) => void }) {
  const [form, setForm] = useState<IReconcileUserPayload>({ ...emptyForm, email: orphan?.email ?? "" });
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: () => orphan ? reconcileUser(form) : createUser({ ...form, temporary_password: temporaryPassword }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["users"] }),
        queryClient.invalidateQueries({ queryKey: ["cognito-orphans"] }),
        queryClient.invalidateQueries({ queryKey: ["permission-users"] }),
      ]);
      onSuccess(orphan ? "Rails user created." : "User created. Cognito sends the temporary password in its invitation email.");
    },
  });

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape" && !save.isPending) onClose(); };
    document.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previous; document.removeEventListener("keydown", onKeyDown); };
  }, [onClose, save.isPending]);

  return <Transition show>
    <TransitionChild enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0">
      <div className="fixed inset-0 bg-on-secondary-fixed/50 z-40 backdrop-blur-[2px]" />
    </TransitionChild>
    <TransitionChild enter="ease-out duration-300" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100" leave="ease-in duration-200" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95">
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => !save.isPending && onClose()}>
        <div role="dialog" aria-modal="true" aria-labelledby="user-modal-title" className="w-[92%] max-w-lg bg-surface rounded-xl shadow-2xl flex flex-col overflow-hidden" onClick={event => event.stopPropagation()}>
          <header className="flex items-center justify-between px-gutter py-4 border-b border-outline-variant"><h2 id="user-modal-title" className="text-headline-sm text-on-surface">{orphan ? "Create Rails user" : "Create user"}</h2><button type="button" onClick={onClose} disabled={save.isPending} aria-label="Close">✕</button></header>
          <form id="user-form" className="p-gutter space-y-4 overflow-y-auto max-h-[65vh]" onSubmit={event => { event.preventDefault(); save.mutate(); }}>
            {save.isError && <div role="alert" className={errorStyle}>{errorMessage(save.error, "Unable to save user.")}</div>}
            <label className="block text-on-surface-variant">Name<input className={inputStyle} required value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} /></label>
            <label className="block text-on-surface-variant">Last name<input className={inputStyle} required value={form.last_name} onChange={event => setForm(current => ({ ...current, last_name: event.target.value }))} /></label>
            <label className="block text-on-surface-variant">Email<input className={inputStyle} type="email" required readOnly={!!orphan} value={form.email} onChange={event => setForm(current => ({ ...current, email: event.target.value }))} /></label>
            <label className="block text-on-surface-variant">Phone<input className={inputStyle} type="tel" value={form.phone_number} onChange={event => setForm(current => ({ ...current, phone_number: event.target.value }))} /></label>
            <label className="block text-on-surface-variant">Role<select className={inputStyle} value={form.role} onChange={event => { const role = event.target.value; if (role === "user" || role === "admin") setForm(current => ({ ...current, role })); }}><option value="user">User</option><option value="admin">Admin</option></select></label>
            {!orphan && <><label className="block text-on-surface-variant">Temporary password<input className={inputStyle} type="password" required value={temporaryPassword} onChange={event => setTemporaryPassword(event.target.value)} /></label><p className="text-sm text-on-surface-variant">Cognito requires at least 8 characters with uppercase, lowercase, and a number. The invitation email includes this password.</p></>}
          </form>
          <footer className="px-gutter py-4 bg-surface-container-lowest border-t border-outline-variant flex flex-row-reverse gap-3"><button type="submit" form="user-form" className={primaryStyle} disabled={save.isPending}>{save.isPending ? "Saving..." : "Save"}</button><button type="button" onClick={onClose} disabled={save.isPending} className="rounded-lg border border-outline px-5 py-2.5 text-on-surface">Cancel</button></footer>
        </div>
      </div>
    </TransitionChild>
  </Transition>;
}

function ResetModal({ user, onClose, onSuccess }: { user: IUser; onClose: () => void; onSuccess: (message: string) => void }) {
  const [confirmation, setConfirmation] = useState("");
  const queryClient = useQueryClient();
  const reset = useMutation({
    mutationFn: () => resetUserPassword(user.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      onSuccess(`Password reset code sent to ${user.email}. The user must enter it on the login page under 'Forgot password' to set a new password.`);
    },
  });

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape" && !reset.isPending) onClose(); };
    document.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previous; document.removeEventListener("keydown", onKeyDown); };
  }, [onClose, reset.isPending]);

  return <Transition show>
    <TransitionChild enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0"><div className="fixed inset-0 bg-on-secondary-fixed/50 z-40 backdrop-blur-[2px]" /></TransitionChild>
    <TransitionChild enter="ease-out duration-300" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100" leave="ease-in duration-200" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95">
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => !reset.isPending && onClose()}>
        <div role="dialog" aria-modal="true" aria-labelledby="reset-title" className="w-[92%] max-w-lg bg-surface rounded-xl shadow-2xl" onClick={event => event.stopPropagation()}>
          <header className="px-gutter py-4 border-b border-outline-variant"><h2 id="reset-title" className="text-headline-sm text-on-surface">Reset password</h2></header>
          <form className="p-gutter space-y-4" onSubmit={event => { event.preventDefault(); if (confirmation === user.email) reset.mutate(); }}>
            {reset.isError && <div role="alert" className={errorStyle}>{errorMessage(reset.error, "Unable to reset password.")}</div>}
            <p>A reset code will be emailed to the user. They must enter it under 'Forgot password' on the login page to set a new password.</p>
            <label className="block text-on-surface-variant">Type {user.email} to confirm<input className={inputStyle} value={confirmation} onChange={event => setConfirmation(event.target.value)} /></label>
            <div className="flex flex-row-reverse gap-3"><button type="submit" className={primaryStyle} disabled={confirmation !== user.email || reset.isPending}>{reset.isPending ? "Sending..." : "Reset password"}</button><button type="button" className="rounded-lg border border-outline px-5 py-2.5" disabled={reset.isPending} onClick={onClose}>Cancel</button></div>
          </form>
        </div>
      </div>
    </TransitionChild>
  </Transition>;
}

export default function UsersPage() {
  const [creating, setCreating] = useState(false);
  const [orphan, setOrphan] = useState<ICognitoOrphan | null>(null);
  const [resetUser, setResetUser] = useState<IUser | null>(null);
  const [message, setMessage] = useState("");
  const queryClient = useQueryClient();
  const { currentPage, pages, links, totalEntries, searchString, setPagination, getPageTarget, getLinkTarget } = usePagination({ resourcePath: "users/paginated" });
  const users = useQuery({ queryKey: ["users", searchString], queryFn: () => listUsers(searchString) });
  const orphans = useQuery({ queryKey: ["cognito-orphans"], queryFn: getCognitoOrphans });

  useEffect(() => { if (users.data) setPagination(users.data); }, [users.data, setPagination]);
  function success(text: string) { setMessage(text); setCreating(false); setOrphan(null); setResetUser(null); }
  const headers = ["Name", "Email", "Role", "Phone", "Actions"];
  return <main className="w-full min-w-0 space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-headline-md text-on-surface">Users</h1><p className="mt-1 text-body-md text-on-surface-variant">Manage accounts and access.</p></div><button type="button" className={primaryStyle} onClick={() => { setMessage(""); setCreating(true); }}>Create user</button></header>
    {message && <p role="status" className="text-on-surface">{message}</p>}
    {users.isError && <div role="alert" className={errorStyle}>{errorMessage(users.error, "Unable to load users.")}</div>}
    <section className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
      <div className="overflow-x-auto"><table className="w-full text-left border-collapse">
        <thead><tr className="border-b border-outline-variant bg-surface">{headers.map(label => <th key={label} scope="col" className="py-4 px-6 text-table-header font-table-header text-on-surface-variant uppercase tracking-wider">{label}</th>)}</tr></thead>
        <tbody>
          {users.isPending && <tr><td colSpan={5} className="px-6 py-4">Loading users...</td></tr>}
          {users.isSuccess && users.data.data.length === 0 && <tr><td colSpan={5} className="px-6 py-4">No users found.</td></tr>}
          {users.data?.data.map(user => <tr key={user.id} className="border-b border-outline-variant"><td className="px-6 py-4">{user.name} {user.last_name}</td><td className="px-6 py-4">{user.email}</td><td className="px-6 py-4">{user.role}</td><td className="px-6 py-4">{user.phone_number}</td><td className="px-6 py-4"><div className="flex flex-wrap gap-3"><button type="button" className="text-primary underline" onClick={() => { setMessage(""); setResetUser(user); }}>Reset password</button><Link className="text-primary underline" to="/dashboard/permissions/manage">Manage permissions</Link></div></td></tr>)}
        </tbody>
      </table></div>
      <PaginationComponent currentPage={currentPage} pages={pages} links={links} totalEntries={totalEntries} currentItems={users.data?.data.length} isLoading={users.isFetching} getPageTarget={getPageTarget} getLinkTarget={getLinkTarget} />
    </section>
    <details className="rounded-xl border border-outline-variant bg-surface-container-lowest p-gutter">
      <summary className="cursor-pointer text-headline-sm text-on-surface">Cognito users without a Rails account</summary>
      <button type="button" className="mt-4 rounded-lg border border-outline px-5 py-2.5" onClick={() => void queryClient.invalidateQueries({ queryKey: ["cognito-orphans"] })}>Refresh</button>
      {orphans.isError && <div role="alert" className={errorStyle}>{errorMessage(orphans.error, "Unable to load Cognito users.")}</div>}
      {orphans.isPending && <p>Loading Cognito users...</p>}
      {orphans.isSuccess && orphans.data.length === 0 && <p className="mt-4">No Cognito orphans found.</p>}
      {orphans.data && orphans.data.length > 0 && <div className="overflow-x-auto"><table className="w-full mt-4 text-left border-collapse"><thead><tr className="border-b border-outline-variant bg-surface">{["Email", "Username", "Status", "Verified", "Enabled", "Created", "Actions"].map(label => <th key={label} scope="col" className="py-4 px-6 text-table-header text-on-surface-variant">{label}</th>)}</tr></thead><tbody>{orphans.data.map(item => <tr key={item.username} className="border-b border-outline-variant"><td className="px-6 py-4">{item.email || "No email"}</td><td className="px-6 py-4">{item.username}</td><td className="px-6 py-4">{item.status}</td><td className="px-6 py-4">{item.email_verified ? "Yes" : "No"}</td><td className="px-6 py-4">{item.enabled ? "Yes" : "No"}</td><td className="px-6 py-4">{item.created_at}</td><td className="px-6 py-4"><button type="button" disabled={!item.email} className="text-primary underline disabled:opacity-50" onClick={() => { setMessage(""); setOrphan(item); }}>Create Rails user</button></td></tr>)}</tbody></table></div>}
    </details>
    {creating && <UserModal onClose={() => setCreating(false)} onSuccess={success} />}
    {orphan && <UserModal orphan={orphan} onClose={() => setOrphan(null)} onSuccess={success} />}
    {resetUser && <ResetModal user={resetUser} onClose={() => setResetUser(null)} onSuccess={success} />}
  </main>;
}
