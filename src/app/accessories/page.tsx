"use client";

import { useRouter } from "next/navigation";
import { accessories, MAX_QTY, money } from "@/lib/catalog";
import { useCart } from "@/components/cart-provider";
import { haptic } from "@/components/telegram-provider";
import { BottomAction } from "@/components/telegram-buttons";
import { AccessoryIcon, Header, Stepper } from "@/components/ui";

export default function AccessoriesPage() {
  const router = useRouter();
  const { items, add, setQty, count, total } = useCart();

  return (
    <>
      <Header title="Chargers & accessories" back />
      <main className="mx-auto max-w-xl px-4 pt-4 pb-6">
        <p className="px-1 text-sm text-hint">Fitted at our service centre, or delivered with your new car.</p>
        <ul className="mt-4 space-y-3">
          {accessories.map((a) => {
            const line = items.find((i) => i.id === a.id);
            return (
              <li key={a.id} className="flex gap-3 rounded-2xl bg-bg2 p-4">
                <AccessoryIcon icon={a.icon} className="size-14" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{a.name}</p>
                  <p className="text-xs text-hint">{a.tagline}</p>
                  <p className="mt-1.5 text-sm leading-snug text-fg/80">{a.description}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-semibold tabular-nums">{money(a.price)}</span>
                    {line ? (
                      <Stepper
                        qty={line.qty}
                        max={MAX_QTY.accessory}
                        onChange={(q) => {
                          haptic.tap();
                          setQty(a.id, q);
                        }}
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          haptic.tap();
                          add({ id: a.id, kind: "accessory", name: a.name, detail: a.tagline, price: a.price, icon: a.icon });
                        }}
                        className="pressable h-8 rounded-full bg-accent/10 px-4 text-sm font-semibold text-accent"
                      >
                        Add
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </main>
      <BottomAction hidden={count === 0} text={`View cart · ${count} · ${money(total)}`} onClick={() => router.push("/cart")} />
    </>
  );
}
