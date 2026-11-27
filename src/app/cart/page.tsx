"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, Trash2 } from "lucide-react";
import { MAX_QTY, money } from "@/lib/catalog";
import { useCart } from "@/components/cart-provider";
import { haptic } from "@/components/telegram-provider";
import { BottomAction } from "@/components/telegram-buttons";
import { AccessoryIcon, Header, Stepper, StudioImage } from "@/components/ui";

export default function CartPage() {
  const router = useRouter();
  const { items, total, count, setQty, hydrated } = useCart();
  const cars = items.filter((i) => i.kind === "listing").length;

  return (
    <>
      <Header title="Your cart" back />
      <main className="mx-auto max-w-xl px-4 pt-4 pb-6">
        {hydrated && items.length === 0 ? (
          <div className="animate-pop-in flex flex-col items-center py-20 text-center">
            <div className="grid size-20 place-items-center rounded-full bg-bg2 text-4xl">🛒</div>
            <h2 className="mt-4 text-lg font-semibold">Your cart is empty</h2>
            <p className="mt-1 text-sm text-hint">Reserve a car or add a few accessories to get started.</p>
            <Link href="/" className="pressable mt-6 rounded-full bg-accent px-6 py-2.5 font-semibold text-accent-fg">
              Browse cars
            </Link>
          </div>
        ) : (
          <>
            <ul className="space-y-3">
              {items.map((item) => (
                <li key={item.id} className="animate-pop-in flex gap-3 rounded-2xl bg-bg2 p-3">
                  {item.kind === "listing" ? (
                    <Link href={`/cars/${item.id}`} className="w-24 shrink-0 overflow-hidden rounded-xl">
                      <StudioImage src={item.image ?? ""} alt="" className="aspect-[4/3]" />
                    </Link>
                  ) : (
                    <AccessoryIcon icon={item.icon ?? "sparkles"} className="size-[72px]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{item.name}</p>
                    <p className="truncate text-xs text-hint">{item.detail}</p>
                    <div className="mt-2 flex items-center justify-between">
                      {item.kind === "accessory" ? (
                        <Stepper
                          qty={item.qty}
                          max={MAX_QTY.accessory}
                          onChange={(q) => {
                            haptic.tap();
                            setQty(item.id, q);
                          }}
                        />
                      ) : (
                        <span className="text-xs text-hint">1 vehicle</span>
                      )}
                      <span className="font-semibold tabular-nums">{money(item.price * item.qty)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => {
                      haptic.tap();
                      setQty(item.id, 0);
                    }}
                    className="pressable -mt-1 -mr-1 grid size-8 shrink-0 place-items-center text-hint"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>

            {items.length > 0 && (
              <>
                <div className="mt-4 space-y-2 rounded-2xl bg-bg2 p-4 text-[15px]">
                  <div className="flex justify-between">
                    <span className="text-hint">Subtotal ({count} items)</span>
                    <span className="tabular-nums">{money(total)}</span>
                  </div>
                  {cars > 0 && (
                    <div className="flex justify-between">
                      <span className="text-hint">Registration &amp; plates</span>
                      <span className="text-hint">Quoted on call</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-sep pt-2 text-lg font-bold">
                    <span>Total</span>
                    <span className="tabular-nums">{money(total)}</span>
                  </div>
                </div>
                <p className="mt-4 flex items-start gap-2 px-1 text-xs text-hint">
                  <ShieldCheck className="size-4 shrink-0 text-accent" />
                  No payment now. Placing the order reserves {cars === 1 ? "the car" : cars > 1 ? "the cars" : "your items"} while our team calls to confirm and arrange payment.
                </p>
              </>
            )}
          </>
        )}
      </main>

      <BottomAction hidden={items.length === 0} text={`Checkout · ${money(total)}`} onClick={() => router.push("/checkout")} />
    </>
  );
}
