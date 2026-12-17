import { useEffect, useState } from "react";

// This device is an admin's when it holds the admin password (set on /admin or
// asked for on the first save). Only admins see the edit and add buttons.
const KEY = "mari-admin-key";
const EVENT = "kitar-admin";

export const isAdmin = () => Boolean(localStorage.getItem(KEY));
export const announceAdmin = () => window.dispatchEvent(new Event(EVENT));

export function useAdmin() {
  const [admin, setAdmin] = useState(isAdmin);
  useEffect(() => {
    const update = () => setAdmin(isAdmin());
    window.addEventListener(EVENT, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);
  return admin;
}
