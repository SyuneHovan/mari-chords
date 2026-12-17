import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { ChordDiagram } from "../components/ChordDiagram";
import { BackIcon, EditIcon, HeartIcon, NextIcon, PauseIcon, PlayIcon, PrevIcon } from "../components/icons";
import { Loader } from "../components/Loader";
import { LeafBranch, Spiral } from "../components/ornaments";
import { useBack } from "../hooks/useBack";
import { useAdmin } from "../hooks/useAdmin";
import { useFavourites, useLocal } from "../hooks/useLocal";
import { catName, splitCats } from "../lib/categories";
import { chordsInSong, firstChord, transposeChord } from "../lib/chords";

const SIZES = [15, 17, 19, 21, 24, 27];

// Auto-scroll speed: 24 levels, each about 10% faster than the one before,
// so there is always a level close to the song's pace.
const SPEED_MAX = 24;
const pxPerSecond = (level) => 8 * 1.1 ** (level - 1);
function firstSpeed() {
  // Carry over the old 1–10 setting to the level of the same pace.
  try {
    const old = JSON.parse(localStorage.getItem("kitar-speed"));
    if (typeof old === "number") return Math.min(SPEED_MAX, Math.max(1, Math.round(1 + Math.log((4 + old * 6) / 8) / Math.log(1.1))));
  } catch {}
  return 12;
}
const fmt = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

export const Song = () => {
  const { id } = useParams();
  return <SongPage key={id} id={id} />;
};

function SongPage({ id }) {
  const navigate = useNavigate();
  const goBack = useBack();
  const [song, setSong] = useState(null);
  const [failed, setFailed] = useState(false);
  const [steps, setSteps] = useLocal(`kitar-key-${id}`, 0);
  const [size, setSize] = useLocal("kitar-size", 2);
  const [speed, setSpeed] = useLocal("kitar-speed-v2", firstSpeed());
  const admin = useAdmin();
  const [folded, setFolded] = useLocal("kitar-player-folded", false); // the bottom panel tucked away
  const [playing, setPlaying] = useState(false);
  const [diagram, setDiagram] = useState(null);
  const [favs, toggleFav] = useFavourites();

  useEffect(() => {
    fetch(`/api/songs/${id}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(`${data.error || "Սխալ"} (${res.status})`);
        setSong(data);
        document.title = `${data.name} · Կիթառյօք°`;
        // Count the opening once per visit, so reloading does not inflate it.
        const seen = `kitar-viewed-${data.id}`;
        if (!sessionStorage.getItem(seen)) {
          sessionStorage.setItem(seen, "1");
          fetch(`/api/songs/${data.id}`, { method: "POST" }).catch(() => {});
        }
      })
      .catch((error) => {
        setFailed(true);
        toast.error("Երգը չբեռնուեց․ " + error.message);
      });
    return () => {
      document.title = "Կիթառյօք°";
    };
  }, [id]);

  // Previous and next song, in the order the list showed them.
  const [order, setOrder] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("kitar-order")) || [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    if (order.length) return;
    fetch("/api/songs").then((r) => r.json()).then((list) => setOrder(list.map((s) => s.id))).catch(() => {});
  }, [order.length]);
  const at = order.findIndex((x) => String(x) === String(id));
  const prevId = at > 0 ? order[at - 1] : null;
  const nextId = at >= 0 && at < order.length - 1 ? order[at + 1] : null;
  const go = (to) => to != null && navigate(`/song/${to}`, { replace: true });

  // Space starts and stops auto-scroll instead of jumping down the page.
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== "Space" && e.key !== " ") return;
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      e.preventDefault();
      if (e.type === "keydown" && !e.repeat) setPlaying((p) => !p);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey); // so a focused button is not pressed as well
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, []);

  // Auto-scroll: moves the page down a little every frame and keeps the screen on.
  const carry = useRef(0);
  useEffect(() => {
    if (!playing) return;
    let frame;
    let lock;
    navigator.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(now - last, 100) / 1000;
      last = now;
      carry.current += dt * pxPerSecond(speed);
      const px = Math.floor(carry.current);
      if (px) {
        carry.current -= px;
        window.scrollBy(0, px);
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      lock?.release().catch(() => {});
    };
  }, [playing, speed]);

  const chords = useMemo(() => chordsInSong(song?.lyrics), [song]);
  const shift = (d) => setSteps((s) => ((s + d + 17) % 12) - 5); // −5…+6
  const t = (c) => transposeChord(c, steps);
  const fav = song && favs.includes(song.id);

  return (
    <div className={`screen song-screen ${folded ? "player-folded" : ""}`} style={{ "--lyrics-size": `${SIZES[size] || 19}px` }}>
      <svg className="song-wave" viewBox="0 0 390 200" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0H390V150C320 190 250 140 180 150C110 160 60 200 0 170Z" />
      </svg>

      <div className="top-bar">
        <button className="icon-btn" onClick={goBack} aria-label="Ետ"><BackIcon /></button>
        {song && (
          <div className="top-actions">
            <button className="icon-btn" onClick={() => toggleFav(song.id)} aria-label="Սիրելի" aria-pressed={fav}>
              <HeartIcon on={fav} />
            </button>
            {admin && <Link className="icon-btn" to={`/AddSong/${song.id}`} aria-label="Խմբագրել"><EditIcon /></Link>}
          </div>
        )}
      </div>

      {!song && !failed && <Loader />}
      {failed && (
        <p className="empty">
          Երգը չգտնուեց․ <Link to="/">բոլոր երգերը</Link>
        </p>
      )}

      {song && (
        <>
          {/* The name takes the whole width; author, categories and key sit below it. */}
          <div className="song-card">
            <Spiral className="card-spiral" color="#B46E4C" width={14} />
            <h1>{song.name}</h1>
            <div className="song-card-meta">
              <div className="song-card-text">
                <p>{song.author}</p>
                {splitCats(song.category).length > 0 && (
                  <p className="song-cats">{splitCats(song.category).map(catName).join(" · ")}</p>
                )}
              </div>
              {firstChord(song.lyrics) && <span className="key key-strong" title="Տոնը">{t(firstChord(song.lyrics))}</span>}
            </div>
          </div>

          {chords.length > 0 && (
            <div className="chord-chips">
              {chords.map((c, i) => (
                <button key={c} style={{ "--i": Math.min(i, 12) }} className={`chord-chip ${diagram === c ? "on" : ""}`} onClick={() => setDiagram(diagram === c ? null : c)}>
                  {t(c)}
                </button>
              ))}
              {!diagram && <span className="chips-hint"><Spiral width={16} />սեղմիր՝ մատների դիրք</span>}
            </div>
          )}
          {diagram && (
            <div className="diagram-box" onClick={() => setDiagram(null)}>
              <b>{t(diagram)}</b>
              <ChordDiagram chord={t(diagram)} />
            </div>
          )}

          <div className="lyrics">
            {song.lyrics.map((line, l) => {
              if (!line.length) {
                // A spiral marks a real verse break, not every blank line.
                let verse = 0;
                for (let k = l - 1; k >= 0 && song.lyrics[k].length; k--) verse++;
                return <div key={l} className="lyrics-gap">{verse >= 3 && <Spiral width={14} />}</div>;
              }
              const hasChords = line.some((w) => w.chords.length);
              return (
                <div key={l} className="lyrics-line" style={{ "--l": Math.min(l, 24) }}>
                  {line.map((w, i) => (
                    <span key={i} className="lw">
                      {hasChords && <b className="lw-chords">{w.chords.map(t).join(" ")}</b>}
                      <span>{w.word || " "}</span>
                    </span>
                  ))}
                </div>
              );
            })}
            <div className="song-end">
              <Spiral width={12} color="#64826A" />
              <LeafBranch color="#64826A" />
              <Spiral width={12} color="#64826A" className="flip" />
            </div>
          </div>

          <div className={`player ${folded ? "folded" : ""}`}>
            <button className={`mini-play ${playing ? "on" : ""}`} onClick={() => setPlaying(!playing)} tabIndex={folded ? 0 : -1}
              aria-hidden={!folded} aria-label={playing ? "Կանգնեցնել" : "Ինքնաթերթում"}>
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button className="player-handle" onClick={() => setFolded(!folded)} aria-expanded={!folded}
              aria-label={folded ? "Բացել կառավարումը" : "Ծալել կառավարումը"}>
              <svg width="22" height="12" viewBox="0 0 22 12" fill="none" stroke="#FEF1DE" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M2 2l9 8 9-8" />
              </svg>
            </button>
            <svg className="player-wave" viewBox="0 0 390 30" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 30V14C70 -4 120 26 200 14C280 2 330 0 390 12V30Z" />
            </svg>
            <div className="player-body">
              {/* Playing: previous, play, next. */}
              <div className="transport">
                <button className="icon-btn" disabled={prevId == null} onClick={() => go(prevId)} aria-label="Նախորդ երգ"><PrevIcon /></button>
                <button className={`play ${playing ? "on" : ""}`} onClick={() => setPlaying(!playing)} aria-label={playing ? "Կանգնեցնել" : "Ինքնաթերթում"}>
                  {playing ? <PauseIcon /> : <PlayIcon />}
                </button>
                <button className="icon-btn" disabled={nextId == null} onClick={() => go(nextId)} aria-label="Յաջորդ երգ"><NextIcon /></button>
              </div>
              {/* Settings: three alike steppers, each named above. */}
              <div className="tuners">
                <div className="tuner">
                  <span className="tuner-name">Արագութիւն</span>
                  <div className="tuner-pill">
                    <button disabled={speed <= 1} onClick={() => setSpeed(speed - 1)} aria-label="Դանդաղ">−</button>
                    <b>{speed}</b>
                    <button disabled={speed >= SPEED_MAX} onClick={() => setSpeed(speed + 1)} aria-label="Արագ">+</button>
                  </div>
                </div>
                <div className="tuner">
                  <span className="tuner-name">Տոն</span>
                  <div className="tuner-pill">
                    <button onClick={() => shift(-1)} aria-label="Կէս տոն ցած">−</button>
                    <b className={steps ? "changed" : ""} onClick={() => setSteps(0)} title="Վերադարձնել">{fmt(steps)}</b>
                    <button onClick={() => shift(1)} aria-label="Կէս տոն վեր">+</button>
                  </div>
                </div>
                <div className="tuner">
                  <span className="tuner-name">Տառ</span>
                  <div className="tuner-pill">
                    <button disabled={size <= 0} onClick={() => setSize(size - 1)} aria-label="Փոքր տառ">−</button>
                    <b className="tuner-aa" style={{ fontSize: `${12 + size * 2}px` }}>Ա</b>
                    <button disabled={size >= SIZES.length - 1} onClick={() => setSize(size + 1)} aria-label="Մեծ տառ">+</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
