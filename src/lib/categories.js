// A song can have several categories. They are kept in one text field,
// separated by commas ("arm, Ազգային"), so older songs with one category still work.

export const splitCats = (value = "") => [
  ...new Set(
    String(value || "")
      .split(/\s*[,;]\s*/)
      .map((c) => c.trim())
      .filter(Boolean)
  ),
];

export const joinCats = (list = []) => splitCats(list.join(",")).join(", ");

// Short codes shown in words.
const NAMES = { arm: "Հայերէն", rus: "Ռուսերէն", pop: "Փոփ", eng: "Անգլերէն" };
export const catName = (c) => NAMES[c] || c;
