"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Alert, Button, Empty, Image, Spin } from "antd";
import "../../app/FoundationPage.css";
import { getEvents, getFoundationPage } from "@/services/api";
import type { ApiEvent, FoundationPageContent } from "@/services/api";
import { useCurrentTime } from "@/services/use-current-time";

export function FoundationPage() {
  const [events, setEvents] = useState<ApiEvent[]>([]);
  const currentTime = useCurrentTime();
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState("");
  const [page, setPage] = useState<FoundationPageContent | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  useEffect(() => {
    let active = true;
    getEvents()
      .then((response) => { if (active) setEvents(response?.data ?? []); })
      .catch((reason: unknown) => { if (active) setEventsError(reason instanceof Error ? reason.message : "Unable to load events."); })
      .finally(() => { if (active) setEventsLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    getFoundationPage()
      .then((response) => { if (active) setPage(response?.data ?? null); })
      .catch((reason: unknown) => { if (active) setPageError(reason instanceof Error ? reason.message : "Unable to load the foundation page."); })
      .finally(() => { if (active) setPageLoading(false); });
    return () => { active = false; };
  }, []);

  if (pageLoading) return <div className="foundation-container foundation-state" role="status"><Spin /> Loading foundation page…</div>;
  if (pageError) return <div className="foundation-container foundation-state"><Alert type="error" showIcon title={pageError} /></div>;
  if (!page) return <div className="foundation-container foundation-state"><Empty description="Foundation page content is not available yet." /></div>;

  const gallery = [...(page.gallery_images ?? [])].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
  const paragraphs = Array.isArray(page.intro_text) ? page.intro_text : (page.intro_text ?? page.body ?? "").split(/\n\s*\n/).filter(Boolean);
  const heroImage = page.hero_image_url || page.intro_image_url;

  const isEventEnded = (date?: string) => {
    if (!date) return false;
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return false;

    // Date-only events remain current through the whole event day.
    const eventEnd = /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? new Date(`${date}T23:59:59.999`)
      : parsedDate;
    return currentTime !== null && eventEnd.getTime() < currentTime;
  };

  return (
    <div className="foundation-page">
      <div className="foundation-container">
        <section className="foundation-hero" style={{
          backgroundImage: heroImage ? `linear-gradient(rgba(0,0,0,0.35), rgba(0,0,0,0.35)), url("${heroImage.replaceAll('"', '\\"')}")` : undefined,
          backgroundSize: "cover", backgroundPosition: "center",
        }}>
          <h1 className="hero-title">{page.hero_title || page.title}</h1>
        </section>

        <section className="foundation-intro">
          <div>
            {page.intro_title && <h2>{page.intro_title}</h2>}
            {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            {page.donate_url && <Button href={page.donate_url} target="_blank" rel="noreferrer">Donate to Foundation</Button>}
          </div>
          {page.intro_image_url && <Image src={page.intro_image_url} alt={page.title || "Niyo Foundation"} className="rounded-xl" />}
        </section>

        {gallery.length > 0 && <section className="foundation-gallery">
          {gallery.map((image, index) => <Image key={image.id || index} className="rounded-xl"  src={image.image_url || image.url || ""}
            alt={image.alt_text || image.alt || image.caption || `Foundation gallery ${index + 1}`} />)}
        </section>}

        <section className="foundation-events">
          <h2 className="foundation-events-title">Niyo Art Events</h2>
          <p className="foundation-events-subtitle">Join us at our events.</p>
          <div className="foundation-events-grid">
            {eventsLoading ? <div role="status"><Spin /> <span>Loading events…</span></div>
              : eventsError ? <Alert type="error" showIcon title={eventsError} />
              : events.length ? events.map((event) => (
                <article key={event.id} className="foundation-event-card">
                  {event.imageUrl && <div className="foundation-event-image"><Image src={event.imageUrl} alt={event.title} />
                    {event.date && <span className={`foundation-event-date${isEventEnded(event.date) ? " foundation-event-date--ended" : ""}`}>{isEventEnded(event.date) ? "Event ended" : "Upcoming"}</span>}</div>}
                  <div className="foundation-event-body">
                    <h3>{event.title}</h3>
                    {event.location && <p className="foundation-event-location">{event.location}</p>}
                    {event.description && <p className="foundation-event-desc">{event.description}</p>}
                    <Link className="foundation-event-btn" href={`/events/${encodeURIComponent(event.id)}`}>View Details</Link>
                  </div>
                </article>
              )) : <p>No events are available right now.</p>}
          </div>
        </section>
      </div>
      <div className="foundation-footer-space" />
    </div>
  );
}
  