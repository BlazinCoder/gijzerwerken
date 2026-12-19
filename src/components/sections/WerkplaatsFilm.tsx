"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import ResponsivePicture from "@/components/ui/ResponsivePicture";
import { getDict, type Lang } from "@/i18n";

const FILM_SRC = "/videos/gijs-film.mp4"; // 1920×1080, desktop
const FILM_SRC_SMALL = "/videos/gijs-film-720.mp4"; // 1280×720, telefoons
const START_POSTER = "/images/video/gijs-film-start.jpg"; // eerste beeld van de film
const END_POSTER = "/images/video/gijs-film-poster.jpg"; // eindscherm (ook thumbnail in de JSON-LD)

// Het vak telt als "in beeld" zolang minstens een kwart zichtbaar is.
const IN_VIEW_RATIO = 0.25;
// Venster rond een tab-/app-wissel of het verlaten van groot beeld (iOS) waarbinnen een pauze
// van de browser komt en niet van de bezoeker.
const BROWSER_PAUSE_MS = 500;

/**
 * pending: de film mag vanzelf starten, maar speelt nog niet (geen knoppen).
 * film:    de film is gestart; kleine knoppen in de hoeken.
 * start:   vanzelf starten mag niet (reduced motion, databesparing, geweigerd): poster + grote knop.
 * end:     de film is afgelopen: eindposter + "Speel opnieuw af".
 */
type Screen = "pending" | "film" | "start" | "end";

type WebKitVideo = HTMLVideoElement & {
  webkitDisplayingFullscreen?: boolean;
  webkitEnterFullscreen?: () => void;
  webkitExitFullscreen?: () => void;
};

function isFullscreen(video: WebKitVideo | null): boolean {
  if (!video) return false;
  return document.fullscreenElement === video || Boolean(video.webkitDisplayingFullscreen);
}

const SMALL_BUTTON =
  "absolute z-10 flex h-11 w-11 items-center justify-center rounded-full bg-iron-900/60 text-cream transition-colors hover:bg-iron-900/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-copper-light";

/**
 * Film op /portfolio. Begint vanzelf zonder geluid zodra de pagina laadt; de bezoeker kan pauzeren,
 * het geluid aanzetten en het beeld groot maken. De film herhaalt niet.
 *
 * Bewust zonder Framer Motion, transform of position: fixed (iOS-stacking rond de navbar).
 * De Engelse ondertitels staan vast in het beeld, middenonder: daar staat nooit een knop overheen.
 */
export default function WerkplaatsFilm({ lang }: { lang: Lang }) {
  const t = getDict(lang).film;
  const [screen, setScreenState] = useState<Screen>("pending");
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);

  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<WebKitVideo>(null);
  const playButtonRef = useRef<HTMLButtonElement>(null);
  const bigButtonRef = useRef<HTMLButtonElement>(null);

  const screenRef = useRef<Screen>("pending");
  const inViewRef = useRef(false);
  const startedRef = useRef(false); // de film heeft ooit gespeeld
  const userPausedRef = useRef(false); // de bezoeker heeft zelf gepauzeerd
  const expectedPauseRef = useRef(false); // de eerstvolgende pauze komt van de observer
  const explicitPauseRef = useRef(false); // de eerstvolgende pauze komt van onze eigen knop of een klik op het beeld
  const browserPausedRef = useRef(false); // de browser pauzeerde bij een tab- of app-wissel
  const focusInsideRef = useRef(false); // de focus stond in het vak toen het scherm wisselde
  // Tijdstip van de laatste pauze uit de standaardbediening (groot beeld). Alleen zo'n pauze kan
  // achteraf nog een pauze van de browser blijken; een pauze via onze eigen knoppen nooit.
  const userPauseAtRef = useRef(0);
  const shownAtRef = useRef(0); // tijdstip waarop het tabblad weer zichtbaar werd
  const fullscreenEndedAtRef = useRef(0); // tijdstip waarop iOS groot beeld verliet

  const setScreen = useCallback((next: Screen) => {
    // Onthoud of de focus in het vak stond: de knop die focus had kan zo verdwijnen.
    focusInsideRef.current = Boolean(frameRef.current?.contains(document.activeElement));
    screenRef.current = next;
    setScreenState(next);
  }, []);

  // Wisselt het scherm terwijl de focus in het vak stond, zet hem dan op de knop die er nu staat
  // (anders valt hij terug op de pagina en is een toetsenbordgebruiker zijn plek kwijt).
  useEffect(() => {
    if (!focusInsideRef.current) return;
    focusInsideRef.current = false;
    const target = screen === "film" ? playButtonRef.current : bigButtonRef.current;
    target?.focus({ preventScroll: true });
  }, [screen]);

  /**
   * Vanzelf starten of hervatten. Alleen een echte weigering (NotAllowedError) vóór de eerste
   * start toont de grote startknop; een AbortError (pauze terwijl de film nog laadt) is geen
   * weigering.
   */
  const autoPlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const attempt = video.play();
    attempt?.catch((err: unknown) => {
      const refused = err instanceof DOMException && err.name === "NotAllowedError";
      if (refused && !startedRef.current && screenRef.current === "pending") setScreen("start");
    });
  }, [setScreen]);

  /**
   * Houdt afspelen en zichtbaarheid bij elkaar. Zolang de grote startknop of het eindscherm staat,
   * gebeurt hier niets: de film start dan nooit vanzelf.
   */
  const sync = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (screenRef.current !== "pending" && screenRef.current !== "film") return;
    if (isFullscreen(video)) return;

    if (video.paused) {
      const visible = document.visibilityState === "visible";
      if (!userPausedRef.current && !video.ended && visible && inViewRef.current) autoPlay();
    } else if (!inViewRef.current && video.muted) {
      // Uit beeld met het geluid uit: pauzeren. Met geluid aan speelt de film door.
      expectedPauseRef.current = true;
      video.pause();
    }
  }, [autoPlay]);

  useEffect(() => {
    const frame = frameRef.current;
    const video = videoRef.current;
    if (!frame || !video) return;

    video.muted = true; // React zet `muted` niet betrouwbaar in de HTML van de static export

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData =
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ===
      true;
    if (reducedMotion || saveData) setScreen("start");

    const observer = new IntersectionObserver(
      ([entry]) => {
        inViewRef.current = entry.isIntersecting && entry.intersectionRatio >= IN_VIEW_RATIO;
        sync();
      },
      { threshold: [0, IN_VIEW_RATIO] }
    );
    observer.observe(frame);

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        shownAtRef.current = Date.now();
        sync();
        // In groot beeld doet sync niets; pauzeerde de browser daar bij de wissel, speel dan verder.
        if (
          isFullscreen(video) &&
          video.paused &&
          browserPausedRef.current &&
          !userPausedRef.current
        ) {
          video.play()?.catch(() => {});
        }
      } else if (Date.now() - userPauseAtRef.current < BROWSER_PAUSE_MS) {
        // De browser pauzeerde vlak vóór het verbergen: dat was geen eigen pauze.
        userPausedRef.current = false;
      }
    };

    const onFullscreenChange = () => setFullscreen(isFullscreen(video));
    const onWebkitEndFullscreen = () => {
      const now = Date.now();
      fullscreenEndedAtRef.current = now;
      setFullscreen(false);
      // iOS pauzeert bij het verlaten van groot beeld. Kwam die pauze net binnen, dan was het
      // geen eigen pauze: doorspelen.
      if (video.paused && now - userPauseAtRef.current < BROWSER_PAUSE_MS) {
        userPausedRef.current = false;
        video.play()?.catch(() => {});
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    video.addEventListener("webkitbeginfullscreen", onFullscreenChange);
    video.addEventListener("webkitendfullscreen", onWebkitEndFullscreen);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      video.removeEventListener("webkitbeginfullscreen", onFullscreenChange);
      video.removeEventListener("webkitendfullscreen", onWebkitEndFullscreen);
    };
  }, [setScreen, sync]);

  // ── Video-events: de knoppen volgen altijd de echte toestand van de video ──────────────────

  const onPlay = () => {
    startedRef.current = true;
    userPausedRef.current = false;
    browserPausedRef.current = false;
    setPlaying(true);
    if (screenRef.current !== "film") setScreen("film");
  };

  const onPause = () => {
    const video = videoRef.current;
    setPlaying(false);
    if (!video) return;
    if (expectedPauseRef.current) {
      expectedPauseRef.current = false; // de observer
      return;
    }
    if (explicitPauseRef.current) {
      // Onze eigen knop of een klik op het beeld: altijd een eigen pauze, ook vlak vóór een
      // tabwissel of vlak na het verlaten van groot beeld.
      explicitPauseRef.current = false;
      userPausedRef.current = true;
      userPauseAtRef.current = 0;
      return;
    }
    if (video.ended) return; // einde van de film

    const now = Date.now();
    const tabSwitch =
      document.visibilityState !== "visible" || now - shownAtRef.current < BROWSER_PAUSE_MS;
    if (tabSwitch) {
      // De browser pauzeerde bij een tab- of app-wissel. Is het tabblad al terug, dan verder spelen.
      browserPausedRef.current = true;
      sync();
      return;
    }
    if (now - fullscreenEndedAtRef.current < BROWSER_PAUSE_MS) {
      video.play()?.catch(() => {}); // iOS, bij het verlaten van groot beeld
      return;
    }
    // Al het andere is ook een eigen pauze: de standaardbediening in groot beeld, mediatoetsen.
    // Daarna niet meer vanzelf hervatten.
    userPausedRef.current = true;
    userPauseAtRef.current = now;
  };

  const onVolumeChange = () => {
    const video = videoRef.current;
    if (!video) return;
    setMuted(video.muted || video.volume === 0);
    sync(); // geluid uit terwijl het vak (bijna) uit beeld is: dan alsnog pauzeren
  };

  const onEnded = () => {
    const video = videoRef.current;
    if (video) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen?.();
    }
    userPausedRef.current = false;
    setPlaying(false);
    setScreen("end");
  };

  // ── Acties van de bezoeker: play() staat steeds direct in de klik-handler ──────────────────

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      userPausedRef.current = false;
      video.play()?.catch(() => {});
    } else {
      userPausedRef.current = true;
      userPauseAtRef.current = 0;
      explicitPauseRef.current = true;
      video.pause();
    }
  };

  // Klik op het beeld. In groot beeld doet de standaardbediening dit al: niet dubbel tellen.
  const onVideoClick = () => {
    if (isFullscreen(videoRef.current)) return;
    if (screenRef.current === "start" || screenRef.current === "end") return;
    togglePlay();
  };

  /** Geluid aan en (door)spelen: "Geluid aan", "Speel de film af" en "Speel opnieuw af". */
  const playWithSound = (fromStart: boolean) => {
    const video = videoRef.current;
    if (!video) return;
    if (fromStart) {
      try {
        video.currentTime = 0;
      } catch {
        /* nog geen metadata: de film begint toch al vooraan */
      }
    }
    video.muted = false;
    if (video.volume === 0) video.volume = 1;
    userPausedRef.current = false;
    if (video.paused) video.play()?.catch(() => {});
  };

  const soundOff = () => {
    if (videoRef.current) videoRef.current.muted = true;
  };

  const enterFullscreen = () => {
    const video = videoRef.current;
    if (!video) return;
    const webkit = () => {
      try {
        video.webkitEnterFullscreen?.(); // iPhone: alleen de video zelf kan groot
      } catch {
        /* nog geen metadata geladen */
      }
    };
    if (typeof video.requestFullscreen === "function") {
      video.requestFullscreen().catch(webkit);
    } else {
      webkit();
    }
  };

  const showControls = screen === "film";

  return (
    <section
      aria-label={t.label(t.title)}
      className="mx-auto mt-8 mb-2 max-w-7xl md:mt-10 md:mb-4"
    >
      <div
        ref={frameRef}
        className="film-frame relative mx-auto aspect-video overflow-hidden rounded-lg border border-copper/[0.28] bg-black"
      >
        {/* Standaardbediening alleen in groot beeld; daarbuiten onze eigen knoppen. */}
        <video
          ref={videoRef}
          poster={START_POSTER}
          muted
          playsInline
          preload="metadata"
          controls={fullscreen}
          aria-label={t.label(t.title)}
          onClick={onVideoClick}
          onPlay={onPlay}
          onPause={onPause}
          onVolumeChange={onVolumeChange}
          onEnded={onEnded}
          className="absolute inset-0 h-full w-full cursor-pointer rounded-[inherit] bg-black object-contain"
        >
          <source src={FILM_SRC_SMALL} type="video/mp4" media="(max-width: 767px)" />
          <source src={FILM_SRC} type="video/mp4" />
        </video>

        {showControls && (
          <>
            {/* Rechtsboven: geluid */}
            {/* Eén knop die blijft staan (de focus gaat dus niet verloren): opvallend met tekst
                zolang het geluid uit staat, daarna een rond icoon. */}
            <button
              type="button"
              onClick={muted ? () => playWithSound(false) : soundOff}
              aria-label={muted ? undefined : t.soundOff}
              className={
                muted
                  ? "absolute right-2 top-2 z-10 inline-flex h-11 items-center gap-2 rounded-full bg-copper-light pl-3.5 pr-4 font-inter text-sm font-semibold text-iron-900 shadow-md transition-colors hover:bg-ember-glow focus:outline-none focus-visible:ring-2 focus-visible:ring-cream md:right-4 md:top-4"
                  : `${SMALL_BUTTON} right-2 top-2 md:right-4 md:top-4`
              }
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor" />
                <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
              </svg>
              {muted && t.soundOn}
            </button>

            {/* Linksonder: pauzeren / afspelen */}
            <button
              ref={playButtonRef}
              type="button"
              onClick={togglePlay}
              aria-label={playing ? t.pause : t.play}
              className={`${SMALL_BUTTON} bottom-2 left-2 md:bottom-4 md:left-4`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                {playing ? (
                  <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
                ) : (
                  <path d="M8 4.5v15l12-7.5L8 4.5z" />
                )}
              </svg>
            </button>

            {/* Rechtsonder: groot beeld */}
            <button
              type="button"
              onClick={enterFullscreen}
              aria-label={t.fullscreen}
              className={`${SMALL_BUTTON} bottom-2 right-2 md:bottom-4 md:right-4`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
              </svg>
            </button>
          </>
        )}

        {/* Vanzelf starten mag niet: poster met één grote knop. Een tik start de film met geluid. */}
        {screen === "start" && (
          <BigPlayButton
            buttonRef={bigButtonRef}
            label={t.playFilm}
            onClick={() => playWithSound(false)}
          />
        )}

        {/* Einde: donkere eindposter met "Speel opnieuw af" (vanaf het begin, met geluid). */}
        {screen === "end" && (
          <>
            <ResponsivePicture src={END_POSTER} sizes="(min-width: 768px) min(1280px, 100vw), 100vw">
              <img
                src={END_POSTER}
                alt=""
                className="absolute inset-0 h-full w-full rounded-[inherit] object-cover"
              />
            </ResponsivePicture>
            <span aria-hidden="true" className="absolute inset-0 rounded-[inherit] bg-iron-900/60" />
            <BigPlayButton
              buttonRef={bigButtonRef}
              label={t.playAgain}
              onClick={() => playWithSound(true)}
            />
          </>
        )}
      </div>
    </section>
  );
}

/** Eén knop over het hele vak, met de ronde playknop en een label in het midden. */
function BigPlayButton({
  buttonRef,
  label,
  onClick,
}: {
  buttonRef: RefObject<HTMLButtonElement>;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      className="group absolute inset-0 z-10 flex h-full w-full flex-col items-center justify-center gap-3 rounded-[inherit] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-copper-light"
    >
      <span
        aria-hidden="true"
        className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-copper-light bg-iron-900/50 text-copper-light transition-colors duration-300 group-hover:bg-copper-light group-hover:text-iron-900 group-focus-visible:bg-copper-light group-focus-visible:text-iron-900 md:h-[72px] md:w-[72px]"
      >
        <svg viewBox="0 0 24 24" className="ml-[3px] h-5 w-5 md:h-7 md:w-7" fill="currentColor">
          <path d="M7 4.5v15l12.5-7.5L7 4.5z" />
        </svg>
      </span>
      <span className="rounded-full bg-iron-900/60 px-4 py-1.5 font-playfair text-lg text-cream md:text-2xl">
        {label}
      </span>
    </button>
  );
}
