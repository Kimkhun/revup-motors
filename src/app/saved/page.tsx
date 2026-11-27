import { Suspense } from "react";
import { connection } from "next/server";
import { publicListings } from "@/lib/inventory";
import { SavedView } from "@/components/saved-view";

export const metadata = { title: "Saved cars · RevUp Motors" };

export default async function SavedPage() {
  await connection();
  return (
    <Suspense>
      <SavedView listings={await publicListings()} />
    </Suspense>
  );
}
