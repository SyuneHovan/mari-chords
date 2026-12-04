import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { BackIcon, SearchIcon } from "../components/icons";
import { Loader } from "../components/Loader";
import { Spiral } from "../components/ornaments";
import { useBack } from "../hooks/useBack";
import { adminFetch } from "../lib/adminFetch";
import { catName, splitCats } from "../lib/categories";

const norm = (s = "") => s.toLocaleLowerCase();

// One category, all songs: tap songs to put them in or take them out, then save once.
export const CategorySongs = () => {
  const { name: raw } = useParams();
  const name = decodeURIComponent(raw || "");
  const goBack = useBack("/categories");
  const navigate = useNavigate();
  const [songs, setSongs] = useState(null);
  const [picked, setPicked] = useState(new Set()); // songs that will have the category
  const [query, setQuery] = useState("");
  const [author, setAuthor] = useState("");
  const [onlyPicked, setOnlyPicked] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/songs")
      .then((r) => r.json())
      .then((list) => {
        const data = Array.isArray(list) ? list : [];
        setSongs(data);
        setPicked(new Set(data.filter((s) => splitCats(s.category).includes(name)).map((s) => s.id)));
      })
      .catch(() => setSongs([]));
  }, [name]);

  const had = useMemo(() => new Set((songs || []).filter((s) => splitCats(s.category).includes(name)).map((s) => s.id)), [songs, name]);
  const add = [...picked].filter((id) => !had.has(id));
  const remove = [...had].filter((id) => !picked.has(id));
  const changes = add.length + remove.length;

  const authors = useMemo(() => {
    const count = new Map();
    (songs || []).forEach((s) => s.author && count.set(s.author, (count.get(s.author) || 0) + 1));
    return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [songs]);

  const shown = useMemo(() => {
    const q = norm(query.trim());
    return (songs || []).filter(
      (s) => (!author || s.author === author) && (!onlyPicked || picked.has(s.id)) && (!q || norm(`${s.name} ${s.author || ""}`).includes(q))
    );
  }, [songs, query, author, onlyPicked, picked]);
  const allShownPicked = shown.length > 0 && shown.every((s) => picked.has(s.id));

  const toggle = (id) =>
    setPicked((p) => {
      const next = new Set(p);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  const toggleShown = () =>
    setPicked((p) => {
      const next = new Set(p);
      shown.forEach((s) => (allShownPicked ? next.delete(s.id) : next.add(s.id)));
      return next;
    });

  const save = async () => {
    setBusy(true);
    try {
      const res = await adminFetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, add, remove }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(`${data.error || "Սխալ"} (${res.status})`);
      toast.success(`«${catName(name)}»․ պահպանուեց ${data.changed} երգում`);
      navigate("/categories", { replace: true });
    } catch (e) {
      if (e.message !== "Չեղարկուեց") toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="screen edit-screen assign-screen">
      <svg className="edit-wave" viewBox="0 0 220 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0H222C200 40 170 70 130 88C80 110 40 116 0 120Z" />
      </svg>
      <div className="top-bar">
        <button className="icon-btn" onClick={goBack} aria-label="Ետ"><BackIcon /></button>
        <button className="save-btn" onClick={save} disabled={busy || !changes}>
          {busy ? "Պահպանուում է…" : changes ? `Պահպանել (${changes})` : "Պահպանել"}
        </button>
      </div>

      <div className="edit-body">
        <h1 className="page-title with-spiral"><Spiral width={14} />{catName(name)}</h1>
        <p className="hint">Սեղմիր երգերին, որ նշես կամ հանես։ Նշուած է {picked.size} երգ։</p>

        <label className="search">
          <SearchIcon />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Երգ կամ հեղինակ…" aria-label="Որոնել" />
          {query && <button className="search-clear" onClick={() => setQuery("")} aria-label="Մաքրել">×</button>}
        </label>

        <div className="chips">
          <button className={`chip ${onlyPicked ? "on" : ""}`} onClick={() => setOnlyPicked(!onlyPicked)} aria-pressed={onlyPicked}>
            Միայն նշուածները
          </button>
          {authors.map(([a, n]) => (
            <button key={a} className={`author-chip ${author === a ? "on" : ""}`} onClick={() => setAuthor(author === a ? "" : a)} aria-pressed={author === a}>
              <span className="author-initial">{[...a][0]}</span>{a}<small>{n}</small>
            </button>
          ))}
        </div>

        {!songs && <Loader />}
        {songs && shown.length > 0 && (
          <button className="link-btn" onClick={toggleShown}>
            {allShownPicked ? `Հանել ցուցադրուած ${shown.length} երգը` : `Նշել ցուցադրուած ${shown.length} երգը`}
          </button>
        )}

        <ul className="pick-list">
          {shown.map((s) => {
            const on = picked.has(s.id);
            const changed = on !== had.has(s.id);
            return (
              <li key={s.id}>
                <button className={`pick-row ${on ? "on" : ""} ${changed ? "changed" : ""}`} onClick={() => toggle(s.id)} aria-pressed={on}>
                  <span className="pick-box" aria-hidden="true">{on ? "✓" : ""}</span>
                  <span className="pick-text">
                    <span className="pick-name">{s.name}</span>
                    <span className="pick-author">{s.author || "—"}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
