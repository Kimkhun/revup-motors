"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Phone, Truck } from "lucide-react";
import { FULFILMENT, PAYMENTS, money } from "@/lib/catalog";
import type { Fulfilment, Payment } from "@/lib/types";
import { useCart } from "@/components/cart-provider";
import { haptic, showAlert, useTelegram } from "@/components/telegram-provider";
import { BottomAction } from "@/components/telegram-buttons";
import { Header, Section } from "@/components/ui";

interface Form {
  name: string;
  phone: string;
  fulfilment: Fulfilment;
  address: string;
  payment: Payment;
  note: string;
}

const PAYMENT_HINTS: Record<Payment, string> = {
  cash: "Pay when you visit or at handover",
  bank: "ABA, ACLEDA, Wing or any KHQR app",
  installment: "Partner bank finance, we'll call you",
};

const PROFILE_KEY = "revup-profile";
const input =
  "h-12 w-full rounded-xl bg-bg px-3.5 text-base outline-none ring-1 ring-sep transition focus:ring-2 focus:ring-accent placeholder:text-hint";

export default function CheckoutPage() {
  const router = useRouter();
  const { tg, inTG, user } = useTelegram();
  const { items, total, clear, hydrated } = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Form>({ name: "", phone: "", fulfilment: "pickup", address: "", payment: "cash", note: "" });
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  // Prefill from a previous order, or from the Telegram profile.
  useEffect(() => {
    const t = setTimeout(() => {
      let saved: Partial<Form> = {};
      try {
        saved = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? "{}");
      } catch {}
      const tgName = user ? [user.first_name, user.last_name].filter(Boolean).join(" ") : "";
      setForm((f) => ({ ...f, name: saved.name || tgName || f.name, phone: saved.phone || f.phone, address: saved.address || f.address }));
    }, 0);
    return () => clearTimeout(t);
  }, [user]);

  // Nothing to check out (e.g. reloaded after ordering): back to the cart.
  useEffect(() => {
    if (hydrated && items.length === 0 && !busy) router.replace("/cart");
  }, [hydrated, items.length, busy, router]);

  const canShareContact = inTG && tg?.isVersionAtLeast("6.9") && typeof tg.requestContact === "function";
  const shareContact = () =>
    tg?.requestContact?.((ok, res) => {
      const p = res?.responseUnsafe?.contact?.phone_number;
      if (ok && p) set("phone", p.startsWith("+") ? p : `+${p}`);
    });

  const whatsapp = !inTG && Boolean(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER);

  async function placeOrder() {
    if (busy) return;
    const problem = !form.name.trim()
      ? "Please enter your name."
      : !/^\+?[\d\s()-]{6,20}$/.test(form.phone.trim())
        ? "Please enter a valid phone number."
        : form.fulfilment === "delivery" && !form.address.trim()
          ? "Please enter a delivery address."
          : "";
    if (problem) {
      setError(problem);
      haptic.error();
      return;
    }
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ id: i.id, kind: i.kind, qty: i.qty })),
          customer: form,
          initData: tg?.initData,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not place your order. Please try again.");

      try {
        localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: form.name, phone: form.phone, address: form.address }));
        sessionStorage.setItem(
          "revup-last-order",
          JSON.stringify({
            ...data,
            fulfilment: form.fulfilment,
            lines: items.map((i) => ({ name: i.name, detail: i.detail, qty: i.qty, price: i.price })),
          }),
        );
      } catch {}
      haptic.success();
      router.replace("/success");
      clear();
    } catch (e) {
      haptic.error();
      showAlert((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <Header title="Checkout" back />
      <main className="mx-auto max-w-xl px-4 pb-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            placeOrder();
          }}
          noValidate
        >
          <Section title="Contact">
            <div className="space-y-3 rounded-2xl bg-bg2 p-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Full name</span>
                <input className={input} value={form.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" placeholder="Sok Dara" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Phone number</span>
                <input
                  className={input}
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+855 12 345 678"
                />
              </label>
              {canShareContact && (
                <button type="button" onClick={shareContact} className="pressable flex items-center gap-2 text-sm font-medium text-link">
                  <Phone className="size-4" /> Use my Telegram phone number
                </button>
              )}
            </div>
          </Section>

          <Section title="Receive your order">
            <div className="grid grid-cols-2 gap-3">
              {(Object.keys(FULFILMENT) as Fulfilment[]).map((k) => {
                const Icon = k === "pickup" ? Building2 : Truck;
                const on = form.fulfilment === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      haptic.select();
                      set("fulfilment", k);
                    }}
                    aria-pressed={on}
                    className={`pressable flex flex-col items-start gap-2 rounded-2xl p-4 text-left ring-2 transition ${
                      on ? "bg-accent/10 ring-accent" : "bg-bg2 ring-transparent"
                    }`}
                  >
                    <Icon className={`size-5 ${on ? "text-accent" : "text-hint"}`} />
                    <span className="text-sm font-semibold">{FULFILMENT[k]}</span>
                    <span className="text-xs text-hint">{k === "pickup" ? "Free · Street 271, PP" : "Free in Phnom Penh"}</span>
                  </button>
                );
              })}
            </div>
            {form.fulfilment === "delivery" && (
              <label className="animate-pop-in mt-3 block rounded-2xl bg-bg2 p-4">
                <span className="mb-1.5 block text-sm font-medium">Delivery address</span>
                <textarea
                  className={`${input} h-auto min-h-20 py-3`}
                  value={form.address}
                  onChange={(e) => set("address", e.target.value)}
                  autoComplete="street-address"
                  placeholder="House, street, sangkat, khan"
                />
              </label>
            )}
          </Section>

          <Section title="Payment">
            <div className="divide-y divide-sep overflow-hidden rounded-2xl bg-bg2">
              {(Object.keys(PAYMENTS) as Payment[]).map((k) => (
                <label key={k} className="flex cursor-pointer items-center gap-3 p-4">
                  <input
                    type="radio"
                    name="payment"
                    checked={form.payment === k}
                    onChange={() => {
                      haptic.select();
                      set("payment", k);
                    }}
                    className="size-5 accent-[var(--accent)]"
                  />
                  <span className="flex-1">
                    <span className="block text-[15px] font-medium">{PAYMENTS[k]}</span>
                    <span className="block text-xs text-hint">{PAYMENT_HINTS[k]}</span>
                  </span>
                </label>
              ))}
            </div>
          </Section>

          <Section title="Note (optional)">
            <textarea
              className={`${input} h-auto min-h-20 bg-bg2 py-3 ring-0`}
              value={form.note}
              onChange={(e) => set("note", e.target.value)}
              placeholder="Preferred test-drive time, trade-in, questions…"
            />
          </Section>

          <Section title="Order summary">
            <div className="space-y-2 rounded-2xl bg-bg2 p-4 text-sm">
              {items.map((i) => (
                <div key={i.id} className="flex justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate">
                      {i.name}
                      {i.qty > 1 ? ` × ${i.qty}` : ""}
                    </span>
                    <span className="block truncate text-xs text-hint">{i.detail}</span>
                  </span>
                  <span className="shrink-0 tabular-nums">{money(i.price * i.qty)}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-sep pt-2 text-base font-bold">
                <span>Total</span>
                <span className="tabular-nums">{money(total)}</span>
              </div>
            </div>
          </Section>

          {error && <p className="mt-4 rounded-xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">{error}</p>}
          {whatsapp && <p className="mt-4 text-center text-xs text-hint">We&apos;ll open WhatsApp with your order so you can send it to us.</p>}
          <button type="submit" hidden />
        </form>
      </main>

      <BottomAction
        text={`${whatsapp ? "Order via WhatsApp" : "Place order"} · ${money(total)}`}
        loading={busy}
        onClick={placeOrder}
      />
    </>
  );
}
