"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/** Favourites, recently viewed and the compare list, kept on the device. */
interface SavedState {
  favorites: string[];
  recent: string[];
  compare: string[];
  hydrated: boolean;
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => void;
  markViewed: (id: string) => void;
  inCompare: (id: string) => boolean;
  /** Returns false when the compare list is already full. */
  toggleCompare: (id: string) => boolean;
  clearCompare: () => void;
}

const Ctx = createContext<SavedState | null>(null);
const KEY = "revup-saved";
export const MAX_COMPARE = 3;

export function useSaved() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useSaved must be used inside SavedProvider");
  return ctx;
}

export function SavedProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState({ favorites: [] as string[], recent: [] as string[], compare: [] as string[] });
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
        setState({ favorites: saved.favorites ?? [], recent: saved.recent ?? [], compare: saved.compare ?? [] });
      } catch {}
      setHydrated(true);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }, [state, hydrated]);

  const toggleFavorite = useCallback(
    (id: string) =>
      setState((s) => ({ ...s, favorites: s.favorites.includes(id) ? s.favorites.filter((x) => x !== id) : [id, ...s.favorites] })),
    [],
  );

  const markViewed = useCallback(
    (id: string) => setState((s) => (s.recent[0] === id ? s : { ...s, recent: [id, ...s.recent.filter((x) => x !== id)].slice(0, 12) })),
    [],
  );

  const toggleCompare = useCallback(
    (id: string) => {
      if (!state.compare.includes(id) && state.compare.length >= MAX_COMPARE) return false;
      setState((s) => ({ ...s, compare: s.compare.includes(id) ? s.compare.filter((x) => x !== id) : [...s.compare, id] }));
      return true;
    },
    [state.compare],
  );

  const clearCompare = useCallback(() => setState((s) => ({ ...s, compare: [] })), []);

  const value = useMemo(
    () => ({
      ...state,
      hydrated,
      isFavorite: (id: string) => state.favorites.includes(id),
      toggleFavorite,
      markViewed,
      inCompare: (id: string) => state.compare.includes(id),
      toggleCompare,
      clearCompare,
    }),
    [state, hydrated, toggleFavorite, markViewed, toggleCompare, clearCompare],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
