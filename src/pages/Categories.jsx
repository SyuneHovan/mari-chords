import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Modal } from "antd";
import { toast } from "react-toastify";
import { BackIcon, EditIcon } from "../components/icons";
import { Loader } from "../components/Loader";
import { LeafBranch, Spiral } from "../components/ornaments";
import { useBack } from "../hooks/useBack";
import { adminFetch } from "../lib/adminFetch";
import { catName, splitCats } from "../lib/categories";

// Every category with how many songs have it: rename, merge into another, or remove.
export const Categories = () => {
  const goBack = useBack();
  const [songs, setSongs] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState("");
  const [fresh, setFresh] = useState("");
  const navigate = useNavigate();
  const open = (c) => navigate(`/categories/${encodeURIComponent(c)}`);

  const load = () =>
    fetch("/api/songs")
      .then((r) => r.json())
      .then((d) => setSongs(Array.isArray(d) ? d : []))
      .catch(() => setSongs([]));
  useEffect(() => {
    load();
  }, []);

  const cats = useMemo(() => {
    const count = new Map();
    (songs || []).forEach((s) => splitCats(s.category).forEach((c) => count.set(c, (count.get(c) || 0) + 1)));
    return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [songs]);

  const change = async (from, to) => {
    setBusy(from);
    try {
      const res = await adminFetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from, to }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(`${data.error || "Սխալ"} (${res.status})`);
      toast.success(to ? `Փոխուեց ${data.changed} երգում` : `Հանուեց ${data.changed} երգից`);
      setDrafts((d) => ({ ...d, [from]: undefined }));
      await load();
    } catch (e) {
      if (e.message !== "Չեղարկուեց") toast.error(e.message);
    } finally {
      setBusy("");
    }
  };

  const rename = (from, count) => {
    const to = (drafts[from] ?? catName(from)).trim();
    if (!to || to === catName(from)) return;
    const merge = cats.some(([c]) => c !== from && (c === to || catName(c) === to));
    if (!merge) return change(from, to);
    Modal.confirm({
      title: `Միաւորե՞լ «${catName(from)}»-ը «${to}»-ի հետ`,
      content: `${count} երգ կը տեղափոխուի «${to}» կատեգորիա։`,
      className: "modal-addascode",
      icon: null,
      okText: "Միաւորել",
      cancelText: "Ոչ",
      onOk: () => change(from, cats.find(([c]) => c === to || catName(c) === to)[0]),
    });
  };

  const remove = (from, count) =>
    Modal.confirm({
      title: `Հանե՞լ «${catName(from)}» կատեգորիան`,
      content: `Այն կը հանուի ${count} երգից։ Երգերը կը մնան։`,
      className: "modal-addascode",
      icon: null,
      okText: "Հանել",
      cancelText: "Ոչ",
      onOk: () => change(from, ""),
    });

  return (
    <div className="screen edit-screen">
      <svg className="edit-wave" viewBox="0 0 220 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0H222C200 40 170 70 130 88C80 110 40 116 0 120Z" />
      </svg>
      <div className="top-bar">
        <button className="icon-btn" onClick={goBack} aria-label="Ետ"><BackIcon /></button>
      </div>

      <div className="edit-body cats-page">
        <h1 className="page-title with-spiral"><Spiral width={14} />Կատեգորիաներ</h1>
        <p className="hint">
          Սեղմիր քանակին, որ ընտրես, թէ որ երգերն են այդ կատեգորիայից։ Փոխիր անունը ու սեղմիր ✓։
          Եթէ գրես մէկ այլ կատեգորիայի անուն, երկուսը կը միանան։ Հանելիս երգերը մնում են։
        </p>

        <form className="new-cat" onSubmit={(e) => { e.preventDefault(); if (fresh.trim()) open(fresh.trim()); }}>
          <input className="filled" value={fresh} onChange={(e) => setFresh(e.target.value)} placeholder="Նոր կատեգորիա…" aria-label="Նոր կատեգորիա" />
          <button className="chip chip-save" disabled={!fresh.trim()} aria-label="Ստեղծել եւ ընտրել երգերը">→</button>
        </form>

        {!songs && <Loader />}
        {songs && cats.length === 0 && <p className="hint">Դեռ կատեգորիաներ չկան։ Դրանք նշւում են երգը խմբագրելիս։</p>}

        <ul className="cat-list">
          {cats.map(([c, n], i) => {
            const value = drafts[c] ?? catName(c);
            const dirty = value.trim() && value.trim() !== catName(c);
            return (
              <li key={c} className="cat-row" style={{ "--i": Math.min(i, 12) }}>
                <span className="cat-edit-icon" aria-hidden="true"><EditIcon /></span>
                <input
                  className="filled"
                  value={value}
                  aria-label={`«${catName(c)}» կատեգորիայի անունը`}
                  onChange={(e) => setDrafts((d) => ({ ...d, [c]: e.target.value }))}
                  onKeyDown={(e) => e.key === "Enter" && rename(c, n)}
                  disabled={busy === c}
                />
                <Link className="cat-count" to={`/categories/${encodeURIComponent(c)}`} aria-label={`«${catName(c)}»․ ընտրել երգերը`}>
                  {n} <small>երգ ›</small>
                </Link>
                {dirty ? (
                  <button className="chip chip-save" onClick={() => rename(c, n)} disabled={busy === c} aria-label="Պահպանել անունը">✓</button>
                ) : (
                  <button className="chip chip-terracotta" onClick={() => remove(c, n)} disabled={busy === c} aria-label={`Հանել «${catName(c)}»-ը`}>×</button>
                )}
              </li>
            );
          })}
        </ul>
        <div className="edit-end"><Spiral width={12} /><LeafBranch /></div>
      </div>
    </div>
  );
};
