import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { usePermission, usePermissionsByCategory } from "./usePermission";

function DisplayPermission({ permission }: { permission: string }) {
  return <span>{usePermission(permission) ? "allowed" : "denied"}</span>;
}

function Groups() {
  const groups = usePermissionsByCategory();
  return <span>{JSON.stringify(groups)}</span>;
}

describe("permission hooks", () => {
  it("denies missing cache, missing keys, and ungranted keys", () => {
    const client = new QueryClient();
    const render = (permission: string) => renderToStaticMarkup(<QueryClientProvider client={client}><DisplayPermission permission={permission} /></QueryClientProvider>);
    expect(render("create_order")).toContain("denied");
    client.setQueryData(["me"], { email: "test@example.com", role: "user", permissions: [{ key: "create_order", category: "orders", granted: false }] });
    expect(render("create_order")).toContain("denied");
    expect(render("other")).toContain("denied");
    client.setQueryData(["me"], { email: "test@example.com", role: "user", permissions: [{ key: "create_order", category: "orders", granted: true }] });
    expect(render("create_order")).toContain("allowed");
  });

  it("groups cached permissions by category", () => {
    const client = new QueryClient();
    client.setQueryData(["me"], { email: "test@example.com", role: "user", permissions: [{ key: "create_order", category: "orders", granted: true }] });
    const html = renderToStaticMarkup(<QueryClientProvider client={client}><Groups /></QueryClientProvider>);
    expect(html).toContain("&quot;category&quot;:&quot;orders&quot;");
    expect(html).toContain("&quot;key&quot;:&quot;create_order&quot;");
  });
});
