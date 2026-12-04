import { useCallback, useEffect, useState } from 'react';

// A value kept in localStorage and shared by every component that uses the same key.
const listeners = new Map();

function read(key, initial) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? initial : JSON.parse(raw);
  } catch {
    return initial;
  }
}

export function useLocal(key, initial) {
  const [value, setValue] = useState(() => read(key, initial));
  useEffect(() => {
    const set = listeners.get(key) || new Set();
    set.add(setValue);
    listeners.set(key, set);
    return () => set.delete(setValue);
  }, [key]);
  const update = useCallback(
    (next) => {
      const current = read(key, initial);
      const v = typeof next === 'function' ? next(current) : next;
      localStorage.setItem(key, JSON.stringify(v));
      (listeners.get(key) || []).forEach((fn) => fn(v));
    },
    [key] // eslint-disable-line react-hooks/exhaustive-deps
  );
  return [value, update];
}

export function useFavourites() {
  const [favs, setFavs] = useLocal('kitar-favs', []);
  const toggle = (id) => setFavs((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
  return [favs, toggle];
}

export function rememberRecent(song) {
  const list = read('kitar-recent', []).filter((s) => s.id !== song.id);
  localStorage.setItem('kitar-recent', JSON.stringify([song, ...list].slice(0, 6)));
}

export const readRecent = () => read('kitar-recent', []);
