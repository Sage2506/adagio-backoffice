import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import MovementsTable from "./MovementsTable";

describe("MovementsTable category filter", () => {
  it("shows the Mensualidad selection from the URL", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/dashboard/movements?category=mensualidad"]}>
        <MovementsTable />
      </MemoryRouter>,
    );
    expect(html).toContain('for="movements-category"');
    expect(html).toContain("bg-surface-container-lowest");
    expect(html).toContain("[&amp;&gt;option]:bg-surface-container-lowest");
    expect(html).toContain("[&amp;&gt;option]:text-on-surface");
    expect(html).toContain("All categories");
    expect(html).toContain('<option value="mensualidad" selected="">Mensualidad</option>');
  });
});
