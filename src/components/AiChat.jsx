import React, { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { adminFetch } from "../lib/adminFetch";
import { Spiral } from "./ornaments";

// A small chat on the song form: paste a song or ask for a change, and the
// assistant fills the form. Nothing is saved until "Պահպանել".
export const AiChat = ({ getForm, known, onSong }) => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [messages, busy]);

  const send = async () => {
    const content = draft.trim();
    if (!content || busy) return;
    const next = [...messages, { role: "user", content }];
    setMessages(next);
    setDraft("");
    setBusy(true);
    try {
      const res = await adminFetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, form: getForm(), known }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(`${data.error || "Սխալ"} (${res.status})`);
      setMessages([...next, { role: "assistant", content: data.reply || "Պատրաստ է։" }]);
      if (data.has_song) onSong(data);
    } catch (e) {
      setMessages(next.slice(0, -1));
      setDraft(content);
      if (e.message !== "Չեղարկուեց") toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button type="button" className="ai-open" onClick={() => setOpen(true)}>
        <Spiral width={14} />
        <span>
          <b>ԱԲ օգնական</b>
          <small>տեղադրիր երգը ցանկացած ձեւով, ես կը լցնեմ</small>
        </span>
      </button>
    );
  }

  return (
    <section className="ai-chat" aria-label="ԱԲ օգնական">
      <header>
        <b className="with-spiral"><Spiral width={14} />ԱԲ օգնական</b>
        <button type="button" className="ai-close" onClick={() => setOpen(false)} aria-label="Փակել">×</button>
      </header>
      <div className="ai-messages" aria-live="polite">
        {messages.length === 0 && (
          <p className="ai-hint">
            Տեղադրիր երգը՝ ակորդներով, ինչպէս կայ (կայքից, Telegram-ից)։ Կամ խնդրիր փոփոխութիւն, օրինակ՝
            «հեղինակը Ֆորշ է», «երկրորդ տան ակորդները նոյնն են, ինչ առաջինում»։
          </p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`ai-msg ai-${m.role}`}>{m.content}</div>
        ))}
        {busy && <div className="ai-msg ai-assistant ai-typing"><span /><span /><span /></div>}
        <div ref={end} />
      </div>
      <div className="ai-input">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(); }}
          placeholder="Տեղադրիր երգը կամ գրիր…"
          rows={draft.split("\n").length > 2 ? 6 : 2}
          disabled={busy}
        />
        <button type="button" className="ai-send" onClick={send} disabled={busy || !draft.trim()} aria-label="Ուղարկել">↑</button>
      </div>
    </section>
  );
};
