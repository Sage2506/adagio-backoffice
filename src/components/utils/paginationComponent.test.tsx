import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import PaginationComponent from "./paginationComponent";

describe("PaginationComponent", () => {
  it("renders Pagy gaps without making them page links", () => {
    const html = renderToStaticMarkup(<MemoryRouter><PaginationComponent
      currentPage={1}
      pages={[1, "gap", 10]}
      isLoading={false}
      getPageTarget={page => `?page=${page}`}
      getLinkTarget={link => link}
    /></MemoryRouter>);
    expect(html).toContain('aria-label="Skipped pages"');
    expect(html).toContain("page=10");
    expect(html).not.toContain("page=gap");
  });
});
