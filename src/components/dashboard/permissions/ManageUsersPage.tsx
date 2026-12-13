import { useEffect, useState } from "react";
import { Transition, TransitionChild } from "@headlessui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { usePagination } from "../../../hooks/usePagination";
import { usePermission } from "../../../hooks/usePermission";
import { createPermission, deactivatePermission, getPermissionsForUser, listPermissionUsers, listPermissionsCatalog, updatePermissionsForUser, useMe } from "../../../services/permissions";
import { PERMISSION_CATEGORIES } from "../../../types/permissions";
import type { IPaginatedUsers, IPermissionInput, IUserPermission } from "../../../types/permissions";
import PaginationComponent from "../../utils/paginationComponent";

type UserRow = IPaginatedUsers["data"][number];
const errorStyle = "rounded-xl border border-error-container bg-error-container px-4 py-3 text-body-md text-on-error-container";
const primaryStyle = "rounded-lg bg-primary px-5 py-2.5 font-medium text-on-primary shadow-sm transition-colors hover:bg-surface-tint disabled:opacity-50 disabled:cursor-not-allowed";
const inputStyle = "w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2.5 text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary";

function errorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ error?: string; errors?: Record<string, string[]> }>(error)) {
    const data = error.response?.data;
    if (data?.errors) return Object.values(data.errors).flat().join(" ");
    if (data?.error) return data.error;
  }
  return fallback;
}

function PermissionModal({ user, onClose }: { user: UserRow; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [permissions, setPermissions] = useState<IUserPermission[]>([]);
  const query = useQuery({
    queryKey: ["user-permissions", user.id],
    queryFn: () => getPermissionsForUser(user.id),
  });
  const save = useMutation({
    mutationFn: () => updatePermissionsForUser(user.id, permissions.map(({ key, granted }) => ({ key, granted }))),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["user-permissions", user.id] }),
        queryClient.invalidateQueries({ queryKey: ["me"] }),
      ]);
      onClose();
    },
  });

  useEffect(() => {
    if (query.data) setPermissions(query.data.permissions);
  }, [query.data]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !save.isPending) onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose, save.isPending]);

  return (
    <Transition show>
      <TransitionChild enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0">
        <div className="fixed inset-0 bg-on-secondary-fixed/50 z-40 backdrop-blur-[2px]" />
      </TransitionChild>
      <TransitionChild enter="ease-out duration-300" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100" leave="ease-in duration-200" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95">
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => !save.isPending && onClose()}>
          <div role="dialog" aria-modal="true" aria-labelledby="edit-permissions-title" className="w-[92%] max-w-lg bg-surface rounded-xl shadow-2xl flex flex-col overflow-hidden" onClick={event => event.stopPropagation()}>
            <header className="flex items-center justify-between px-gutter py-4 border-b border-outline-variant">
              <div><h2 id="edit-permissions-title" className="text-headline-sm text-on-surface">Edit permissions</h2><p className="text-on-surface-variant">{user.email}</p></div>
              <button type="button" onClick={onClose} disabled={save.isPending} aria-label="Close" className="p-2 rounded-full hover:bg-surface-container-high">✕</button>
            </header>
            <div className="p-gutter space-y-4 overflow-y-auto max-h-[60vh]">
              {query.isPending && <p>Loading permissions...</p>}
              {query.isError && <div role="alert" className={errorStyle}>{errorMessage(query.error, "Unable to load permissions.")}</div>}
              {save.isError && <div role="alert" className={errorStyle}>{errorMessage(save.error, "Unable to save permissions.")}</div>}
              {query.isSuccess && permissions.length === 0 && <p>No active permissions available.</p>}
              {PERMISSION_CATEGORIES.map(category => {
                const items = permissions.filter(permission => permission.category === category);
                if (!items.length) return null;
                return <section key={category}><h3 className="font-semibold capitalize text-on-surface">{category}</h3>
                  {items.map(permission => <div key={permission.key} className="flex items-center justify-between gap-4 border-b border-outline-variant py-3">
                    <span>{permission.key}</span>
                    <button type="button" role="switch" aria-label={permission.key} aria-checked={permission.granted} disabled={save.isPending}
                      className={`px-3 py-2 rounded-lg border text-label-md font-label-md transition-colors ${permission.granted ? "bg-primary-container text-on-primary-container border-primary-container" : "bg-surface-lowest text-on-surface-variant border-outline-variant hover:bg-surface-container"}`}
                      onClick={() => setPermissions(current => current.map(item => item.key === permission.key ? { ...item, granted: !item.granted } : item))}>
                      {permission.granted ? "Granted" : "Not granted"}
                    </button>
                  </div>)}
                </section>;
              })}
            </div>
            <footer className="px-gutter py-4 bg-surface-container-lowest border-t border-outline-variant flex flex-row-reverse gap-3">
              <button type="button" className={primaryStyle} disabled={!query.isSuccess || save.isPending} onClick={() => save.mutate()}>{save.isPending ? "Saving..." : "Save"}</button>
              <button type="button" className="rounded-lg border border-outline px-5 py-2.5 text-on-surface" disabled={save.isPending} onClick={onClose}>Cancel</button>
            </footer>
          </div>
        </div>
      </TransitionChild>
    </Transition>
  );
}

function CatalogSection() {
  const queryClient = useQueryClient();
  const canCreate = usePermission("create_permission");
  const canDeactivate = usePermission("deactivate_permission");
  const [form, setForm] = useState<IPermissionInput>({ key: "", name: "", category: "orders" });
  const catalog = useQuery({ queryKey: ["permission-catalog"], queryFn: listPermissionsCatalog });
  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["permission-catalog"] }),
      queryClient.invalidateQueries({ queryKey: ["me"] }),
      queryClient.invalidateQueries({ queryKey: ["user-permissions"] }),
    ]);
  };
  const create = useMutation({
    mutationFn: createPermission,
    onSuccess: async () => {
      setForm({ key: "", name: "", category: "orders" });
      await refresh();
    },
  });
  const deactivate = useMutation({ mutationFn: deactivatePermission, onSuccess: refresh });

  return (
    <section className="space-y-4">
      <header><h2 className="text-headline-sm text-on-surface">Permission catalog</h2><p className="text-body-md text-on-surface-variant">Create or deactivate permissions. New permissions must be granted manually.</p></header>
      {(catalog.isError || create.isError || deactivate.isError) && <div role="alert" className={errorStyle}>{errorMessage(catalog.error || create.error || deactivate.error, "Unable to update the permission catalog.")}</div>}
      {canCreate && <form className="grid gap-3 md:grid-cols-4" onSubmit={event => { event.preventDefault(); create.mutate(form); }}>
        <label className="text-on-surface-variant">Key<input className={inputStyle} value={form.key} required pattern="[a-z][a-z0-9_]*" onChange={event => setForm(current => ({ ...current, key: event.target.value }))} /></label>
        <label className="text-on-surface-variant">Name<input className={inputStyle} value={form.name} required onChange={event => setForm(current => ({ ...current, name: event.target.value }))} /></label>
        <label className="text-on-surface-variant">Category<select className={inputStyle} value={form.category} onChange={event => {
          const category = PERMISSION_CATEGORIES.find(item => item === event.target.value);
          if (category) setForm(current => ({ ...current, category }));
        }}>{PERMISSION_CATEGORIES.map(category => <option key={category} value={category}>{category}</option>)}</select></label>
        <button type="submit" className={`${primaryStyle} self-end`} disabled={create.isPending}>{create.isPending ? "Creating..." : "Create"}</button>
      </form>}
      <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest">
        <table className="w-full text-left border-collapse">
          <thead><tr className="border-b border-outline-variant bg-surface">{["Key", "Name", "Category", "Actions"].map(label => <th key={label} scope="col" className="py-4 px-6 text-table-header font-table-header text-on-surface-variant uppercase tracking-wider">{label}</th>)}</tr></thead>
          <tbody>
            {catalog.isPending && <tr><td colSpan={4} className="px-6 py-4">Loading catalog...</td></tr>}
            {catalog.isSuccess && catalog.data.length === 0 && <tr><td colSpan={4} className="px-6 py-4">No active permissions.</td></tr>}
            {catalog.data?.map(permission => <tr key={permission.key} className="border-b border-outline-variant">
              <td className="px-6 py-4">{permission.key}</td><td className="px-6 py-4">{permission.name}</td><td className="px-6 py-4">{permission.category}</td>
              <td className="px-6 py-4">{canDeactivate && <button type="button" disabled={deactivate.isPending} className="text-error underline disabled:opacity-50" onClick={() => {
                if (window.confirm(`Deactivate ${permission.key}?`)) deactivate.mutate(permission.key);
              }}>Deactivate</button>}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function ManageUsersPage() {
  const { data: me } = useMe();
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const { currentPage, pages, links, totalEntries, searchString, setPagination, getPageTarget, getLinkTarget } = usePagination({ resourcePath: "permissions/users" });
  const users = useQuery({ queryKey: ["permission-users", searchString], queryFn: () => listPermissionUsers(searchString) });

  useEffect(() => {
    if (users.data) setPagination(users.data);
  }, [users.data, setPagination]);

  return (
    <main className="w-full min-w-0 space-y-6">
      <header><h1 className="text-headline-md text-on-surface">Manage user permissions</h1><p className="mt-1 text-body-md text-on-surface-variant">Review users and manage their action permissions.</p></header>
      {users.isError && <div role="alert" className={errorStyle}>{errorMessage(users.error, "Unable to load users.")}</div>}
      <section className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
        <div className="overflow-x-auto"><table className="w-full text-left border-collapse">
          <thead><tr className="border-b border-outline-variant bg-surface">{["Email", "Role", "Actions"].map(label => <th key={label} scope="col" className="py-4 px-6 text-table-header font-table-header text-on-surface-variant uppercase tracking-wider">{label}</th>)}</tr></thead>
          <tbody>
            {users.isPending && <tr><td colSpan={3} className="px-6 py-4">Loading users...</td></tr>}
            {users.isSuccess && users.data.data.length === 0 && <tr><td colSpan={3} className="px-6 py-4">No users found.</td></tr>}
            {users.data?.data.map(user => <tr key={user.id} className="border-b border-outline-variant"><td className="px-6 py-4">{user.email}</td><td className="px-6 py-4">{user.role}</td><td className="px-6 py-4">
              {(me?.role === "super_admin" || (me?.role === "admin" && user.role === "user" && me.email !== user.email)) && <button type="button" className={primaryStyle} onClick={() => setSelectedUser(user)}>Edit permissions</button>}
            </td></tr>)}
          </tbody>
        </table></div>
        <PaginationComponent currentPage={currentPage} pages={pages} links={links} totalEntries={totalEntries} currentItems={users.data?.data.length} isLoading={users.isFetching} getPageTarget={getPageTarget} getLinkTarget={getLinkTarget} />
      </section>
      {me?.role === "super_admin" && <CatalogSection />}
      {selectedUser && <PermissionModal key={selectedUser.id} user={selectedUser} onClose={() => setSelectedUser(null)} />}
    </main>
  );
}
