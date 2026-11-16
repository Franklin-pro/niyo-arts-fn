"use client";

import { useEffect, useState } from "react";
import { getProductGallery } from "@/services/api";
import type { ApiArtist, ApiCollection, ApiProduct, ProductImages } from "@/services/api";
import type { CartProduct } from "@/components/site-provider";

export type Product = {
  slug: string;
  title: string;
  artist: string;
  artistSlug: string;
  artistImage: string;
  type: string;
  category: string;
  price: number;
  currency: string;
  image: string;
  images?: ProductImages | null;
  gallery: string[];
  sold: boolean;
  size?: string;
  description: string;
};

export type Collection = {
  slug: string;
  title: string;
  line: string;
  text: string;
  image: string;
  products: Product[];
};

export type Artist = {
  slug: string;
  name: string;
  location: string;
  medium: string;
  bio: string;
  image: string;
  products: Product[];
  workCount?: number;
  startingPrice?: number | null;
};

// Local placeholder used when an artist has no portrait. It replaces a hot-linked
// third-party image that was unreliable and not ours to serve.
const ARTIST_PLACEHOLDER_IMAGE = "/placeholder-user.jpg";

export function toProduct(product: ApiProduct): Product {
  const artist = product.artist;
  return {
    slug: product.slug,
    title: product.title,
    artist: artist?.name || "Unknown artist",
    artistSlug: artist?.slug || "",
    artistImage: artist?.imageUrl || ARTIST_PLACEHOLDER_IMAGE,
    type: product.medium || product.type || "",
    category: product.category ?? "",
    price: product.price,
    currency: product.currency,
    image: product.images?.front || product.imageUrl,
    images: product.images,
    gallery: getProductGallery(product),
    sold: product.availability === "sold",
    size: product.size,
    description: product.description,
  };
}

export function formatPrice(price: number, currency = "USD") {
  return currency === "USD" ? `$${price.toLocaleString()}` : `${currency} ${price.toLocaleString()}`;
}

export function toCollection(collection: ApiCollection): Collection {
  return {
    slug: collection.slug,
    title: collection.title,
    line: collection.line,
    text: collection.description,
    image: collection.imageUrl,
    products: collection.products.map(toProduct),
  };
}

export function toArtist(artist: ApiArtist): Artist {
  return {
    slug: artist.slug,
    name: artist.name,
    location: artist.location,
    medium: artist.medium,
    bio: artist.bio || "",
    image: artist.imageUrl || ARTIST_PLACEHOLDER_IMAGE,
    products: artist.products.map(toProduct),
    workCount: artist.workCount,
    startingPrice: artist.startingPrice,
  };
}

export function useResource<T>(load: () => Promise<T>, dependencies: React.DependencyList) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [previousDependencies, setPreviousDependencies] = useState(dependencies);

  // Clear the previous result during render when the inputs change, so data from
  // another record or account is never shown.
  if (
    previousDependencies.length !== dependencies.length ||
    previousDependencies.some((value, index) => !Object.is(value, dependencies[index]))
  ) {
    setPreviousDependencies(dependencies);
    setData(null);
    setLoading(true);
    setError("");
  }

  useEffect(() => {
    let current = true;
    load()
      .then((result) => {
        if (current) setData(result);
      })
      .catch((reason: unknown) => {
        if (current) setError(reason instanceof Error ? reason.message : "Unable to load data.");
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, dependencies);

  return { data, error, loading };
}

export const nav = [
  ["Home", "/"],
  ["Artists", "/artists"],
  ["Art Gallery", "/gallery"],
  ["Niyo Art Café", "/cafe"],
  ["Niyo Foundation", "/foundation"],
];

export function groupCartItems(items: CartProduct[]) {
  const groups = new Map<string, { product: CartProduct; quantity: number }>();
  items.forEach((product) => {
    const g = groups.get(product.slug);
    if (g) g.quantity += 1;
    else groups.set(product.slug, { product, quantity: 1 });
  });
  return Array.from(groups.values());
}
