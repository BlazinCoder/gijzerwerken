"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const LOOP_SRC = "/videos/gijs-loop.mp4";
const LOOP_POSTER = "/images/video/gijs-loop-poster.jpg";
const FILM_SRC = "/videos/gijs-film.mp4";

const TITLE = "In de werkplaats van Gijs";

// Hoogte van de rij met "Sluiten" onder het kader (h-11). Gaat van de maximale hoogte af,
// zodat film én knop samen in beeld passen.
const CLOSE_ROW = "2.75rem";
// Ruimte tussen navbar en kader na het in beeld scrollen (de helft van de 24px uit max-height).
const SCROLL_GAP = 12;

type WebKitVideo = HTMLVideoElement & {
  webkitDisplayingFullscreen?: boolean;
  webkitExitFullscreen?: () => void;
};

function isFullscreen(film: WebKitVideo | null): boolean {
  return Boolean(document.fullscreenElement) || Boolean(film?.webkitDisplayingFullscreen);
}

/**
 * Filmvak op /portfolio. In rust: een stille loop als één grote knop. Klik: het kader groeit op
 * dezelfde plek naar 16:9 en de hele film start met geluid. Einde, "Sluiten" of Escape: terug.
 *
 * Bewust zonder Framer Motion, transform, will-change, portal of position: fixed (iOS-stacking
 * rond de navbar). De hoogte loopt via een CSS-transition op aspect-ratio.
 */
export default function WerkplaatsFilm() {
  const [open, setOpen] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const loopRef = useRef<HTMLVideoElement>(null);
  const filmRef = useRef<WebKitVideo>(null);

  const openRef = useRef(false);
  const wasOpenRef = useRef(false);
  const inViewRef = useRef(false);
  const loopAllowedRef = useRef(false);
  const restoreFocusRef = useRef(false);
  const wasFullscreenRef = useRef(false);
  const fullscreenEndedAtRef = useRef(0);

  // Loop speelt alleen als hij mag (geen reduced motion, geen databesparing), in beeld is
  // en de film dicht is. Blokkeert de browser het afspelen (iOS-energiebesparing), dan blijft
  // de poster met playknop staan.
  const syncLoop = useCallback(() => {
    const loop = loopRef.current;
    if (!loop) return;
    if (loopAllowedRef.current && inViewRef.current && !openRef.current) {
      loop.muted = true; // React zet `muted` niet betrouwbaar in de HTML van de static export
      loop.play().catch(() => {});
    } else {
      loop.pause();
    }
  }, []);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData =
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ===
      true;
    loopAllowedRef.current = !reducedMotion && !saveData;
    if (!loopAllowedRef.current) return;

    const observer = new IntersectionObserver(([entry]) => {
      inViewRef.current = entry.isIntersecting;
      syncLoop();
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, [syncLoop]);

  const openFilm = () => {
    const film = filmRef.current;
    if (!film) return;
    openRef.current = true;
    loopRef.current?.pause();
    film.muted = false;
    // Direct in de klik-handler, niet in een effect of timeout: anders blokkeert iOS het geluid.
    film.play().catch(() => {});
    setOpen(true);
  };

  const closeFilm = useCallback(() => {
    const film = filmRef.current;
    if (film) {
      film.pause();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      if (film.webkitDisplayingFullscreen) film.webkitExitFullscreen?.();
      try {
        film.currentTime = 0;
      } catch {
        /* nog geen metadata geladen: er valt niets terug te zetten */
      }
    }
    // Focus alleen terugzetten als hij in het filmvak (of nergens) stond: wie tijdens de film
    // al naar de filters of de lightbox is gegaan, houdt zijn plek.
    const active = document.activeElement;
    restoreFocusRef.current =
      !active || active === document.body || Boolean(sectionRef.current?.contains(active));
    openRef.current = false;
    setOpen(false);
  }, []);

  // Na het openen: focus naar de film (kan pas nu hij zichtbaar is) en na de overgang het kader
  // onder de navbar in beeld scrollen. Na het sluiten: loop hervatten, focus terug naar de knop.
  useEffect(() => {
    if (!open) {
      if (!wasOpenRef.current) return;
      wasOpenRef.current = false;
      syncLoop();
      if (restoreFocusRef.current) buttonRef.current?.focus({ preventScroll: true });
      return;
    }
    wasOpenRef.current = true;

    const frame = frameRef.current;
    filmRef.current?.focus({ preventScroll: true });
    if (!frame) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let settled = false;
    const settle = () => {
      if (settled) return;
      settled = true;
      const navH =
        parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue("--navbar-h")
        ) || 0;
      const rect = frame.getBoundingClientRect();
      const closeRow = frame.nextElementSibling?.getBoundingClientRect().height ?? 0;
      const fits =
        rect.top >= navH + SCROLL_GAP &&
        rect.bottom + closeRow <= window.innerHeight;
      if (fits) return;
      window.scrollTo({
        top: Math.max(0, rect.top + window.scrollY - navH - SCROLL_GAP),
        behavior: reducedMotion ? "auto" : "smooth",
      });
    };
    const onTransitionEnd = (e: TransitionEvent) => {
      if (e.target === frame && e.propertyName === "aspect-ratio") settle();
    };
    frame.addEventListener("transitionend", onTransitionEnd);
    // Vangnet: geen transitionend als de verhouding al 16:9 was of de transition uit staat.
    const timer = window.setTimeout(settle, reducedMotion ? 50 : 700);
    return () => {
      frame.removeEventListener("transitionend", onTransitionEnd);
      window.clearTimeout(timer);
    };
  }, [open, syncLoop]);

  // Escape sluit het filmvak, behalve in volledig scherm: dan verlaat de browser alleen het
  // volledige scherm en blijft de film open.
  useEffect(() => {
    if (!open) return;
    const film = filmRef.current;
    // Vers beginnen: sloot de film in volledig scherm, dan is het change-event daarvan gemist.
    wasFullscreenRef.current = isFullscreen(film);

    const onFullscreenChange = () => {
      const now = isFullscreen(film);
      if (wasFullscreenRef.current && !now) fullscreenEndedAtRef.current = Date.now();
      wasFullscreenRef.current = now;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Lightbox of mobiel menu open (body.menu-open): die Escape is niet voor het filmvak.
      if (document.body.classList.contains("menu-open")) return;
      if (isFullscreen(film)) return;
      // Stuurt een browser de Escape waarmee je volledig scherm verlaat alsnog door, dan komt die
      // vlak ná het verlaten binnen. Het change-event kan dan nog onderweg zijn (het vuurt pas bij
      // het volgende frame): `wasFullscreenRef` staat in dat geval nog op true.
      if (wasFullscreenRef.current) return;
      if (Date.now() - fullscreenEndedAtRef.current < 400) return;
      closeFilm();
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    film?.addEventListener("webkitbeginfullscreen", onFullscreenChange);
    film?.addEventListener("webkitendfullscreen", onFullscreenChange);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      film?.removeEventListener("webkitbeginfullscreen", onFullscreenChange);
      film?.removeEventListener("webkitendfullscreen", onFullscreenChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, closeFilm]);

  return (
    <section
      ref={sectionRef}
      aria-label={`Film: ${TITLE}`}
      className="mx-auto mt-8 mb-2 max-w-7xl md:mt-10 md:mb-4"
    >
      <div
        ref={frameRef}
        className={`relative w-full overflow-hidden rounded-lg border border-copper/[0.28] bg-black transition-[aspect-ratio] duration-[600ms] ease-out motion-reduce:transition-none ${
          open ? "aspect-video" : "aspect-[4/3] md:aspect-[21/9]"
        }`}
        style={
          open
            ? { maxHeight: `calc(100svh - var(--navbar-h) - 24px - ${CLOSE_ROW})` }
            : undefined
        }
      >
        {/* Rust: het hele vak is één knop. Verborgen met visibility zodra de film open is,
            dus dan ook niet met Tab bereikbaar. */}
        <button
          ref={buttonRef}
          type="button"
          onClick={openFilm}
          className={`group absolute inset-0 block h-full w-full rounded-[inherit] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-copper-light ${
            open ? "invisible" : "visible"
          }`}
        >
          <video
            ref={loopRef}
            src={LOOP_SRC}
            poster={LOOP_POSTER}
            muted
            loop
            playsInline
            preload="metadata"
            disablePictureInPicture
            disableRemotePlayback
            aria-hidden="true"
            tabIndex={-1}
            className="pointer-events-none absolute inset-0 h-full w-full rounded-[inherit] object-cover"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 rounded-b-[inherit] bg-gradient-to-t from-iron-900/80 to-transparent"
          />
          <span className="absolute inset-x-0 bottom-0 flex items-center gap-4 p-5 md:gap-5 md:p-8">
            <span
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-copper-light bg-iron-900/30 text-copper-light transition-colors duration-300 group-hover:bg-copper-light group-hover:text-iron-900 group-focus-visible:bg-copper-light group-focus-visible:text-iron-900 md:h-[72px] md:w-[72px]"
            >
              <svg viewBox="0 0 24 24" className="ml-[3px] h-5 w-5 md:h-7 md:w-7" fill="currentColor">
                <path d="M7 4.5v15l12.5-7.5L7 4.5z" />
              </svg>
            </span>
            <span className="min-w-0">
              <span className="block font-playfair text-xl leading-snug text-cream [text-wrap:balance] md:text-3xl">
                {TITLE}
              </span>
              <span className="mt-1 block font-inter text-sm text-cream/80 md:text-base">
                Bekijk de film, 1:41 met geluid
              </span>
            </span>
          </span>
        </button>

        {/* De film staat al in de DOM (anders kan play() niet direct in de klik), maar laadt
            niets vóór de klik. In rust verborgen met visibility, niet met display: none. */}
        <video
          ref={filmRef}
          src={FILM_SRC}
          controls
          playsInline
          preload="none"
          onEnded={closeFilm}
          aria-label={`Film: ${TITLE}`}
          aria-hidden={open ? undefined : true}
          tabIndex={open ? 0 : -1}
          className={`absolute inset-0 h-full w-full rounded-[inherit] bg-black object-contain outline-none focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-copper-light ${
            open ? "visible" : "invisible"
          }`}
        />
      </div>

      {/* Onder het kader, niet over het beeld: iOS zet eigen knoppen in de hoeken van de video. */}
      <div className={open ? "flex justify-end" : "hidden"}>
        <button
          type="button"
          onClick={closeFilm}
          className="inline-flex h-11 items-center gap-2 pl-4 font-inter text-sm uppercase tracking-widest text-copper transition-colors hover:text-copper-light focus:outline-none focus-visible:text-copper-light focus-visible:underline focus-visible:underline-offset-4"
        >
          Sluiten
          <span aria-hidden="true">&times;</span>
        </button>
      </div>
    </section>
  );
}
