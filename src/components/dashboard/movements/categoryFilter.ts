export function categoryFilterTarget(searchParams: URLSearchParams, category: string): string {
  const params = new URLSearchParams(searchParams);
  if (category) {
    params.set("category", category);
  } else {
    params.delete("category");
  }
  params.delete("page[page]");
  return `?${params.toString()}`;
}
