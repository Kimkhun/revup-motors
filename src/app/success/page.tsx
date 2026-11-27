"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, MessageCircle } from "lucide-react";
import { money } from "@/lib/catalog";
import { useTelegram } from "@/components/telegram-provider";
import { BottomAction } from "@/components/telegram-buttons";
import { Header, Section } from "@/components/ui";

interface LastOrder {
  id: string;
  total: number;
  channel: "telegram" | "web";
  whatsappUrl: string | null;
  fulfilment: "pickup" | "delivery";
  lines: { name: string; detail?: string; qty: number; price: number }[];
}

export default function SuccessPage() {
  const router = useRouter();
  const { tg, inTG } = useTelegram();
  const [order, setOrder] = useState<LastOrder | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const saved = sessionStorage.getItem("revup-last-order");
        if (saved) setOrder(JSON.parse(saved));
        else router.replace("/");
      } catch {
        router.replace("/");
      }
    }, 0);
    return () => clearTimeout(t);
  }, [router]);

  if (!order) return null;

  const steps = [
    "We call you to confirm stock, colour and price",
    order.fulfilment === "delivery" ? "Paperwork and registration, then delivery to your door" : "Visit the showroom for a test drive and paperwork",
    "Handover, enjoy your new ride 🎉",
  ];

  return (
    <>
      <Header title="Order placed" />
      <main className="mx-auto max-w-xl px-4 pb-6">
        <div className="animate-pop-in flex flex-col items-center pt-10 text-center">
          <div className="grid size-20 place-items-center rounded-full bg-[#22c55e] text-white shadow-lg shadow-[#22c55e]/30">
            <Check className="size-10" strokeWidth={3} />
          </div>
          <h1 className="mt-5 text-2xl font-bold">Order {order.id} received!</h1>
          <p className="mt-2 max-w-sm text-[15px] text-hint">
            {inTG
              ? "We've sent the details to your Telegram chat. Our sales team will call you shortly."
              : order.whatsappUrl
                ? "One last step: send the order to us on WhatsApp so we can confirm it."
                : "Our sales team will call you shortly to confirm."}
          </p>

          {order.whatsappUrl && (
            <a
              href={order.whatsappUrl}
              target="_blank"
              rel="noopener"
              className="pressable mt-6 flex h-12 items-center gap-2 rounded-2xl bg-[#25d366] px-6 font-semibold text-white shadow-lg shadow-[#25d366]/30"
            >
              <MessageCircle className="size-5" /> Send on WhatsApp
            </a>
          )}
        </div>

        <Section title="What happens next">
          <ol className="space-y-3 rounded-2xl bg-bg2 p-4">
            {steps.map((s, i) => (
              <li key={s} className="flex items-start gap-3 text-[15px]">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-white">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </Section>

        <Section title="Summary">
          <div className="space-y-2 rounded-2xl bg-bg2 p-4 text-sm">
            {order.lines.map((l, i) => (
              <div key={i} className="flex justify-between gap-3">
                <span className="min-w-0 truncate">
                  {l.name}
                  {l.qty > 1 ? ` × ${l.qty}` : ""}{l.detail ? <span className="block text-xs text-hint">{l.detail}</span> : null}
                </span>
                <span className="shrink-0 tabular-nums">{money(l.price * l.qty)}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-sep pt-2 text-base font-bold">
              <span>Total</span>
              <span className="tabular-nums">{money(order.total)}</span>
            </div>
          </div>
        </Section>
      </main>

      <BottomAction text={inTG ? "Done" : "Back to showroom"} onClick={() => (tg ? tg.close() : router.replace("/"))} />
    </>
  );
}
