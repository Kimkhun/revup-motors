"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useTelegram } from "./telegram-provider";

const ACCENT = "#e0313d";

/**
 * The page's main call to action.
 * Inside Telegram it drives the native MainButton at the bottom of the chat;
 * in a normal browser it renders an equivalent sticky button.
 */
export function BottomAction({
  text,
  onClick,
  loading = false,
  disabled = false,
  hidden = false,
}: {
  text: string;
  onClick: () => void;
  loading?: boolean;
  disabled?: boolean;
  hidden?: boolean;
}) {
  const { tg, inTG } = useTelegram();
  const handler = useRef(onClick);
  useEffect(() => {
    handler.current = onClick;
  });

  // Register one click listener per mount; it always calls the latest handler.
  useEffect(() => {
    if (!tg) return;
    const mb = tg.MainButton;
    const h = () => handler.current();
    mb.onClick(h);
    return () => {
      mb.offClick(h);
      mb.hideProgress();
      mb.hide();
    };
  }, [tg]);

  useEffect(() => {
    if (!tg) return;
    const mb = tg.MainButton;
    if (hidden) {
      mb.hide();
      return;
    }
    mb.setParams({
      text,
      color: ACCENT,
      text_color: "#ffffff",
      is_visible: true,
      is_active: !disabled && !loading,
    });
    if (loading) mb.showProgress(false);
    else mb.hideProgress();
  }, [tg, text, loading, disabled, hidden]);

  if (inTG || hidden) return null;

  return (
    <>
      <div className="h-24" aria-hidden />
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-sep bg-bg/90 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-xl">
        <button
          type="button"
          onClick={onClick}
          disabled={disabled || loading}
          className="pressable mx-auto flex h-12 w-full max-w-xl items-center justify-center gap-2 rounded-2xl bg-accent font-semibold text-accent-fg shadow-lg shadow-accent/25 disabled:opacity-60"
        >
          {loading ? <Loader2 className="size-5 animate-spin" /> : text}
        </button>
      </div>
    </>
  );
}

/** Shows Telegram's native back arrow in the header and wires it to router.back(). */
export function useTelegramBack(enabled: boolean) {
  const { tg } = useTelegram();
  const router = useRouter();
  useEffect(() => {
    if (!tg || !enabled) return;
    const h = () => goBack(router);
    tg.BackButton.onClick(h);
    tg.BackButton.show();
    return () => {
      tg.BackButton.offClick(h);
      tg.BackButton.hide();
    };
  }, [tg, enabled, router]);
}

export function goBack(router: ReturnType<typeof useRouter>) {
  // Opened straight onto a deep link (no history): go home instead of leaving the app.
  if (window.history.length > 1) router.back();
  else router.replace("/");
}
