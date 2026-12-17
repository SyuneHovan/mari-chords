import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { HeartIcon, PlusIcon, SearchIcon, SongThumb, TelegramIcon } from "../components/icons";
import { TELEGRAM_GROUP } from "../lib/links";
import { Loader } from "../components/Loader";
import { GuitarLine, LeafBranch, Petals, Spiral } from "../components/ornaments";
import { useFavourites } from "../hooks/useLocal";
import { useAdmin } from "../hooks/useAdmin";
import { catName, splitCats } from "../lib/categories";
import { bySongOrder } from "../lib/order";

const norm = (s = "") => s.toLocaleLowerCase();


function readFilters() {
  try {
    const f = JSON.parse(sessionStorage.getItem("kitar-filters"));
    return { kind: f?.kind || "", fav: Boolean(f?.fav), author: f?.author || "" };
  } catch {
    return { kind: "", fav: false, author: "" };
  }
}

export const List = () => {
  const [songs, setSongs] = useState(null);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(readFilters);
  const { kind, fav, author } = filters;
  const any = kind || fav || author;
  const set = (patch) => setFilters((f) => ({ ...f, ...patch }));
  const [favs, toggleFav] = useFavourites();
  const admin = useAdmin();

  useEffect(() => {
    fetch("/api/songs")
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(`${data.error || "Սխալ"} (${res.status})`);
        setSongs(data);
      })
      .catch((error) => {
        setSongs([]);
        toast.error("Երգերը չբեռնուեցին․ " + error.message);
      });
  }, []);

  useEffect(() => {
    sessionStorage.setItem("kitar-filters", JSON.stringify(filters));
  }, [filters]);

  // Kinds (language) and favourites narrow the list first; the author row shows
  // only the authors left, with how many songs each has.
  const kinds = useMemo(() => {
    const count = new Map();
    (songs || []).forEach((s) => splitCats(s.category).forEach((c) => count.set(c, (count.get(c) || 0) + 1)));
    return [...count.keys()].sort((a, b) => count.get(b) - count.get(a));
  }, [songs]);
  const byKind = useMemo(
    () => (songs || []).filter((s) => (!kind || splitCats(s.category).includes(kind)) && (!fav || favs.includes(s.id))),
    [songs, kind, fav, favs]
  );
  const authors = useMemo(() => {
    const count = new Map();
    byKind.forEach((s) => s.author && count.set(s.author, (count.get(s.author) || 0) + 1));
    const list = [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    if (author && !count.has(author)) list.unshift([author, 0]);
    return list;
  }, [byKind, author]);

  const shown = useMemo(() => {
    const q = norm(query.trim());
    return byKind
      .filter((s) => (!author || s.author === author) && (!q || norm(`${s.name} ${s.author || ""}`).includes(q)))
      .sort(bySongOrder);
  }, [byKind, query, author]);

  // The song page steps through the songs in this order (◀ ▶).
  useEffect(() => {
    if (songs) sessionStorage.setItem("kitar-order", JSON.stringify(shown.map((s) => s.id)));
  }, [songs, shown]);



  return (
    <div className="screen list-screen">
      <svg className="list-blob" viewBox="0 0 390 170" preserveAspectRatio="none" aria-hidden="true">
        <path d="M60 0H390V150C330 170 300 110 230 95C150 78 120 40 60 0Z" />
      </svg>
      <Petals className="list-petals" />

      <header className="list-head">
        <div className="list-title">
          <div>
            <h1 className="logo">Կիթառյօք<span className="logo-deg"><span className="sr">°</span><Spiral color="#242424" width={16} /></span></h1>
            <p className="tagline">երգեր եւ ակորդներ{songs ? ` · ${songs.length}` : ""}</p>
          </div>
          <a className="tg-button" href={TELEGRAM_GROUP} target="_blank" rel="noopener noreferrer" aria-label="Կիթառյօք° խումբը Telegram-ում">
            <TelegramIcon />
          </a>
        </div>
        <label className="search">
          <SearchIcon />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Երգ կամ հեղինակ…" aria-label="Որոնել" />
          {query && <button className="search-clear" onClick={() => setQuery("")} aria-label="Մաքրել">×</button>}
        </label>
        <div className="filters">
          <div className="chips" role="group" aria-label="Տեսակ">
            <button style={{ "--i": 0 }} className={`chip ${!kind && !fav ? "on" : ""}`} onClick={() => set({ kind: "", fav: false })}>Բոլորը</button>
            <button style={{ "--i": 1 }} className={`chip chip-dark ${fav ? "on" : ""}`} onClick={() => set({ fav: !fav })} aria-pressed={fav}>
              <HeartIcon on size={14} /> Սիրելի
            </button>
            {kinds.map((k, i) => (
              <button key={k} style={{ "--i": Math.min(i + 2, 10) }} className={`chip ${kind === k ? "on" : ""}`} onClick={() => set({ kind: kind === k ? "" : k })}>
                {catName(k)}
              </button>
            ))}
            {admin && <Link to="/categories" className="chip chip-dashed chip-edit" style={{ "--i": Math.min(kinds.length + 2, 10) }} aria-label="Խմբագրել կատեգորիաները">✎</Link>}
          </div>
          {authors.length > 0 && (
            <div className="author-filter">
              <p className="caps with-spiral">
                <Spiral width={18} />Հեղինակներ
                {author && <button className="clear-author" onClick={() => set({ author: "" })}>բոլորը ×</button>}
              </p>
              <div className="chips authors" role="group" aria-label="Հեղինակ">
                {authors.map(([a, n], i) => (
                  <button key={a} style={{ "--i": Math.min(i, 10) }} className={`author-chip ${author === a ? "on" : ""}`}
                    onClick={() => set({ author: author === a ? "" : a })} aria-pressed={author === a}>
                    <span className="author-initial">{[...a][0]}</span>
                    {a}
                    {n > 0 && <small>{n}</small>}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </header>


      {!songs && <Loader />}
      {songs && shown.length === 0 && (
        <div className="empty">
          <GuitarLine className="empty-guitar" width={12} />
          <p>{fav && !byKind.length ? "Սիրելի երգեր դեռ չկան․ սեղմիր սրտիկին" : "Այդպիսի երգ չգտնուեց"}</p>
        </div>
      )}

      <Spiral className="bg-spiral bg-spiral-1" width={6} />
      <Spiral className="bg-spiral bg-spiral-2" width={8} />
      <ul className="songs">
        {shown.map((s, i) => (
          <li key={s.id} style={{ "--i": Math.min(i, 10) }}>
            <Link to={`/song/${s.id}`} className="song-row">
              <SongThumb size={50} />
              <span className="song-text">
                <span className="song-name">{s.name}</span>
                <span className="song-author">{s.author}</span>
              </span>
              {s.key && <span className="key">{s.key}</span>}
            </Link>
            <button className="heart" onClick={() => toggleFav(s.id)} aria-label={favs.includes(s.id) ? "Հանել սիրելիներից" : "Սիրելի"} aria-pressed={favs.includes(s.id)}>
              <HeartIcon on={favs.includes(s.id)} />
            </button>
          </li>
        ))}
      </ul>

      {songs && (
        <a className="tg-card" href={TELEGRAM_GROUP} target="_blank" rel="noopener noreferrer">
          <Spiral className="tg-card-spiral" width={10} />
          <span className="tg-card-icon"><TelegramIcon size={26} /></span>
          <span className="tg-card-text">
            <b>Կիթառյօք° խումբը Telegram-ում</b>
            <small>Նոր երգեր, ակորդներ, հարցեր եւ հանդիպումներ։ Խմբում գրուած երգերը յայտնուում են այստեղ։</small>
          </span>
          <span className="tg-card-go">Միանալ ›</span>
        </a>
      )}

      <svg className="corner-wave" viewBox="0 0 566 373" aria-hidden="true">
        <path d="M0 1C73.7 -1 213 6.5 338 135C421 218 473 306.5 568 372.5V390H0V1Z" />
      </svg>
      <LeafBranch className="list-leaf" />
      {admin && <Link to="/AddSong" className="add-button" aria-label="Նոր երգ"><PlusIcon /></Link>}
    </div>
  );
};
