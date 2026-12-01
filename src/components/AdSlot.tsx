import { adImage } from "./ad-image";
import { useEffect, useRef, useState } from "react";
import { adRel, getAdsForSlot, featuredAdRank, type AdSlotId } from "../data/ads";
import { useAdEditionKey } from "../lib/useAdEditionKey";
import { useAdHref } from "../lib/useClassifiedsLink";
import { SponsorVideo } from "./SponsorVideo";

type Props = {
  slot: AdSlotId;
  limit?: number;
  className?: string;
  countyKey?: string;
};

function isAdSlotVisible(element: HTMLElement | null) {
  if (document.hidden || !element) return false;
  const bounds = element.getBoundingClientRect();
  return bounds.bottom > 0 && bounds.top < window.innerHeight;
}

export function RotatingAdSpot({
  seed = 0,
  intervalMs = 8_000,
  label = "Advertisement",
  countyKey,
}: {
  seed?: number;
  intervalMs?: number;
  label?: string;
  countyKey?: string;
}) {
  const editionKey = useAdEditionKey(countyKey);
  const adHref = useAdHref("inline-ad", editionKey);
  const creatives = getAdsForSlot("inline", editionKey).sort((a, b) => featuredAdRank(a.id, editionKey) - featuredAdRank(b.id, editionKey));
  const slotRef = useRef<HTMLElement>(null);
  const [playing, setPlaying] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => (creatives.length ? seed % creatives.length : 0));

  useEffect(() => {
    if (playing || creatives.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = window.setInterval(() => {
      if (isAdSlotVisible(slotRef.current)) setActiveIndex((index) => (index + 1) % creatives.length);
    }, intervalMs);
    return () => window.clearInterval(interval);
  }, [creatives.length, intervalMs, playing]);

  const ad = creatives[activeIndex % creatives.length];
  if (!ad) return null;

  return (
    <aside ref={slotRef} className="show-up-ad-spot" aria-label={label}>
      <p className="ad-slot-label">{label}</p>
      {ad.video ? <SponsorVideo key={ad.id} ad={ad} onPlaybackChange={setPlaying} /> : <a className="ad-link" href={adHref(ad)} target="_blank" rel={adRel(ad)}>
        <img {...adImage(ad.image, "132px")} alt={ad.alt} />
      </a>}
    </aside>
  );
}

export function AdSlot({ slot, limit, className, countyKey }: Props) {
  const editionKey = useAdEditionKey(countyKey);
  const creatives = getAdsForSlot(slot, editionKey)
    .sort((a, b) => featuredAdRank(a.id, editionKey) - featuredAdRank(b.id, editionKey))
    .slice(0, limit);
  if (!creatives.length) return null;

  if (slot === "banner") return <BannerAdCarousel key={editionKey} creatives={creatives} editionKey={editionKey} />;

  return <SquareAdCarousel creatives={creatives} className={className} editionKey={editionKey} />;
}

function SquareAdCarousel({ creatives, className, editionKey }: { creatives: ReturnType<typeof getAdsForSlot>; className?: string; editionKey?: string }) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const adHref = useAdHref("inline-ad", editionKey);

  const move = (direction: -1 | 1) => {
    const track = trackRef.current;
    const cards = Array.from(track?.querySelectorAll<HTMLElement>(".ad-link") || []);
    if (!track || !cards.length) return;

    const center = track.scrollLeft + track.clientWidth / 2;
    const current = cards.reduce((closest, card, index) => {
      const distance = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
      return distance < closest.distance ? { index, distance } : closest;
    }, { index: 0, distance: Number.POSITIVE_INFINITY }).index;
    const next = (current + direction + cards.length) % cards.length;
    const target = cards[next];
    track.scrollTo({
      left: target.offsetLeft + target.offsetWidth / 2 - track.clientWidth / 2,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    if (creatives.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = window.setInterval(() => {
      if (!isAdSlotVisible(trackRef.current)) return;
      if (!trackRef.current?.querySelector("iframe") && !trackRef.current?.contains(document.activeElement)) move(1);
    }, 20_000);
    return () => window.clearInterval(interval);
  }, [creatives.length]);

  return (
    <aside className={`ad-slot ad-slot-inline${className ? ` ${className}` : ""}`} aria-label="Sponsored advertisements">
      <p className="ad-slot-label">Presented by our advertisers</p>
      <div className="ad-carousel-shell">
        <button type="button" className="ad-carousel-arrow" onClick={() => move(-1)} aria-label="Previous sponsor">
          <span aria-hidden="true">‹</span>
        </button>
        <div className="ad-slot-items" ref={trackRef}>
          {creatives.map((ad) => (
            ad.video ? <SponsorVideo key={ad.id} ad={ad} className="ad-link" /> : <a key={ad.id} className="ad-link" href={adHref(ad)} target="_blank" rel={adRel(ad)}>
              <img {...adImage(ad.image, "min(270px, 78vw)")} loading="lazy" alt={ad.alt} />
            </a>
          ))}
        </div>
        <button type="button" className="ad-carousel-arrow" onClick={() => move(1)} aria-label="Next sponsor">
          <span aria-hidden="true">›</span>
        </button>
      </div>
    </aside>
  );
}

function BannerAdCarousel({ creatives, editionKey }: { creatives: ReturnType<typeof getAdsForSlot>; editionKey?: string }) {
  const [slide, setSlide] = useState({ current: 0, previous: -1 });
  const activeIndex = slide.current % creatives.length;
  const nextIndex = (activeIndex + 1) % creatives.length;
  const adHref = useAdHref("banner-ad", editionKey);
  const viewportRef = useRef<HTMLDivElement>(null);
  const swipeStartX = useRef<number | null>(null);

  const moveBanner = (direction: -1 | 1) => {
    setSlide(({ current }) => ({ current: (current + direction + creatives.length) % creatives.length, previous: current }));
  };

  useEffect(() => {
    if (creatives.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = window.setInterval(() => {
      if (!isAdSlotVisible(viewportRef.current)) return;
      setSlide(({ current }) => ({ current: (current + 1) % creatives.length, previous: current }));
    }, 20_000);
    return () => window.clearInterval(interval);
  }, [creatives.length]);

  return (
    <aside className="ad-slot ad-slot-banner" aria-label="Sponsored advertisements">
      <p className="ad-slot-label">Sponsored</p>
      <div
        ref={viewportRef}
        className="ad-banner-viewport"
        onPointerDown={(event) => {
          swipeStartX.current = event.clientX;
        }}
        onPointerUp={(event) => {
          if (swipeStartX.current === null) return;
          const delta = event.clientX - swipeStartX.current;
          swipeStartX.current = null;
          if (Math.abs(delta) >= 40) moveBanner(delta < 0 ? 1 : -1);
        }}
        onPointerCancel={() => {
          swipeStartX.current = null;
        }}
      >
        {creatives.map((ad, index) => (
          <a
            key={ad.id}
            className={`ad-banner-slide${index === activeIndex ? " active" : ""}`}
            href={adHref(ad)}
            target="_blank"
            rel={adRel(ad)}
            aria-hidden={index !== activeIndex}
            tabIndex={index === activeIndex ? 0 : -1}
          >
            {index === activeIndex || index === nextIndex || index === slide.previous ? (
              <img {...adImage(ad.image, "min(980px, 100vw)")} alt={index === activeIndex ? ad.alt : ""} />
            ) : null}
          </a>
        ))}
        {creatives.length > 1 ? (
          <>
            <button type="button" className="ad-banner-side-arrow ad-banner-side-arrow-prev" onClick={() => moveBanner(-1)} aria-label="Previous advertisement">
              ‹
            </button>
            <button type="button" className="ad-banner-side-arrow ad-banner-side-arrow-next" onClick={() => moveBanner(1)} aria-label="Next advertisement">
              ›
            </button>
          </>
        ) : null}
      </div>
      {creatives.length > 1 ? (
        <div className="ad-banner-controls" aria-label="Banner advertisement selection">
          {creatives.map((ad, index) => (
            <button
              key={ad.id}
              type="button"
              className={index === activeIndex ? "active" : ""}
              onClick={() => setSlide({ current: index, previous: activeIndex })}
              aria-label={`Show ${ad.name} advertisement`}
              aria-current={index === activeIndex}
            />
          ))}
        </div>
      ) : null}
    </aside>
  );
}
