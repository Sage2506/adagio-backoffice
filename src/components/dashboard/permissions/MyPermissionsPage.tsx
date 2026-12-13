import { usePermissionsByCategory } from "../../../hooks/usePermission";
import { useMe } from "../../../services/permissions";
import { LoadingStage } from "../../utils/loadingBoundary";

export default function MyPermissionsPage() {
  const { isPending, isError } = useMe();
  const categories = usePermissionsByCategory();

  return (
    <main className="w-full min-w-0 space-y-6">
      <header>
        <h1 className="text-headline-md text-on-surface">My permissions</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">View the actions available to your account.</p>
      </header>
      {isPending ? <LoadingStage message="Loading permissions..." /> : isError ? (
        <div role="alert" className="rounded-xl border border-error-container bg-error-container px-4 py-3 text-body-md text-on-error-container">Unable to load permissions.</div>
      ) : categories.every(group => group.permissions.length === 0) ? (
        <p className="text-on-surface-variant">No permissions available.</p>
      ) : categories.filter(group => group.permissions.length > 0).map(group => (
        <section key={group.category} className="rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
          <h2 className="px-6 py-4 text-headline-sm capitalize text-on-surface">{group.category}</h2>
          <table className="w-full text-left border-collapse">
            <thead><tr className="border-b border-outline-variant bg-surface">
              <th scope="col" className="py-4 px-6 text-table-header font-table-header text-on-surface-variant uppercase tracking-wider">Permission</th>
              <th scope="col" className="py-4 px-6 text-table-header font-table-header text-on-surface-variant uppercase tracking-wider">Granted</th>
            </tr></thead>
            <tbody>{group.permissions.map(permission => <tr key={permission.key} className="border-b border-outline-variant">
              <td className="px-6 py-4">{permission.key}</td>
              <td className="px-6 py-4"><span aria-label={permission.granted ? "Granted" : "Not granted"} className="text-on-surface-variant">{permission.granted ? "✓" : "✗"}</span></td>
            </tr>)}</tbody>
          </table>
        </section>
      ))}
    </main>
  );
}
