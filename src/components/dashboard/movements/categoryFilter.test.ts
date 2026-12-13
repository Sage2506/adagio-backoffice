import { describe, expect, it } from "vitest";
import { categoryFilterTarget } from "./categoryFilter";

describe("categoryFilterTarget", () => {
  it("sets the category, resets the page, and preserves other parameters", () => {
    const params = new URLSearchParams("page%5Bpage%5D=4&limit=10");
    const target = new URLSearchParams(categoryFilterTarget(params, "mensualidad").slice(1));
    expect(target.get("category")).toBe("mensualidad");
    expect(target.has("page[page]")).toBe(false);
    expect(target.get("limit")).toBe("10");
    expect(params.get("page[page]")).toBe("4");
  });

  it("removes the category when all categories are selected", () => {
    const target = new URLSearchParams(categoryFilterTarget(new URLSearchParams("category=rent&page%5Bpage%5D=2"), "").slice(1));
    expect(target.has("category")).toBe(false);
    expect(target.has("page[page]")).toBe(false);
  });
});
