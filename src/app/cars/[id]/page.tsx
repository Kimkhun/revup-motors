import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { gallery, getModel, reviews } from "@/lib/catalog";
import { getListing, publicListings } from "@/lib/inventory";
import { CarDetail } from "@/components/car-detail";

export async function generateMetadata(props: PageProps<"/cars/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const l = await getListing(id);
  return l ? { title: `${l.year} ${l.title} ${l.trim.name} · RevUp Motors`, description: l.trim.features.join(", "), openGraph: { images: [l.photoSrc] } } : {};
}

export default async function CarPage(props: PageProps<"/cars/[id]">) {
  await connection();
  const { id } = await props.params;
  const listing = await getListing(id);
  if (!listing || listing.status === "sold") notFound();
  const model = getModel(listing.modelId)!;
  const all = await publicListings();

  const siblings = all.filter((l) => l.modelId === listing.modelId && l.id !== listing.id);
  const similar = all
    .filter((l) => l.modelId !== listing.modelId && l.body === listing.body && Math.abs(l.price - listing.price) / listing.price < 0.3)
    .sort((a, b) => Math.abs(a.price - listing.price) - Math.abs(b.price - listing.price))
    .filter((l, i, arr) => arr.findIndex((x) => x.modelId === l.modelId) === i) // one per model
    .slice(0, 8);

  return <CarDetail listing={listing} model={model} photos={gallery(listing)} reviews={reviews[listing.modelId] ?? []} siblings={siblings} similar={similar} />;
}
