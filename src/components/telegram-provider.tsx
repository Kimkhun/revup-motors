"use client";

import { createContext, useContext, useEffect, useState } from "react";

interface TelegramState {
  /** The WebApp object, only when actually running inside Telegram. */
  tg: TelegramWebApp | null;
  inTG: boolean;
  user: TelegramWebApp["initDataUnsafe"]["user"] | null;
}

const Ctx = createContext<TelegramState>({ tg: null, inTG: false, user: null });
export const useTelegram = () => useContext(Ctx);

/** Inside Telegram only; harmless no-ops in a normal browser. */
const app = () => {
  const tg = typeof window !== "undefined" ? window.Telegram?.WebApp : undefined;
  return tg?.initData ? tg : null;
};

export const haptic = {
  tap: () => app()?.HapticFeedback.impactOccurred("light"),
  select: () => app()?.HapticFeedback.selectionChanged(),
  success: () => app()?.HapticFeedback.notificationOccurred("success"),
  error: () => app()?.HapticFeedback.notificationOccurred("error"),
};

export function showAlert(message: string) {
  const tg = app();
  if (tg) tg.showAlert(message);
  else window.alert(message);
}

export function TelegramProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<TelegramState>({ tg: null, inTG: false, user: null });

  useEffect(() => {
    // telegram-web-app.js loads before hydration but doesn't block it, so wait briefly for it.
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      const tg = window.Telegram?.WebApp;
      if (!tg && ++tries < 40) {
        timer = setTimeout(check, 50);
        return;
      }
      if (!tg?.initData) return; // plain browser: stay in website mode
      tg.ready();
      tg.expand();
      tg.disableVerticalSwipes?.();
      try {
        tg.setHeaderColor("bg_color");
        tg.setBackgroundColor("bg_color");
      } catch {}
      document.documentElement.dataset.telegram = "true";
      setState({ tg, inTG: true, user: tg.initDataUnsafe.user ?? null });
    };
    timer = setTimeout(check, 0);
    return () => clearTimeout(timer);
  }, []);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}
