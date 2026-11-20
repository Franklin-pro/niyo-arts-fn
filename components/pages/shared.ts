
"use client";

import { useEffect, useState } from "react";
import { getProductGallery } from "@/services/api";
import type {
  ApiArtist,
  ApiCollection,
  ApiProduct,
  ProductImages,
} from "@/services/api";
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

const ARTIST_PLACEHOLDER_IMAGE = "/placeholder-user.jpg";

/**
 * Convert API product to frontend Product.
 */
export function toProduct(product: ApiProduct): Product {
  const artist = product.artist;

  return {
    slug: product.slug,
    title: product.title,
    artist: artist?.name || "Unknown artist",
    artistSlug: artist?.slug || "",
    artistImage:
      artist?.imageUrl || ARTIST_PLACEHOLDER_IMAGE,
    type: product.medium || product.type || "",
    category: product.category ?? "",
    price: product.price,
    currency: product.currency,
    image:
      product.images?.front ||
      product.imageUrl,
    images: product.images,
    gallery: getProductGallery(product),
    sold: product.availability === "sold",
    size: product.size,
    description: product.description,
  };
}

/**
 * Format price.
 */
export function formatPrice(
  price: number,
  currency = "USD"
): string {
  return currency === "USD"
    ? `$${price.toLocaleString()}`
    : `${currency} ${price.toLocaleString()}`;
}

/**
 * Convert API collection to frontend Collection.
 */
export function toCollection(
  collection: ApiCollection
): Collection {
  return {
    slug: collection.slug,
    title: collection.title,
    line: collection.line,
    text: collection.description,
    image: collection.imageUrl,
    products: collection.products.map(toProduct),
  };
}

/**
 * Convert API artist to frontend Artist.
 */
export function toArtist(
  artist: ApiArtist
): Artist {
  return {
    slug: artist.slug,
    name: artist.name,
    location: artist.location,
    medium: artist.medium,
    bio: artist.bio || "",
    image:
      artist.imageUrl ||
      ARTIST_PLACEHOLDER_IMAGE,
    products: artist.products.map(toProduct),
    workCount: artist.workCount,
    startingPrice: artist.startingPrice,
  };
}

/**
 * Generic resource hook.
 *
 * The `load` function should be memoized with
 * `useCallback` in the component that uses this hook.
 */
export function useResource<T>(
  load: () => Promise<T>
) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    load()
      .then((result) => {
        if (cancelled) {
          return;
        }

        setData(result);
        setError("");
      })
      .catch((reason: unknown) => {
        if (cancelled) {
          return;
        }

        setError(
          reason instanceof Error
            ? reason.message
            : "Unable to load data."
        );
      })
      .finally(() => {
        if (cancelled) {
          return;
        }

        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [load]);

  return {
    data,
    error,
    loading,
  };
}

/**
 * Main navigation.
 */
export const nav = [
  ["Home", "/"],
  ["Artists", "/artists"],
  ["Art Gallery", "/gallery"],
  ["Niyo Art Café", "/cafe"],
  ["Niyo Foundation", "/foundation"],
];

/**
 * Group cart products by slug
 * and calculate quantity.
 */
export function groupCartItems(
  items: CartProduct[]
) {
  const groups = new Map<
    string,
    {
      product: CartProduct;
      quantity: number;
    }
  >();

  items.forEach((product) => {
    const existing = groups.get(product.slug);

    if (existing) {
      existing.quantity += 1;
    } else {
      groups.set(product.slug, {
        product,
        quantity: 1,
      });
    }
  });

  return Array.from(groups.values());
}
