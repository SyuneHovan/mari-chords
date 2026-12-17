import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { BackIcon } from "../components/icons";
import { LeafBranch, Spiral } from "../components/ornaments";
import { announceAdmin, useAdmin } from "../hooks/useAdmin";
import { useBack } from "../hooks/useBack";

// Signing this device in as an admin, so the edit and add buttons appear.
export const Admin = () => {
  const admin = useAdmin();
  const goBack = useBack();
  const navigate = useNavigate();
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);

  const signIn = async (e) => {
    e.preventDefault();
    if (!key.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin-check", { method: "POST", headers: { "X-Admin-Key": key.trim() } });
      if (res.status === 401) throw new Error("Սխալ գաղտնաբառ");
      if (!res.ok) throw new Error(`Սխալ (${res.status})`);
      localStorage.setItem("mari-admin-key", key.trim());
      announceAdmin();
      toast.success("Մուտք գործեցիր");
      navigate("/", { replace: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const signOut = () => {
    localStorage.removeItem("mari-admin-key");
    announceAdmin();
    toast.success("Դուրս եկար");
  };

  return (
    <div className="screen edit-screen">
      <svg className="edit-wave" viewBox="0 0 220 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0H222C200 40 170 70 130 88C80 110 40 116 0 120Z" />
      </svg>
      <div className="top-bar">
        <button className="icon-btn" onClick={goBack} aria-label="Ետ"><BackIcon /></button>
      </div>
      <div className="edit-body">
        <h1 className="page-title with-spiral"><Spiral width={14} />Ադմին</h1>
        {admin ? (
          <>
            <p className="hint">Այս սարքում մուտք ես գործած․ երգերի էջում երեւում են խմբագրելու եւ աւելացնելու կոճակները։</p>
            <button className="link-btn danger" onClick={signOut}>Դուրս գալ այս սարքից</button>
          </>
        ) : (
          <form className="new-cat" onSubmit={signIn}>
            <input className="filled" type="password" autoComplete="current-password" value={key}
              onChange={(e) => setKey(e.target.value)} placeholder="գաղտնաբառ" aria-label="Ադմինի գաղտնաբառ" autoFocus />
            <button className="chip chip-save" disabled={busy || !key.trim()} aria-label="Մուտք">→</button>
          </form>
        )}
        <div className="edit-end"><Spiral width={12} /><LeafBranch /></div>
      </div>
    </div>
  );
};
