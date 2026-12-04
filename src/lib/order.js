// The list's order: most opened songs first; then Armenian names in Armenian
// alphabetical order, then the rest alphabetically.
const ARMENIAN = /^[^\p{L}]*[Ա-և]/u;

export function bySongOrder(a, b) {
  const v = (b.views || 0) - (a.views || 0);
  if (v) return v;
  const ha = ARMENIAN.test(a.name || "");
  const hb = ARMENIAN.test(b.name || "");
  if (ha !== hb) return ha ? -1 : 1;
  return (a.name || "").localeCompare(b.name || "", ha ? "hy" : undefined, { sensitivity: "base" });
}
