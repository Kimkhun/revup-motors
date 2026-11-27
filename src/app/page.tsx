import { Suspense } from "react";
import { connection } from "next/server";
import { publicListings } from "@/lib/inventory";
import { Showroom } from "@/components/showroom";

export default async function Home() {
  await connection(); // inventory changes at runtime (orders, admin edits)
  const listings = await publicListings();
  return (
    <Suspense>
      <Showroom listings={listings} />
    </Suspense>
  );
}
