// The list's order: by how often each song is opened, most first.
// Songs opened equally often keep a steady alphabetical order.
export function bySongOrder(a, b) {
  return (b.views || 0) - (a.views || 0) || (a.name || "").localeCompare(b.name || "", undefined, { sensitivity: "base" });
}
