import { useEffect, useState } from "react";
import axios from "axios";
import { ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import { useNavigate } from "react-router";
import { useLoadingLabel } from "../../../hooks/useLoadingLabel";
import { usePagination } from "../../../hooks/usePagination";
import api from "../../../services/api";
import type { ILinks } from "../../../types/common";
import PaginationComponent from "../../utils/paginationComponent";
import MovementRow from "./MovementRow";
import { movementLabel, type Movement } from "./types";
import { categoryFilterTarget } from "./categoryFilter";

interface MovementsResponse {
  data: Movement[];
  pages: number[];
  links: ILinks;
  total: number;
  categories: string[];
}

export default function MovementsTable() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState("");
  const loadingLabel = useLoadingLabel("Loading", isLoading);
  const exportingLabel = useLoadingLabel("Exporting", isExporting);
  const navigate = useNavigate();
  const { currentPage, pages, links, searchParams, searchString, setPagination, getPageTarget, getLinkTarget, totalEntries } =
    usePagination({ resourcePath: "movements" });

  useEffect(() => {
    let active = true;
    async function fetchMovements() {
      setIsLoading(true);
      try {
        const response = await api.get<MovementsResponse>(`/movements${searchString ? `?${searchString}` : ""}`);
        if (!active) return;
        setMovements(response.data.data);
        setCategories(response.data.categories);
        setPagination({ pages: response.data.pages, links: response.data.links, total: response.data.total });
        setError("");
      } catch (requestError: unknown) {
        const message = axios.isAxiosError<{ error?: string }>(requestError) ? requestError.response?.data?.error : undefined;
        if (active) setError(message || "Unable to load movements.");
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void fetchMovements();
    return () => { active = false; };
  }, [searchString, setPagination]);

  async function handleExport() {
    setIsExporting(true);
    try {
      const params = new URLSearchParams(searchString);
      params.delete("page[page]");
      params.delete("limit");
      params.set("export", "excel");
      const response = await api.get<Blob>(`/movements?${params.toString()}`, { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "movements.xlsx";
      link.click();
      URL.revokeObjectURL(url);
      setError("");
    } catch {
      setError("Unable to export movements.");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <main className="w-full min-w-0 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-md text-on-surface">Movements</h1>
          <p className="mt-1 text-body-md font-body-md text-on-surface-variant">Payments, additional incomes, and expenses, newest first.</p>
        </div>
        <button type="button" onClick={handleExport} disabled={isExporting} className="border border-outline text-on-surface font-bold py-2 px-6 rounded-lg flex items-center gap-2 hover:bg-surface-container-low transition-colors disabled:cursor-not-allowed disabled:opacity-50">
          <ArrowDownTrayIcon className="h-5 w-5" />
          {isExporting ? exportingLabel : "Export Excel"}
        </button>
      </header>
      {error && <div role="alert" className="rounded-xl border border-error-container bg-error-container px-4 py-3 text-body-md text-on-error-container">{error}</div>}
      <div className="flex flex-wrap items-end gap-stack-sm">
        <div className="w-full md:w-64">
          <label htmlFor="movements-category" className="block text-label-md font-label-md text-on-surface-variant">Category</label>
          <select
            id="movements-category"
            value={searchParams.get("category") || ""}
            onChange={event => navigate(categoryFilterTarget(searchParams, event.target.value), { replace: true })}
            className="mt-1 min-h-10 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md font-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary [&>option]:bg-surface-container-lowest [&>option]:text-on-surface"
          >
            <option value="">All categories</option>
            <option value="mensualidad">Mensualidad</option>
            {categories.map(category => <option key={category} value={category}>{movementLabel(category)}</option>)}
          </select>
        </div>
      </div>
      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface">
                {["Date", "Type", "Description", "Category", "Payment Method", "Amount"].map(heading => (
                  <th key={heading} scope="col" className={`py-4 px-6 text-table-header font-table-header text-on-surface-variant uppercase tracking-wider${heading === "Amount" ? " text-right" : ""}`}>{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody className={isLoading ? "opacity-50 pointer-events-none" : "text-body-md font-body-md"}>
              {isLoading && movements.length === 0 ? (
                <tr><td colSpan={8} className="py-10 px-6 text-center text-on-surface-variant">{loadingLabel}</td></tr>
              ) : movements.length === 0 ? (
                <tr><td colSpan={8} className="py-10 px-6 text-center text-on-surface-variant">No movements found.</td></tr>
              ) : (
                movements.map(movement => <MovementRow key={`${movement.type}_${movement.id}`} movement={movement} />)
              )}
            </tbody>
          </table>
        </div>
        <PaginationComponent currentPage={currentPage} pages={pages} links={links} isLoading={isLoading} currentItems={movements.length} getPageTarget={getPageTarget} getLinkTarget={getLinkTarget} totalEntries={totalEntries} />
      </section>
    </main>
  );
}
