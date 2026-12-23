"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Alert, Carousel, Empty, Spin } from "antd";
import { ArrowRightOutlined } from "@ant-design/icons";
import { getArtists, getCafeGallery, getCollections, getProducts } from "@/services/api";
import { ProductCard } from "./catalog-pages";
import { toCollection, toProduct } from "./shared";
import type { Collection, Product } from "./shared";

const HOME_COLLECTIONS_SESSION_KEY = "niyo-home-collection-slugs-v1";

function getHomeCollections(collections: Collection[]) {
  const ordered = [...collections].sort((left, right) => left.slug.localeCompare(right.slug));
  let selectedSlugs: string[] = [];

  try {
    const stored = window.sessionStorage.getItem(HOME_COLLECTIONS_SESSION_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : null;
    if (Array.isArray(parsed)) selectedSlugs = parsed.filter((slug): slug is string => typeof slug === "string");
  } catch {
    // Storage may be unavailable; deterministic ordering below still keeps the selection stable.
  }

  const selected = selectedSlugs
    .map((slug) => ordered.find((collection) => collection.slug === slug))
    .filter((collection): collection is Collection => Boolean(collection));
  for (const collection of ordered) {
    if (selected.length >= 3) break;
    if (!selected.some((item) => item.slug === collection.slug)) selected.push(collection);
  }

  try {
    window.sessionStorage.setItem(HOME_COLLECTIONS_SESSION_KEY, JSON.stringify(selected.map((collection) => collection.slug)));
  } catch {
    // The current page still uses the same deterministic selection without storage.
  }

  return selected;
}
import missionImage from "../../images/mission.jpeg";
import galleryHero from "../../images/herov1.jpeg";
import cafeHero from "../../images/overview.jpg";


export function HomePage({
  onAdd,
  adding,
}: {
  onAdd: (product: Product) => Promise<void>;
  adding: boolean;
}) {
  const [data, setData] = useState<{ products: Product[]; collections: Collection[] } | null>(null);
  const [heroArtworks, setHeroArtworks] = useState<Product[]>([]);
  const [heroArtworkIndex, setHeroArtworkIndex] = useState(0);
  const [heroArtworkPage, setHeroArtworkPage] = useState(1);
  const [heroArtworkPages, setHeroArtworkPages] = useState(1);
  const [error, setError] = useState("");
  const items = data?.collections?.slice(0, 3) ?? [];
  const [loading, setLoading] = useState(true);
  const [cafeImage, setCafeImage] = useState("");
  const [artists, setArtists] = useState<{ slug: string; name: string; image: string; bio: string }[]>([]);
  const [artistIndex, setArtistIndex] = useState(0);

  useEffect(() => {
    if (artists.length < 2) return;
    const timer = window.setInterval(() => setArtistIndex((index) => (index + 1) % artists.length), 5000);
    return () => window.clearInterval(timer);
  }, [artists.length]);

  useEffect(() => {
    let active = true;
    // Optional: artists with a real portrait for the mission section. Failure keeps the static image.
    getArtists()
      .then(({ data: list }) => {
        if (!active) return;
        setArtists(
          list
            .filter((artist) => artist.imageUrl)
            .map((artist) => ({
              slug: artist.slug,
              name: artist.name,
              image: artist.imageUrl as string,
              // Bios may contain HTML; keep plain text only so it can be truncated.
              bio: new DOMParser().parseFromString(artist.bio || "", "text/html").body.textContent?.trim() ?? "",
            })),
        );
      })
      .catch(() => { /* static mission image stays */ });
    // Optional: the newest cafe gallery photo. Failure keeps the static cafe image.
    getCafeGallery()
      .then(({ data: images }) => {
        if (!active) return;
        const usable = images
          .filter((image) => (image.imageUrl || image.url) && image.status !== "draft")
          .sort((a, b) => (Date.parse(b.createdAt ?? "") || 0) - (Date.parse(a.createdAt ?? "") || 0));
        const url = usable[0]?.imageUrl || usable[0]?.url;
        if (url) setCafeImage(url);
      })
      .catch(() => { /* static fallback image stays */ });
    Promise.all([getProducts({ limit: 4 }), getCollections()])
      .then(([productResult, collectionResult]) => {
        if (!active) return;
        const products = productResult.data.map(toProduct);
        setHeroArtworks(products.filter((product) => product.image));
        setHeroArtworkPages(productResult.pagination.pages);
        setData({
          products,
          collections: getHomeCollections(collectionResult.data.map(toCollection)),
        });
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Unable to load home page artwork.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const heroArtwork = heroArtworks[heroArtworkIndex];

  const advanceHeroArtwork = async () => {
    if (!heroArtworks.length) return;
    const nextIndex = heroArtworkIndex + 1;
    if (nextIndex < heroArtworks.length) {
      setHeroArtworkIndex(nextIndex);
      return;
    }

    const nextPage = heroArtworkPage + 1;
    if (nextPage > heroArtworkPages) {
      setHeroArtworkIndex(0);
      return;
    }

    try {
      const result = await getProducts({ page: nextPage, limit: 4 });
      const nextArtworks = result.data.map(toProduct).filter((product) => product.image);
      setHeroArtworkPage(nextPage);
      if (nextArtworks.length) {
        setHeroArtworks((current) => [...current, ...nextArtworks]);
        setHeroArtworkIndex(nextIndex);
      } else {
        setHeroArtworkIndex(0);
      }
    } catch {
      setHeroArtworkIndex(0);
    }
  };
  return (
    <>
     <Carousel className="hero-carousel" effect="fade" autoplay={{ dotDuration: true }} autoplaySpeed={5000} beforeChange={(current, next) => { if (current === 1 && next === 0) void advanceHeroArtwork(); }}>
<div>
    <section className="hero-section">
      <div className="hero-copy">
        <>
          {/* <p className="eyebrow">Niyo Arts Center · Kigali, Rwanda</p> */}
          <h1>Discover the gallery.</h1>
          <p className="hero-description">
           Our beautiful Gallery hosts more than 30+ artists in residence from the Great Lakes region. Enjoy our master art pieces. We appreciate your visit!.
          </p>
          <Link className="circle-link" href="/gallery" aria-label="Visit the gallery">
            Visit gallery <ArrowRightOutlined />
          </Link>
        </>
      </div>

      <div className="hero-image-wrap">
        <Image
          key={heroArtwork?.slug ?? "gallery-fallback-image"}
          className="hero-artwork-image"
          src={heroArtwork?.image || galleryHero}
          alt="Artists and artwork at Niyo Arts Center in Kigali"
          fill
          priority
          unoptimized={Boolean(heroArtwork)}
          sizes="(min-width: 960px) 58vw, 100vw"
          style={{ objectFit: "cover" }}
        />
  <div className="image-caption">
  <span>{heroArtwork?.artist ?? "Niyo Arts Center"}</span>
  <span>Kigali, Rwanda</span>
</div>
      </div>
    </section>
  </div>

  <div>
    <section className="hero-section">
      <div className="hero-copy">
        {/* <p className="eyebrow">Niyo Art Cafe · Kigali, Rwanda</p> */}
        <h1>Make room for creativity</h1>
        <p className="hero-description">
           Savor authentic Rwandan coffee at Niyo Art Café where 40% of profits directly support the Niyo Foundation.
        </p>
        <Link className="circle-link" href="/cafe" aria-label="Visit Niyo Art Cafe">
          Visit Café <ArrowRightOutlined />
        </Link>
      </div>

      <div className="hero-image-wrap cafe-hero-image">
        <Image
          src={cafeImage || cafeHero}
          alt="Inside Niyo Art Cafe"
          fill
          unoptimized={Boolean(cafeImage)}
          sizes="(min-width: 960px) 58vw, 100vw"
          style={{ objectFit: "cover" }}
        />
        <div className="image-caption">
          <span>Niyo Art Cafe</span>
          <span>Rwandan coffee · Art · Community</span>
        </div>
      </div>
    </section>
  </div>
</Carousel>
      <section className="intro-section">
        <p className="section-kicker">Our artists</p>
        <div className="intro-copy">
          {artists.length ? (
            <div key={artists[artistIndex].slug} className="intro-fade" aria-live="off">
              <h2>{artists[artistIndex].name}</h2>
              <p className="intro-text intro-bio">
                {artists[artistIndex].bio || "Artist at Niyo Arts Center, Kigali."}
              </p>
            </div>
          ) : (
            <>
              <h2>A space for Rwandan creative artists.</h2>
              <p className="intro-text">
                Niyo Arts Center provides a space for Rwandan creative artists to explore their talents and express themselves freely.
              </p>
            </>
          )}
          <Link className="text-link" href={artists.length ? `/artists/${artists[artistIndex].slug}` : "/artists"}>
            {artists.length ? "View profile" : "Meet our artists"} <ArrowRightOutlined />
          </Link>
        </div>
        {artists.length ? (
          <div className="intro-image intro-image--rotator">
            {artists.map((artist, index) => (
              <Image
                key={artist.slug}
                className={index === artistIndex ? "is-active" : undefined}
                src={artist.image}
                alt={index === artistIndex ? `Portrait of ${artist.name}` : ""}
                aria-hidden={index !== artistIndex}
                fill
                unoptimized
                sizes="(min-width: 960px) 42vw, 100vw"
              />
            ))}
            <Link
              className="intro-artist-caption"
              href={`/artists/${artists[artistIndex].slug}`}
              aria-live="off"
            >
              <small>Artist at Niyo</small>
              <strong>{artists[artistIndex].name}</strong>
            </Link>
          </div>
        ) : (
          <div className="intro-image">
            <Image
              src={missionImage}
              alt="Artists performing at Niyo Arts Center"
              sizes="(min-width: 960px) 42vw, 100vw"
            />
          </div>
        )}
      </section>
      <section className="cafe-section">
        <p className="section-kicker">Niyo Art Cafe</p>
        <div>
          <h2>Our coffee evokes creativity.</h2>
          <p>
            Enjoy coffee from Rwanda at Niyo Art Cafe. Forty percent of café profits support Niyo Foundation, which supports women and children living in poverty in Rwanda.
          </p>
          <Link className="text-link" href="/contact">Visit us in Kigali <ArrowRightOutlined /></Link>
        </div>
      </section>


<section className="collection-section" aria-labelledby="curated-works-title">
  <div className="section-heading">
    <div>
      <p className="section-kicker">Niyo Arts Center</p>
      <h2 id="curated-works-title">Curated Works</h2>
    </div>
    <Link className="text-link" href="/collections">
      View Curated Works <ArrowRightOutlined />
    </Link>
  </div>

  {items.length > 0 ? (
    <div className="collection-grid" data-count={items.length}>
      {items.map((collection, index) => (
        <Link
          key={collection.slug}
          href={`/collections/${collection.slug}`}
          className={`collection-card${index === 0 ? " collection-card--feature" : ""}`}
        >
          <div className="collection-image">
            <Image
              src={collection.image}
              alt={`${collection.title} collection`}
              fill
              sizes="(max-width: 600px) 100vw, (max-width: 960px) 50vw, 58vw"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="collection-meta">
            <p>{collection.title}</p>
            <h3>{collection.line}</h3>
            <ArrowRightOutlined />
          </div>
        </Link>
      ))}
    </div>
  ) : (
    !loading && (
      <div className="collection-empty">
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No collections available yet"
        />
      </div>
    )
  )}
</section>
      <section className="works-section">
        <div className="section-heading">
          <div>
            <p className="section-kicker">From the gallery</p>
            <h2>Available artwork</h2>
          </div>
          <Link className="text-link" href="/shop">View all artwork <ArrowRightOutlined /></Link>
        </div>
        {loading && <div role="status"><Spin size="small" /> Loading selected artwork…</div>}
        {error && <Alert showIcon type="error" title={error} />}
        <div className="art-grid">
          {data?.products.slice(0, 4).map((product) => (
            <ProductCard key={product.slug} p={product} onAdd={onAdd} adding={adding} />
          ))}
        </div>
        {!data?.products?.length && !loading && (
          <div className="art-grid">
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No artwork available yet" />
          </div>
        )}
      </section>
    </>
  );
}
