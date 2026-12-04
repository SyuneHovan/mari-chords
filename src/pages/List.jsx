import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { HeartIcon, PlusIcon, SearchIcon, SongThumb } from "../components/icons";
import { Loader } from "../components/Loader";
import { GuitarLine, LeafBranch, Petals, Spiral } from "../components/ornaments";
import { readRecent, useFavourites } from "../hooks/useLocal";

const norm = (s = "") => s.toLocaleLowerCase();

export const List = () => {
  const [songs, setSongs] = useState(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(() => sessionStorage.getItem("kitar-filter") || "");
  const [favs, toggleFav] = useFavourites();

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

  useEffect(() => sessionStorage.setItem("kitar-filter", filter), [filter]);

  // Filters: favourites, then kinds (arm, rus, pop…), then authors.
  const chips = useMemo(() => {
    const list = songs || [];
    const kinds = [...new Set(list.map((s) => s.category).filter(Boolean))];
    const authors = [...new Set(list.map((s) => s.author).filter(Boolean))];
    return [
      ...kinds.map((k) => ({ id: "c:" + k, label: k })),
      ...authors.map((a) => ({ id: "a:" + a, label: a })),
    ];
  }, [songs]);

  const shown = useMemo(() => {
    const q = norm(query.trim());
    return (songs || []).filter((s) => {
      if (filter === "fav" && !favs.includes(s.id)) return false;
      if (filter.startsWith("c:") && s.category !== filter.slice(2)) return false;
      if (filter.startsWith("a:") && s.author !== filter.slice(2)) return false;
      return !q || norm(`${s.name} ${s.author || ""}`).includes(q);
    });
  }, [songs, query, filter, favs]);

  // The song page steps through the songs in this order (◀ ▶).
  useEffect(() => {
    if (songs) sessionStorage.setItem("kitar-order", JSON.stringify(shown.map((s) => s.id)));
  }, [songs, shown]);

  const recent = useMemo(() => {
    if (!songs) return [];
    const byId = new Map(songs.map((s) => [s.id, s]));
    return readRecent().map((r) => byId.get(r.id)).filter(Boolean).slice(0, 4);
  }, [songs]);

  const pick = (id) => setFilter(filter === id ? "" : id);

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
        </div>
        <label className="search">
          <SearchIcon />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Երգ կամ հեղինակ…" aria-label="Որոնել" />
          {query && <button className="search-clear" onClick={() => setQuery("")} aria-label="Մաքրել">×</button>}
        </label>
        <div className="chips">
          <button style={{ "--i": 0 }} className={`chip ${filter === "" ? "on" : ""}`} onClick={() => setFilter("")}>Բոլորը</button>
          <button style={{ "--i": 1 }} className={`chip chip-dark ${filter === "fav" ? "on" : ""}`} onClick={() => pick("fav")}>
            <HeartIcon on size={14} /> Սիրելի
          </button>
          {chips.map((c, i) => (
            <button key={c.id} style={{ "--i": Math.min(i + 2, 10) }} className={`chip ${filter === c.id ? "on" : ""}`} onClick={() => pick(c.id)}>{c.label}</button>
          ))}
        </div>
      </header>

      {recent.length > 0 && !query && !filter && (
        <section className="recent">
          <p className="caps with-spiral"><Spiral width={18} />Վերջերս բացուած</p>
          <div className="recent-row">
            {recent.map((s) => (
              <Link key={s.id} to={`/song/${s.id}`} className="recent-card" style={{ "--i": recent.indexOf(s) }}>
                <b>{s.name}</b>
                <span>{[s.key, s.author].filter(Boolean).join(" · ")}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {!songs && <Loader />}
      {songs && shown.length === 0 && (
        <div className="empty">
          <GuitarLine className="empty-guitar" width={12} />
          <p>{filter === "fav" ? "Սիրելի երգեր դեռ չկան․ սեղմիր սրտիկին" : "Այդպիսի երգ չգտնուեց"}</p>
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

      <svg className="corner-wave" viewBox="0 0 566 373" aria-hidden="true">
        <path d="M0 1C73.7 -1 213 6.5 338 135C421 218 473 306.5 568 372.5H0V1Z" />
      </svg>
      <LeafBranch className="list-leaf" />
      <Link to="/AddSong" className="add-button" aria-label="Նոր երգ"><PlusIcon /></Link>
    </div>
  );
};
