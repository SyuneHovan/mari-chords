// Tidies a song copied from a chords website: drops the site's buttons and links,
// and reads the name and author from a header like "Бонд с кнопкой - Сидр, аккорды".

const JUNK = [
  /^(авто)?прокрутка$/i,
  /^тональность:?$/i,
  /^шрифт$/i,
  /^форматирование$/i,
  /^скачать( в .*)?$/i,
  /^наша группа в .*$/i,
  /^подписывайтесь( в)?$/i,
  /^(telegram|google play|app store|youtube|vk|вконтакте)$/i,
  /^(показать|скрыть|печать|поделиться|аппликатуры|аккорды|видео)( .*)?$/i,
  /^(transpose|font|auto ?scroll|print|share|download.*|chords?|tabs?)$/i,
  /^[-+−]?\d+$/, // a lone number: the site's key or font setting
];

// "Artist - Song, аккорды" / "Song - Artist chords" style headers.
const HEADER = /^(.+?)\s+[-–—]\s+(.+?)(?:,?\s*(аккорды|аккорды и текст|chords|ակորդներ))\s*$/i;

export function cleanPastedSong(raw = "") {
  const lines = raw.replace(/\r/g, "").replace(/ /g, " ").split("\n");
  let header = null;
  const kept = [];
  for (const line of lines) {
    const t = line.trim();
    if (!header && !kept.some((l) => l.trim()) && HEADER.test(t)) {
      const m = HEADER.exec(t);
      header = { author: m[1].trim(), name: m[2].trim() };
      continue;
    }
    if (t && JUNK.some((re) => re.test(t))) continue;
    kept.push(line.replace(/\s+$/, ""));
  }
  // At most one blank line in a row, none at the ends.
  const text = kept
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/^\s*\n+|\n+\s*$/g, "");
  return { text, ...(header || {}) };
}
