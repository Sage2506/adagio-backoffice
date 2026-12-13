import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import MovementRow from "./MovementRow";
import type { Movement } from "./types";

const movement: Movement = {
  id: 1,
  type: "payment",
  date: "2030-01-03",
  description: null,
  category: null,
  payment_method: "transfer",
  amount: "75.00",
  reference: "PAY-1",
  student_name: "Test Student",
};

describe("MovementRow", () => {
  it("renders payment details as an inflow", () => {
    const html = renderToStaticMarkup(<table><tbody><MovementRow movement={movement} /></tbody></table>);
    expect(html).toContain("Test Student");
    expect(html).toContain("PAY-1");
    expect(html).toContain("Transfer");
    expect(html).toContain("$75.00");
  });

  it("renders expenses as outflows and labels their category", () => {
    const html = renderToStaticMarkup(<table><tbody><MovementRow movement={{ ...movement, type: "expense", category: "inventory_purchases", amount: "12.50" }} /></tbody></table>);
    expect(html).toContain("Expense");
    expect(html).toContain("Inventory Purchases");
    expect(html).toContain("-$12.50");
  });
});
