import Image from "next/image";
import credits from "@/data/credits.json";
import { getModel } from "@/lib/catalog";
import { Header } from "@/components/ui";

export const metadata = { title: "Photo credits · RevUp Motors" };

export default function CreditsPage() {
  const sorted = [...credits].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  return (
    <>
      <Header title="Photo credits" back />
      <main className="mx-auto max-w-xl px-4 pt-4 pb-10">
        <p className="text-sm text-hint">
          All {credits.length} car photos come from Wikimedia Commons under free licences (CC0, CC BY, CC BY-SA). Backgrounds were removed for the
          catalogue view. Thank you to the photographers below.
        </p>
        <ul className="mt-4 divide-y divide-sep overflow-hidden rounded-2xl bg-bg2">
          {sorted.map((c) => {
            const m = getModel(c.id.split("/")[0]);
            return (
              <li key={c.id} className="flex gap-3 p-3">
                <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg">
                  <Image src={`/cars/${c.id}.jpg`} alt="" fill sizes="64px" className="object-cover" />
                </div>
                <div className="min-w-0 text-sm">
                  <p className="font-medium">{m ? `${m.brand} ${m.model}` : c.id}</p>
                  <p className="truncate text-hint">
                    {c.artist} ·{" "}
                    {c.licenseUrl ? (
                      <a href={c.licenseUrl} target="_blank" rel="noopener" className="text-link">
                        {c.license}
                      </a>
                    ) : (
                      c.license
                    )}
                  </p>
                  <a href={c.source} target="_blank" rel="noopener" className="block truncate text-xs text-link">
                    {c.title.replace(/^File:/, "")}
                  </a>
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </>
  );
}
