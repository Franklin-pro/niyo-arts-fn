"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Alert, Image, Skeleton } from "antd";
import "../../app/FoundationPage.css";
import { useResource } from "@/components/pages/shared";
import { getEvent } from "@/services/api";
import type { ApiEvent } from "@/services/api";
import { useCurrentTime } from "@/services/use-current-time";

// Shown when an event has no image of its own. Put any image in /public and update the path.
const DEFAULT_HERO = "/images/foundation-hero.jpg";

type EventWithGallery = ApiEvent & { galleryImages?: string[] };

function parseDate(raw?: string | null) {
  if (!raw) return null;
  // "2026-11-14 08:15" -> ISO form so every browser (Safari included) parses it
  const d = new Date(raw.includes(" ") ? raw.replace(" ", "T") : raw);
  if (Number.isNaN(d.getTime())) return { raw };
  const hasTime = /\d{1,2}:\d{2}/.test(raw);
  return {
    raw,
    day: d.toLocaleDateString("en-GB", { day: "2-digit" }),
    month: d.toLocaleDateString("en-GB", { month: "short" }),
    weekday: d.toLocaleDateString("en-GB", { weekday: "long" }),
    full: d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
    time: hasTime ? d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : null,
  };
}

function hasEventEnded(raw: string | null | undefined, currentTime: number | null) {
  if (!raw) return false;
  const normalized = raw.includes(" ") ? raw.replace(" ", "T") : raw;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return false;

  // A date without a time stays active through the end of that calendar day.
  const eventEnd = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? new Date(`${raw}T23:59:59.999`)
    : parsed;
  return currentTime !== null && eventEnd.getTime() < currentTime;
}

export function EventDetail({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  const currentTime = useCurrentTime();
  const loadEvent = useCallback(() => getEvent(id).then(({ data }) => data), [id]);
  const { data: event, error, loading } = useResource<EventWithGallery | null>(loadEvent);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share && event) {
        await navigator.share({ title: event.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* user cancelled or clipboard blocked */
    }
  };

  const date = parseDate(event?.date);
  const eventEnded = hasEventEnded(event?.date, currentTime);
  const gallery = (event?.galleryImages ?? []).filter(Boolean);

  return (
    <div className="foundation-page ed-root">
      {loading && (
        <div className="ed-state" role="status" aria-live="polite">
          <Skeleton.Image active className="ed-skeleton-hero" />
          <Skeleton active paragraph={{ rows: 5 }} title={{ width: "55%" }} />
        </div>
      )}

      {error && (
        <div className="ed-state">
          <Alert type="error" showIcon title={error} />
          <Link href="/foundation" className="ed-back ed-back--plain">← Back to Foundation</Link>
        </div>
      )}

      {!loading && !error && !event && (
        <div className="ed-state ed-empty">
          <h1>We couldn’t find this event</h1>
          <p>It may have been moved or removed. Browse the other events from the Foundation.</p>
          <Link href="/foundation" className="ed-btn">See all events</Link>
        </div>
      )}

      {event && (
        <article>
          <header
            className="ed-hero"
            style={{ backgroundImage: `url("${event.imageUrl || DEFAULT_HERO}")` }}
          >
            <div className="ed-hero-shade" aria-hidden="true" />
            <div className="ed-wrap ed-hero-inner">
              <Link href="/foundation" className="ed-back">← Foundation</Link>
              <h1 className="ed-title">{event.title}</h1>
              {(date || event.location) && (
                <p className="ed-hero-meta">
                  {date && (
                    <span>
                      {"full" in date ? date.full : date.raw}
                      {"time" in date && date.time ? ` at ${date.time}` : ""}
                    </span>
                  )}
                  {date && event.location && <span className="ed-sep" aria-hidden="true" />}
                  {event.location && <span>{event.location}</span>}
                </p>
              )}
            </div>
          </header>

          <div className="ed-wrap ed-layout">
            <section className="ed-main" aria-label="About this event">
              <h2>About this event</h2>
              {event.description ? (
                event.description
                  .split(/\n{2,}/)
                  .map((para, i) => <p key={i}>{para}</p>)
              ) : (
                <p className="ed-muted">Details for this event will be shared soon.</p>
              )}
            </section>

            <aside className="ed-side" aria-label="Event details">
              {date && (
                <div className="ed-row">
                  {"day" in date ? (
                    <div className="ed-cal" aria-hidden="true">
                      <span className="ed-cal-month">{date.month}</span>
                      <span className="ed-cal-day">{date.day}</span>
                    </div>
                  ) : null}
                  <div>
                    <p className="ed-label">When</p>
                    <p className="ed-value">{"full" in date ? date.full : date.raw}</p>
                    {"weekday" in date && (
                      <p className="ed-sub">
                        {date.weekday}
                        {date.time ? `, ${date.time}` : ""}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {event.location && (
                <div className="ed-row">
                  <div className="ed-pin" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" />
                      <circle cx="12" cy="9.5" r="2.5" />
                    </svg>
                  </div>
                  <div>
                    <p className="ed-label">Where</p>
                    <p className="ed-value">{event.location}</p>
                    <a
                      className="ed-sub ed-link"
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open in Maps
                    </a>
                  </div>
                </div>
              )}

              <button type="button" className="ed-btn ed-btn--block" onClick={share} disabled={eventEnded}>
                {copied ? "Link copied" : "Share this event"}
              </button>
              <Link href="/foundation" className="ed-btn ed-btn--ghost ed-btn--block">
                Back to all events
              </Link>
            </aside>
          </div>
          {gallery.length > 0 && (
            <section className="ed-wrap ed-gallery" aria-label="Event gallery">
              <h2>Gallery</h2>
              <Image.PreviewGroup>
                <div className={`ed-gallery-grid ed-gallery-grid--${Math.min(gallery.length, 4)}`}>
                  {gallery.map((src, i) => (
                    <Image
                      key={src}
                      src={src}
                      alt={`${event.title}, photo ${i + 1} of ${gallery.length}`}
                      rootClassName="ed-gallery-item"
                      preview={{ mask: "View" }}
                    />
                  ))}
                </div>
              </Image.PreviewGroup>
            </section>
          )}
        </article>
      )}

      <div className="foundation-footer-space" />
    </div>
  );
}
