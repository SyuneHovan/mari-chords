import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Input, Modal } from "antd";
import { toast } from "react-toastify";
import { BackIcon } from "../components/icons";
import { Loader } from "../components/Loader";
import { cleanPastedSong } from "../lib/cleanPaste";
import { LeafBranch, Petals, Spiral } from "../components/ornaments";
import { useBack } from "../hooks/useBack";
import { adminFetch } from "../lib/adminFetch";
import { catName, joinCats, splitCats } from "../lib/categories";
import { chordsInSong, isChord, joinChord, parseSongText, songToText, splitChord } from "../lib/chords";

const ROOTS = ["C", "D", "E", "F", "G", "A", "B"];
const MODS = ["#", "b", "m", "7", "maj7", "sus4", "/"];

const EXAMPLE = `Am            C
They say home is where the heart is

կամ՝  [Am]They say [C]home is…`;

async function readJson(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${data.error || "Սխալ"} (${res.status})`);
  return data;
}

export const AddSong = () => {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const goBack = useBack();

  const [loaded, setLoaded] = useState(!editing);
  const [name, setName] = useState("");
  const [author, setAuthor] = useState("");
  const [cats, setCats] = useState([]); // several categories per song
  const [mode, setMode] = useState(editing ? "chords" : "text");
  const [text, setText] = useState("");
  const [lines, setLines] = useState([]);
  const [active, setActive] = useState(null); // { l, i, c }: word and which of its chords
  const [slash, setSlash] = useState(false); // next note goes after "/"
  const [all, setAll] = useState([]);
  const [busy, setBusy] = useState(false);
  const [newKind, setNewKind] = useState(null);
  const [jsonOpen, setJsonOpen] = useState(false);
  const [json, setJson] = useState("");

  useEffect(() => {
    fetch("/api/songs").then((r) => r.json()).then((d) => Array.isArray(d) && setAll(d)).catch(() => {});
    if (!editing) return;
    fetch(`/api/songs/${id}`)
      .then(readJson)
      .then((s) => {
        setName(s.name || "");
        setAuthor(s.author || "");
        setCats(splitCats(s.category));
        setLines(s.lyrics || []);
        setLoaded(true);
      })
      .catch((e) => toast.error("Երգը չբեռնուեց․ " + e.message));
  }, [id, editing]);

  const authors = useMemo(() => [...new Set(all.map((s) => s.author).filter(Boolean))], [all]);
  const kinds = useMemo(() => {
    const k = [...new Set(all.flatMap((s) => splitCats(s.category)))];
    return [...k, ...cats.filter((c) => !k.includes(c))];
  }, [all, cats]);
  const toggleCat = (c) => setCats((list) => (list.includes(c) ? list.filter((x) => x !== c) : [...list, c]));
  const songChords = useMemo(() => chordsInSong(lines).filter(isChord), [lines]);

  const switchMode = (next) => {
    if (next === mode) return;
    if (next === "chords") setLines(parseSongText(text));
    else setText(songToText(lines));
    setActive(null);
    setMode(next);
  };

  // A song pasted from a chords site: drop the site's buttons, take name and author from its header.
  const pasteSong = (e) => {
    const raw = e.clipboardData?.getData("text") || "";
    if (raw.split("\n").length < 3) return; // a few words: paste as usual
    e.preventDefault();
    const clean = cleanPastedSong(raw);
    const el = e.target;
    const at = el.selectionStart ?? text.length;
    const to = el.selectionEnd ?? text.length;
    setText(text.slice(0, at) + clean.text + text.slice(to));
    if (clean.name && !name.trim()) setName(clean.name);
    if (clean.author && !author.trim()) setAuthor(clean.author);
    const dropped = raw.split("\n").filter((l) => l.trim()).length - clean.text.split("\n").filter((l) => l.trim()).length - (clean.name ? 1 : 0);
    if (dropped > 0 || clean.name) toast.info(`Մաքրուեց${clean.name ? "․ անունն ու հեղինակը լրացուեցին" : ""}${dropped > 0 ? `, հանուեց ${dropped} աւելորդ տող` : ""}`);
  };

  // ── Chord keyboard ──────────────────────────────────────────
  const word = active ? lines[active.l]?.[active.i] : null;
  const current = word ? word.chords[active.c] || "" : "";

  const setCurrent = (value) => {
    if (!active) return;
    setLines((ls) =>
      ls.map((line, l) =>
        l !== active.l ? line : line.map((w, i) => {
          if (i !== active.i) return w;
          const chords = [...w.chords];
          if (value) chords[active.c] = value;
          else chords.splice(active.c, 1);
          return { ...w, chords };
        })
      )
    );
    if (!value) setActive((a) => ({ ...a, c: Math.max(0, a.c - 1) }));
  };

  const pressRoot = (root) => {
    const p = splitChord(current);
    if (p && slash) {
      setCurrent(joinChord({ ...p, bass: root }));
      setSlash(false);
    } else if (p) setCurrent(joinChord({ ...p, root, acc: "" }));
    else setCurrent(root);
  };

  const pressMod = (mod) => {
    const p = splitChord(current);
    if (!p) return;
    if (mod === "/") {
      if (p.bass) setCurrent(joinChord({ ...p, bass: "" }));
      else setSlash(!slash);
      return;
    }
    if (mod === "#" || mod === "b") {
      if (p.bass) {
        const acc = p.bass.slice(1) === mod ? "" : mod;
        return setCurrent(joinChord({ ...p, bass: p.bass[0] + acc }));
      }
      return setCurrent(joinChord({ ...p, acc: p.acc === mod ? "" : mod }));
    }
    if (mod === "m") return setCurrent(joinChord({ ...p, minor: !p.minor }));
    if (mod === "7") return setCurrent(joinChord({ ...p, seven: !p.seven, maj7: false }));
    if (mod === "maj7") return setCurrent(joinChord({ ...p, maj7: !p.maj7, seven: false }));
    if (mod === "sus4") return setCurrent(joinChord({ ...p, sus4: !p.sus4 }));
  };

  const modOn = (mod) => {
    const p = splitChord(current);
    if (!p) return false;
    if (mod === "#" || mod === "b") return p.acc === mod || p.bass.slice(1) === mod;
    if (mod === "/") return slash || Boolean(p.bass);
    return { m: p.minor, 7: p.seven, maj7: p.maj7, sus4: p.sus4 }[mod];
  };

  const choose = (l, i) => {
    setSlash(false);
    setActive(active?.l === l && active?.i === i ? null : { l, i, c: 0 });
  };

  // ── Save and delete ─────────────────────────────────────────
  const save = async () => {
    const lyrics = mode === "text" ? parseSongText(text) : lines;
    if (!name.trim()) return toast.error("Գրիր երգի անունը");
    if (!lyrics.some((l) => l.length)) return toast.error("Գրիր երգի բառերը");
    setBusy(true);
    try {
      const res = await adminFetch("/api/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(editing ? { id: Number(id) } : {}), name, author, category: joinCats(cats), lyrics }),
      });
      const data = await readJson(res);
      toast.success("Պահպանուեց");
      navigate(`/song/${data.song.id}`, { replace: true });
    } catch (e) {
      if (e.message !== "Չեղարկուեց") toast.error("Չպահպանուեց․ " + e.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = () =>
    Modal.confirm({
      title: `Ջնջե՞լ «${name}» երգը`,
      className: "modal-addascode",
      icon: null,
      okText: "Ջնջել",
      cancelText: "Ոչ",
      onOk: async () => {
        try {
          const res = await adminFetch("/api/delete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: Number(id) }),
          });
          await readJson(res);
          toast.success("Ջնջուեց");
          navigate("/", { replace: true });
        } catch (e) {
          if (e.message !== "Չեղարկուեց") toast.error("Չջնջուեց․ " + e.message);
        }
      },
    });

  // The file made from the Telegram group's export: songs, sent 20 at a time.
  const importFile = async (file) => {
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      return toast.error("Ֆայլը JSON չէ");
    }
    const songs = Array.isArray(data?.songs) ? data.songs : Array.isArray(data) ? data : null;
    if (!songs?.length) return toast.error("Ֆայլում երգեր չկան");
    const ok = await new Promise((resolve) =>
      Modal.confirm({
        title: `Ներմուծե՞լ ${songs.length} երգ`,
        content: "Կայքում արդէն եղած նոյն անուն ու հեղինակով երգերը կը թարմացուեն, մնացածը կ'աւելանան։",
        className: "modal-addascode",
        icon: null,
        okText: "Ներմուծել",
        cancelText: "Ոչ",
        onOk: () => resolve(true),
        onCancel: () => resolve(false),
      })
    );
    if (!ok) return;
    setBusy(true);
    const progress = toast.info(`Ներմուծուում է… 0 / ${songs.length}`, { autoClose: false });
    let added = 0;
    let updated = 0;
    try {
      for (let i = 0; i < songs.length; i += 20) {
        const res = await adminFetch("/api/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ songs: songs.slice(i, i + 20), topics: i === 0 ? data.topics || {} : {} }),
        });
        const r = await readJson(res);
        added += r.added;
        updated += r.updated;
        toast.update(progress, { render: `Ներմուծուում է… ${Math.min(i + 20, songs.length)} / ${songs.length}` });
      }
      toast.dismiss(progress);
      toast.success(`Պատրաստ է․ ${added} նոր, ${updated} թարմացուած`);
      navigate("/");
    } catch (e) {
      toast.dismiss(progress);
      if (e.message !== "Չեղարկուեց") toast.error(`Կանգ առաւ (${added + updated} երգ արուած է)․ ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  // Several songs at once, as JSON.
  const importJson = async () => {
    let songs;
    try {
      const raw = json.trim();
      songs = JSON.parse(raw.startsWith("[") ? raw : `[${raw}]`);
    } catch {
      return toast.error("JSON-ը սխալ է");
    }
    const bad = songs.find((s) => !s?.name || !Array.isArray(s.lyrics));
    if (bad) return toast.error(`«${bad?.name || "?"}» երգի name կամ lyrics դաշտը սխալ է`);
    try {
      for (const s of songs) {
        const res = await adminFetch("/api/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: s.name, author: s.author, category: s.category, lyrics: s.lyrics }),
        });
        await readJson(res);
      }
      toast.success(`Աւելացուեց ${songs.length} երգ`);
      setJsonOpen(false);
      navigate("/");
    } catch (e) {
      toast.error("Չաւելացուեց․ " + e.message);
    }
  };

  return (
    <div className={`screen edit-screen ${active ? "with-keys" : ""}`}>
      <svg className="edit-wave" viewBox="0 0 220 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0H222C200 40 170 70 130 88C80 110 40 116 0 120Z" />
      </svg>
      <Petals className="edit-petals" color="#B46E4C" />
      <div className="top-bar">
        <button className="icon-btn" onClick={goBack} aria-label="Ետ"><BackIcon /></button>
        <button className="save-btn" onClick={save} disabled={busy || !loaded}>
          {busy ? "Պահպանուում է…" : "Պահպանել"}
        </button>
      </div>

      {!loaded ? <Loader /> : (
        <div className="edit-body">
          <label className="field-label">Անուն
            <input className="filled" value={name} onChange={(e) => setName(e.target.value)} placeholder="երգի անունը" />
          </label>
          <label className="field-label">Հեղինակ
            <input className="filled" list="authors" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="ո՞վ է երգում" />
          </label>
          <datalist id="authors">{authors.map((a) => <option key={a} value={a} />)}</datalist>

          <div className="kinds">
            <Link to="/categories" className="caps with-spiral cats-link" title="Խմբագրել կատեգորիաները"><Spiral width={18} />Կատեգորիաներ ✎</Link>
            {kinds.map((k) => (
              <button key={k} className={`chip ${cats.includes(k) ? "on" : ""}`} onClick={() => toggleCat(k)} aria-pressed={cats.includes(k)}>
                {cats.includes(k) && "✓ "}{catName(k)}
              </button>
            ))}
            {newKind === null ? (
              <button className="chip chip-dashed" onClick={() => setNewKind("")} aria-label="Նոր կատեգորիա">+</button>
            ) : (
              <input
                className="kind-input"
                autoFocus
                value={newKind}
                placeholder="նոր"
                onChange={(e) => setNewKind(e.target.value)}
                onBlur={() => {
                  if (newKind.trim()) setCats((list) => [...new Set([...list, ...splitCats(newKind)])]);
                  setNewKind(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newKind.trim()) {
                    setCats((list) => [...new Set([...list, ...splitCats(newKind)])]);
                    setNewKind(null);
                  }
                  if (e.key === "Escape") setNewKind(null);
                }}
              />
            )}
          </div>

          <div className="segmented" role="tablist">
            <button role="tab" aria-selected={mode === "text"} className={mode === "text" ? "on" : ""} onClick={() => switchMode("text")}>Տեքստ</button>
            <button role="tab" aria-selected={mode === "chords"} className={mode === "chords" ? "on" : ""} onClick={() => switchMode("chords")}>Ակորդներ</button>
          </div>

          {mode === "text" ? (
            <>
              <textarea className="filled lyrics-text" value={text} onChange={(e) => setText(e.target.value)} onPaste={pasteSong}
                placeholder={EXAMPLE} rows={14} spellCheck={false} />
              <p className="hint">
                Պատճէնիր երգը ակորդների կայքից՝ ակորդները բառերի վերեւի տողում, կամ գրիր [Am] բառից առաջ։
                Յետոյ «Ակորդներ»-ում կը տեսնես, թէ ինչպէս են նստել, եւ կ'ուղղես։
              </p>
              {!editing && (
                <div className="import-links">
                  <label className="link-btn">
                    Ներմուծել ֆայլից (Telegram)
                    <input type="file" accept=".json,application/json" hidden disabled={busy}
                      onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) importFile(f); }} />
                  </label>
                  <button className="link-btn" onClick={() => setJsonOpen(true)}>Աւելացնել մի քանի երգ JSON-ով</button>
                </div>
              )}
            </>
          ) : (
            <div className="edit-lyrics">
              {lines.length === 0 && <p className="hint">Դեռ բառեր չկան․ գրիր կամ տեղադրիր դրանք «Տեքստ»-ում։</p>}
              {lines.map((line, l) =>
                line.length === 0 ? <div key={l} className="lyrics-gap" /> : (
                  <div key={l} className="lyrics-line">
                    {line.map((w, i) => (
                      <button key={i} className={`lw lw-edit ${active?.l === l && active?.i === i ? "on" : ""}`} onClick={() => choose(l, i)}>
                        <b className="lw-chords">
                          {w.chords.map((c, k) => <span key={k} className={isChord(c) ? "" : "bad"}>{c}</span>)}
                        </b>
                        <span className="lw-word">{w.word || " "}</span>
                      </button>
                    ))}
                  </div>
                )
              )}
            </div>
          )}

          {editing && <button className="link-btn danger" onClick={remove}>Ջնջել երգը</button>}
          <div className="edit-end">
            <Spiral width={12} />
            <LeafBranch />
          </div>
          <Spiral className="bg-spiral edit-bg-spiral" width={6} />
        </div>
      )}

      {active && word && (
        <div className="keys" role="group" aria-label="Ակորդ">
          <Spiral className="keys-spiral" color="#D9946F" width={10} />
          <div className="keys-head">
            <span className="keys-word">
              «{word.word || "…"}»՝
              {word.chords.map((c, k) => (
                <button key={k} className={`keys-chord ${k === active.c ? "on" : ""} ${isChord(c) ? "" : "bad"}`} onClick={() => setActive({ ...active, c: k })}>{c}</button>
              ))}
              {active.c >= word.chords.length && <span className="keys-chord on empty">…</span>}
              {word.chords.length > 0 && active.c < word.chords.length && (
                <button className="keys-chord add" onClick={() => setActive({ ...active, c: word.chords.length })} aria-label="Եւս մէկ ակորդ">+</button>
              )}
            </span>
            <span className="keys-actions">
              <button className="chip chip-terracotta" disabled={!current} onClick={() => setCurrent("")}>ջնջել</button>
              <button className="chip chip-sage" onClick={() => setActive(null)} aria-label="Պատրաստ է">✓</button>
            </span>
          </div>
          {songChords.length > 0 && (
            <div className="keys-row keys-used">
              <span>երգում</span>
              {songChords.map((c) => (
                <button key={c} className={`chip ${c === current ? "hot" : ""}`} onClick={() => setCurrent(c)}>{c}</button>
              ))}
            </div>
          )}
          <div className="keys-grid">
            {ROOTS.map((r) => (
              <button key={r} className={splitChord(current)?.root === r ? "on" : ""} onClick={() => pressRoot(r)}>{r}</button>
            ))}
          </div>
          <div className="keys-grid">
            {MODS.map((m) => (
              <button key={m} className={modOn(m) ? "on" : ""} disabled={!current} onClick={() => pressMod(m)}>{m}</button>
            ))}
          </div>
        </div>
      )}

      <Modal
        title="Մի քանի երգ JSON-ով"
        open={jsonOpen}
        className="modal-addascode"
        okText="Աւելացնել"
        cancelText="Չեղարկել"
        onCancel={() => setJsonOpen(false)}
        onOk={importJson}
      >
        <Input.TextArea
          rows={10}
          value={json}
          onChange={(e) => setJson(e.target.value)}
          placeholder={'[{ "name": "Home", "author": "Passenger", "category": "pop",\n   "lyrics": [[{ "word": "They", "chords": ["Am"] }]] }]'}
        />
      </Modal>
    </div>
  );
};
