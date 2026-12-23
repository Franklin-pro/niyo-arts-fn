"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Alert, App, Button, Empty, Input, Pagination, Spin } from "antd";
import {
  ArrowLeftOutlined, ArrowUpOutlined, ControlOutlined, DownOutlined, HeartOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { getArtist, getArtists, getCollection, getCollections, getProduct, getProducts } from "@/services/api";
import type { ProductQuery } from "@/services/api";
import type { Product } from "./shared";
import { formatPrice, toArtist, toCollection, toProduct, useResource } from "./shared";
import { ShoppingBag } from "lucide-react";
import { ProductDescription } from "@/components/product-description";

const AVATAR_FALLBACK = "https://static.vecteezy.com/system/resources/previews/067/213/562/non_2x/simple-male-avatar-icon-flat-design-profile-picture-free-vector.jpg";

export function ProductCard({ p, onAdd, adding }: { p: Product; onAdd: (p: Product) => Promise<void>; adding: boolean }) {
  const [liked, setLiked] = useState(false);
  const [addPending, setAddPending] = useState(false);
  const { message } = App.useApp();
  const isAdding = adding || addPending;
  const handleAdd = async () => {
    if (isAdding) return;
    setAddPending(true);
    try {
      await onAdd(p);
    } catch (reason) {
      message.error(reason instanceof Error ? reason.message : "Unable to add this work to your cart.");
    } finally {
      setAddPending(false);
    }
  };
  return (
    <article className={`pc-card${p.sold ? " is-sold" : ""}`}>
      <div className="pc-media">
        {p.sold && (
          <span className="pc-badge"><i aria-hidden="true" />Sold</span>
        )}
        <Link href={`/gallery/${p.slug}`} className="pc-media-link" aria-label={`View ${p.title} by ${p.artist}`}>
          <Image className="pc-img pc-img-main" src={p.image} alt={p.title} width={480} height={600} unoptimized />
          {p.artistImage && (
            <Image
              className="pc-img pc-img-artist"
              src={p.artistImage}
              alt=""
              aria-hidden="true"
              width={480}
              height={600}
              unoptimized
            />
          )}
          <span className="pc-overlay" aria-hidden="true">
            <small>Artwork by</small>
            <strong>{p.artist}</strong>
          </span>
        </Link>
        <Button
          type="text"
          className={liked ? "pc-like is-liked" : "pc-like"}
          onClick={() => setLiked(!liked)}
          aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={liked}
          icon={<HeartOutlined />}
        />
      </div>
      <Link href={`/gallery/${p.slug}`} className="pc-caption">
        <h3 className="pc-title" title={p.title}>{p.title}</h3>
        <p className="pc-artist">{p.artist}</p>
        <p className="pc-size">{p.size}</p>
      </Link>
      <div className="pc-footer">
        <strong className="pc-price">{formatPrice(p.price, p.currency)}</strong>
        <Button className="pc-buy" loading={isAdding} disabled={isAdding || p.sold}
          onClick={() => { void handleAdd(); }}
          icon={!isAdding && !p.sold ? <ShoppingBag /> : undefined}>
          {p.sold ? "Sold" : isAdding ? "Buying…" : "Buy now"}
        </Button>
      </div>
    </article>
  );
}
export function Listing({ mode = "shop", onAdd, adding }: { mode?: string; onAdd: (p: Product) => Promise<void>; adding: boolean }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("Featured");
  const [page, setPage] = useState(1);
  const pageSize = 6;
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  // Search after the typing pauses, so each keystroke does not send a request.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Show the loading state as soon as the filters change (reset during render, not in the effect).
  const requestKey = JSON.stringify([debouncedQuery, category, sort, page]);
  const [loadedKey, setLoadedKey] = useState(requestKey);
  if (loadedKey !== requestKey) {
    setLoadedKey(requestKey);
    setLoading(true);
    setError("");
  }

  useEffect(() => {
    let current = true;
    const queryParams: ProductQuery = {
      q: debouncedQuery || undefined,
      category: category === "All" ? undefined : category,
      sort: sort === "Price: low to high" ? "price_asc" : sort === "Price: high to low" ? "price_desc" : "featured",
      page,
      limit: pageSize,
    };
    getProducts(queryParams)
      .then((result) => {
        if (!current) return;
        setProducts(result.data.map(toProduct));
        setTotal(result.pagination.total);
      })
      .catch((reason: unknown) => {
        if (current) setError(reason instanceof Error ? reason.message : "Unable to load artwork.");
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [debouncedQuery, category, sort, page]);

  return (
    <>
      <section className="page-intro">
        <p className="section-kicker">Niyo Arts / {mode}</p>
        <h1>{mode === "gallery" ? "A living archive." : "Find something to live with."}</h1>
        <p>Our beautiful Gallery hosts more than 30+ artists in residence from the Great Lakes region. Enjoy our master art pieces. We appreciate your visit!.</p>
      </section>
      <section className="listing">
        <div className="toolbar">
          <Input className="search-field antd-catalog-search" allowClear maxLength={120} prefix={<SearchOutlined />}
            value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search works or artists" />
          {/* <div className="filter-row">
            <Radio.Group value={category} optionType="button" buttonStyle="solid" options={["All", "Abstract", "Painting", "Digital", "Photography"].map((value) => ({ label: value, value }))}
              onChange={(event) => { setCategory(event.target.value); setPage(1); }} />
            <Select aria-label="Sort artwork" value={sort} onChange={(value) => { setSort(value); setPage(1); }}
              options={["Featured", "Price: low to high", "Price: high to low"].map((value) => ({ label: value, value }))} />
          </div> */}
        </div>
        {error && <Alert showIcon type="error" title={error} />}
        {loading ? (
          <div role="status"><Spin /> Loading artwork…</div>
        ) : products.length ? (
          <>
            <div className={`art-grid ${mode === "gallery" ? "gallery-masonry" : ""}`}>
              {products.map((p) => (
                <ProductCard key={p.slug} p={p} onAdd={onAdd} adding={adding} />
              ))}
            </div>
            <div className="art-pagination" aria-label="Artwork pages">
              <p>
                Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total} works
              </p>
              <Pagination current={page} total={total} pageSize={pageSize} showSizeChanger={false} onChange={setPage} />
            </div>
          </>
        ) : !error ? (
          <div className="empty-state">
            <Empty image={<ControlOutlined />} description="No works found. Try another search or remove a filter." />
          </div>
        ) : null}
      </section>
    </>
  );
}
// Replace the existing `ProductPage` function in your catalog file with this one.
// No new imports needed (uses Link, useState, Button, App, ArrowLeftOutlined, ArrowUpOutlined, DownOutlined already imported).

export function ProductPage({ slug, onAdd, adding }: { slug: string; onAdd: (p: Product) => Promise<void>; adding: boolean }) {
  const { message } = App.useApp();
  const [addPending, setAddPending] = useState(false);
  const [selectedImageView, setSelectedImageView] = useState("image-0");
  const loadProduct = useCallback(() => getProduct(slug).then((result) => toProduct(result.data)), [slug]);
  const { data: p, error, loading } = useResource(loadProduct);
  const isAdding = adding || addPending;
  const handleAdd = async () => {
    if (isAdding || !p) return;
    setAddPending(true);
    try {
      await onAdd(p);
    } catch (reason) {
      message.error(reason instanceof Error ? reason.message : "Unable to add this work to your cart.");
    } finally {
      setAddPending(false);
    }
  };

  if (loading) return <p className="page-intro" role="status">Loading artwork…</p>;
  if (error || !p)
    return (
      <section className="page-intro">
        <p className="section-kicker">Niyo Arts / Artwork</p>
        <h1>Artwork unavailable.</h1>
        <p role="alert">{error || "This artwork could not be found."}</p>
        <Link className="text-link" href="/shop">Back to the shop <ArrowUpOutlined /></Link>
      </section>
    );

  const productImages = p.gallery.map((src, index) => ({
    view: `image-${index}`,
    label: index === 0 ? "Front" : `View ${index + 1}`,
    src,
  }));
  // A product without any image URL still renders, using the neutral placeholder.
  const selectedImage = productImages.find((image) => image.view === selectedImageView) || productImages[0]
    || { view: "image-0", label: "Front", src: "/placeholder.jpg" };

  return (
    <section className="product-page">
      <Link className="back-link" href="/gallery">
        <ArrowLeftOutlined /> Back to gallery
      </Link>

      <div className="product-layout">
        {/* ---------- Images ---------- */}
        <div className="product-gallery">
          <div className="product-stage">
            <Image src={selectedImage.src} alt={`${p.title}, ${selectedImage.label.toLowerCase()} view`} width={1000} height={1250} style={{ height: "auto" }} unoptimized priority />
          </div>
          {productImages.length > 1 && (
            <div className="product-gallery-views" role="group" aria-label="Artwork views">
              {productImages.map((image) => (
                <button
                  key={image.view}
                  type="button"
                  className={selectedImage.view === image.view ? "selected" : ""}
                  aria-label={`Show ${image.label.toLowerCase()} view`}
                  aria-pressed={selectedImage.view === image.view}
                  onClick={() => setSelectedImageView(image.view)}
                >
                  <Image src={image.src} alt="image" width={200} height={200} style={{ height: "auto" }} unoptimized />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ---------- Info ---------- */}
        <div className="product-info">
          <p className="product-type">{p.type}{p.sold && <strong style={{ marginLeft: 12, color: "#b42318" }}>Sold</strong>}</p>
          <h1>{p.title}</h1>
          <p className="artist-name">
            by {p.artistSlug ? <Link href={`/artists/${p.artistSlug}`}>{p.artist}</Link> : p.artist}
          </p>
          
          <div className="product-section">
            <h2>About this work</h2>
            {p.description ? (
              <ProductDescription description={p.description} className="product-description" />
            ) : (
              <p className="product-description">No description provided.</p>
            )}
          </div>
              <dl className="product-facts">
            <div><dt className="font">Medium</dt><dd>{p.type}</dd></div>
              {p.size && <div><dt>Size</dt><dd>{p.size}</dd></div>}
            <div>
              <dt>Artist</dt>
              <dd>{p.artistSlug ? <Link href={`/artists/${p.artistSlug}`}>{p.artist}</Link> : p.artist}</dd>
            </div>
          </dl>

          <p className="product-price">
            <span className="currency">{p.currency}</span> {p.price.toLocaleString()}
          </p>

          <div className="product-buy">
            <Button
              className="button-link add-button"
              type="primary"
              size="large"
              loading={isAdding}
              disabled={isAdding || p.sold}
              onClick={() => { void handleAdd(); }}
              icon={!isAdding && !p.sold ? <ShoppingBag /> : undefined}
            >
              {p.sold ? "Sold" : isAdding ? "Buying…" : "Buy Now"}
            </Button>
            <p className="product-buy-note">
              {p.sold ? "This work has been sold." : "Ships within 3–5 business days. Secure checkout."}
            </p>
          </div>


      
        </div>
      </div>
    </section>
  );
}
export function Collections({ slug }: { slug?: string }) {
  const loadCollections = useCallback(async () => {
      if (slug) return [toCollection((await getCollection(slug)).data)];
      return (await getCollections()).data.map(toCollection);
    }, [slug]);
  const { data, error, loading } = useResource(loadCollections);
  return (
    <>
      <section className="page-intro">
        <p className="section-kicker">Niyo Arts / Curated Works</p>
        <h1>{slug ? data?.[0]?.title || "Collection" : "Ways of seeing."}</h1>
        <p>Themed selections from across the gallery, curated to help you find work that fits the way you live.</p>
      </section>
      <section className="collections-page">
        {loading && <p role="status">Loading Curated Works…</p>}
        {error && <p className="field-error" role="alert">{error}</p>}
        {data?.map((c, i) => (
            <article className={`collection-row ${i % 2 ? "reverse" : ""}`} key={c.title}>
              <Link href={`/collections/${c.slug}`} className="collection-row-image">
                <Image src={c.image} alt={c.title} width={800} height={1000} unoptimized />
              </Link>
              <div className="collection-row-body">
                <p className="section-kicker">
                  {c.products.length} {c.products.length === 1 ? "Art" : "Arts"}
                </p>
                <h2>{c.title}</h2>
                <p className="collection-line">{c.line}</p>
                <p className="collection-text">{c.text}</p>
                <div className="mini-works">
                  {c.products.map((w) => (
                    <Link href={`/gallery/${w.slug}`} className="mini-work" key={w.slug}>
                      <Image src={w.image} alt={w.title} width={400} height={400} style={{ height: "auto" }} unoptimized />
                      <span>{w.title}</span>
                      <small>{formatPrice(w.price, w.currency)}</small>
                    </Link>
                  ))}
                </div>
                <Link className="text-link" href={`/collections/${c.slug}`}>Shop the Curated Works <ArrowUpOutlined /></Link>
              </div>
            </article>
        ))}
      </section>
    </>
  );
}
export function Artists({ slug }: { slug?: string }) {
  const [page, setPage] = useState(1);
  const loadArtists = useCallback(async () => {
      if (slug) return [toArtist((await getArtist(slug)).data)];
      return (await getArtists()).data.map(toArtist);
    }, [slug]);
  const { data, error, loading } = useResource(loadArtists);

  if (slug) {
    const artist = data?.[0];
    if (loading) {
      return <section className="artists-page"><p role="status">Loading artist…</p></section>;
    }
    if (error || !artist) {
      return (
        <section className="artists-page">
          {error ? <p className="field-error" role="alert">{error}</p> : <Empty description="Artist not found" />}
          <Link className="text-link" href="/artists"><ArrowLeftOutlined /> Back to artists</Link>
        </section>
      );
    }

    return (
      <>
        <section className="artist-profile-page">
          <Link className="back-link" href="/artists"><ArrowLeftOutlined /> Back to artists</Link>
          <div className="artist-profile-showcase">
            <div className="artist-profile-image">
              <Image src={artist.image || AVATAR_FALLBACK} alt={`${artist.name} portrait`} width={800} height={1000} style={{ height: "auto" }} unoptimized />
            </div>
            <div className="artist-profile-info">
              <span className="artist-profile-label">Artist profile</span>
              <h1>{artist.name}</h1>
              <div className="artist-profile-tags">
                {artist.medium && <span>{artist.medium}</span>}
                {artist.location && <span>{artist.location}</span>}
              </div>
              {artist.bio ? <ProductDescription description={artist.bio} className="artist-profile-bio" /> : <p className="artist-profile-bio">No artist biography provided.</p>}
              <div className="artist-profile-stats">
                <div>
                  <span>Artworks</span>
                  <strong>{artist.workCount ?? artist.products.length}</strong>
                </div>
                {artist.startingPrice !== null && artist.startingPrice !== undefined && (
                  <div>
                    <span>Starting price</span>
                    <strong>{formatPrice(artist.startingPrice, "RWF")}</strong>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
        <section className="artist-profile-works">
          <header>
            <p className="section-kicker">Selected work</p>
            <h2>Artworks by {artist.name}</h2>
          </header>
          {artist.products.length ? (
            <div className="artist-profile-work-grid">
              {artist.products.map((product) => (
                <Link key={product.slug} href={`/gallery/${encodeURIComponent(product.slug)}`} className="artist-profile-work">
                  <Image src={product.image} alt={product.title} width={400} height={500} style={{ height: "auto" }} unoptimized />
                  <span>{product.title}</span>
                  <small>{formatPrice(product.price, product.currency)}</small>
                </Link>
              ))}
            </div>
          ) : (
            <Empty description="No artwork is currently linked to this artist." />
          )}
        </section>
      </>
    );
  }

  return (
    <>
      <section className="page-intro">
        <p className="section-kicker">Niyo Arts / Artists</p>
        <h1>Meet the makers.</h1>
        <p>Our beautiful Gallery hosts more than 30 artists in residence from the Great Lakes region. Enjoy our master art pieces. We appreciate your visit!</p>
      </section>
      <section className="artists-page">
        {loading && <p role="status">Loading artists…</p>}
        {error && <p className="field-error" role="alert">{error}</p>}
        <div className="art-grid">
          {data?.slice((page - 1) * 6, page * 6).map((a) => {
            const works = a.products;
            const latest = works[works.length - 1];
            return (
              <Link key={a.slug} href={`/artists/${a.slug}`} className="pc-card pc-artist-card">
                <div className="pc-media">
                  {a.image ? (
                    <Image className="pc-img pc-img-main" src={a.image} alt={`Work by ${a.name}`} width={480} height={600} unoptimized />
                  ) : (
                    <div className="pc-avatar pc-img-main" role="img" aria-label={`${a.name} avatar`}>
                      <span>{a.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?"}</span>
                    </div>
                  )}
                  {latest && (
                    <>
                      <Image
                        className="pc-img pc-img-artist"
                        src={latest.image}
                        alt=""
                        aria-hidden="true"
                        width={480}
                        height={600}
                        unoptimized
                      />
                      <span className="pc-overlay" aria-hidden="true">
                        <small>Latest work</small>
                        <strong>{latest.title}</strong>
                      </span>
                    </>
                  )}
                </div>
                <div className="pc-caption">
                  <h3 className="pc-title" title={a.name}>{a.name}</h3>
                  <p className="pc-artist">{a.medium}</p>
                  <p className="pc-size">{a.location}</p>
                </div>
                <div className="pc-footer">
                  <strong className="pc-price">
                    {a.workCount ?? works.length} {((a.workCount ?? works.length) === 1) ? "art" : "arts"}
                  </strong>
                </div>
              </Link>
            );
          })}
        </div>
        {data?.length ? (
          <div className="art-pagination" aria-label="Artist pages">
            <p>Showing {(page - 1) * 6 + 1}–{Math.min(page * 6, data.length)} of {data.length} artists</p>
            <Pagination current={page} total={data.length} pageSize={6} showSizeChanger={false} onChange={setPage} />
          </div>
        ) : null}
      </section>
    </>
  );
}
