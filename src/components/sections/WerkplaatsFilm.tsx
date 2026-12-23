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
// De eerste tik op de pagina zet het geluid alleen aan als minstens de helft van het vak zichtbaar is.
const TAP_SOUND_RATIO = 0.5;
// Een pauze binnen zoveel seconden film na een start met geluid zonder tik komt van Safari zelf.
const SAFARI_PAUSE_S = 1;
// Verder dan dit (px) verschoven: de vinger scrolde, dat is geen tik.
const TAP_MOVE_PX = 10;
// De eerste start wacht tot er zo lang niet gescrold is. Bij "terug" staat de pagina eerst even
// bovenaan en scrolt dan vloeiend naar de oude plek; de film zou daar anders met geluid beginnen.
const SETTLE_MS = 250;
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

/**
 * De ene poging om de film vanzelf mét geluid te starten.
 * none: nog niet gedaan (of afgebroken vóór er beeld was); busy: play() loopt nog; done: beslist.
 */
type SoundTry = "none" | "busy" | "done";

// Zette de bezoeker het geluid zelf uit, dan blijft het uit zolang het tabblad open is.
// sessionStorage en geen variabele: wisselen van taal laadt de hele pagina opnieuw.
const SOUND_OFF_KEY = "gz-film-geluid-uit";

function readSoundOff(): boolean {
  try {
    return window.sessionStorage.getItem(SOUND_OFF_KEY) === "1";
  } catch {
    return false; // opslag geblokkeerd: niet onthouden
  }
}

function writeSoundOff(off: boolean) {
  try {
    if (off) window.sessionStorage.setItem(SOUND_OFF_KEY, "1");
    else window.sessionStorage.removeItem(SOUND_OFF_KEY);
  } catch {
    /* opslag geblokkeerd: niet onthouden */
  }
}

function isRefused(err: unknown): boolean {
  return err instanceof DOMException && err.name === "NotAllowedError";
}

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
 * Film op /portfolio. Begint vanzelf zodra het vak in beeld is: met geluid als de browser dat
 * toestaat, anders stil tot de eerste tik op de pagina. De bezoeker kan pauzeren, het geluid
 * uitzetten en het beeld groot maken. De film herhaalt niet.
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
  const halfInViewRef = useRef(false);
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
  const settledRef = useRef(false); // de pagina staat stil: de film mag voor het eerst starten
  const soundTryRef = useRef<SoundTry>("none");
  const awaitingTapRef = useRef(false); // stil gestart: de eerste tik zet het geluid aan
  const autoSoundRef = useRef(false); // het geluid staat aan zonder dat de bezoeker daarom vroeg
  const soundOffRef = useRef(false); // de bezoeker heeft het geluid zelf uitgezet
  // De geluidsstand die wij zelf het laatst zetten. Wijkt de video daarvan af, dan deed de bezoeker
  // het (standaardbediening in groot beeld). Een volumechange van onszelf die later binnenkomt telt
  // dus nooit als keuze van de bezoeker.
  const expectedMutedRef = useRef(true);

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

  const setVideoMuted = useCallback((next: boolean) => {
    const video = videoRef.current;
    if (!video) return;
    expectedMutedRef.current = next;
    video.muted = next;
    if (!next && video.volume === 0) video.volume = 1;
  }, []);

  /** De bezoeker koos zelf voor geluid aan of uit: onthouden, en niet meer op de eerste tik wachten. */
  const rememberSoundChoice = useCallback((off: boolean) => {
    soundTryRef.current = "done";
    autoSoundRef.current = false;
    awaitingTapRef.current = false;
    soundOffRef.current = off;
    writeSoundOff(off);
  }, []);

  /**
   * Spelen met de geluidsstand van nu. Alleen een echte weigering (NotAllowedError) vóór de eerste
   * start toont de grote startknop; een AbortError (pauze terwijl de film nog laadt) is geen
   * weigering.
   */
  const playAsIs = useCallback(() => {
    videoRef.current?.play()?.catch((err: unknown) => {
      if (isRefused(err) && !startedRef.current && screenRef.current === "pending") {
        setScreen("start");
      }
    });
  }, [setScreen]);

  /** Stil spelen; de eerste tik zet het geluid aan, tenzij de bezoeker het zelf had uitgezet. */
  const startSilent = useCallback(() => {
    soundTryRef.current = "done";
    autoSoundRef.current = false;
    awaitingTapRef.current = !soundOffRef.current;
    setVideoMuted(true);
    playAsIs();
  }, [playAsIs, setVideoMuted]);

  /**
   * Vanzelf starten of hervatten (alleen vanuit sync, dus met het vak in beeld). De eerste keer met
   * geluid; weigert de browser dat, dan meteen stil. Daarna nooit meer een poging met geluid, zodat
   * de film bij scrollen niet hapert.
   */
  const autoPlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || soundTryRef.current === "busy") return;
    if (soundTryRef.current === "done") {
      playAsIs();
      return;
    }
    if (soundOffRef.current) {
      startSilent();
      return;
    }
    soundTryRef.current = "busy";
    autoSoundRef.current = true;
    setVideoMuted(false);
    video.play()?.then(
      () => {
        if (soundTryRef.current === "busy") soundTryRef.current = "done";
      },
      (err: unknown) => {
        if (soundTryRef.current !== "busy") return;
        if (isRefused(err)) startSilent();
        else soundTryRef.current = "none"; // afgebroken: opnieuw zodra het vak weer in beeld komt
      }
    );
  }, [playAsIs, setVideoMuted, startSilent]);

  // Zet de eerste tik nu het geluid aan? Ook terwijl de poging met geluid nog laadt: op iOS geeft
  // juist die tik het geluid vrij.
  const tapGivesSound = useCallback(
    () => awaitingTapRef.current || soundTryRef.current === "busy",
    []
  );

  /** Geluid aan bij de eerste tik. Altijd rechtstreeks in de event-handler aanroepen (iOS). */
  const soundOnByTap = useCallback(() => {
    soundTryRef.current = "done";
    autoSoundRef.current = false;
    awaitingTapRef.current = false;
    setVideoMuted(false);
    videoRef.current?.play()?.catch((err: unknown) => {
      if (isRefused(err)) startSilent();
    });
  }, [setVideoMuted, startSilent]);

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
      if (!settledRef.current) return;
      const visible = document.visibilityState === "visible";
      if (!userPausedRef.current && !video.ended && visible && inViewRef.current) autoPlay();
    } else if (!inViewRef.current && (video.muted || soundTryRef.current === "busy")) {
      // Uit beeld met het geluid uit: pauzeren. Met geluid aan speelt de film door, behalve als hij
      // nog laadt: dan zou hij buiten beeld met geluid beginnen.
      expectedPauseRef.current = true;
      video.pause();
    }
  }, [autoPlay]);

  useEffect(() => {
    const frame = frameRef.current;
    const video = videoRef.current;
    if (!frame || !video) return;

    setVideoMuted(true); // React zet `muted` niet betrouwbaar in de HTML van de static export
    soundOffRef.current = readSoundOff();

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData =
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ===
      true;
    if (reducedMotion || saveData) setScreen("start");

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1]; // de laatste is de stand van nu
        inViewRef.current = entry.isIntersecting && entry.intersectionRatio >= IN_VIEW_RATIO;
        halfInViewRef.current = entry.isIntersecting && entry.intersectionRatio >= TAP_SOUND_RATIO;
        sync();
      },
      { threshold: [0, IN_VIEW_RATIO, TAP_SOUND_RATIO] }
    );
    observer.observe(frame);

    settledRef.current = false;
    let settleTimer = 0;
    const waitUntilSettled = () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        window.removeEventListener("scroll", waitUntilSettled);
        settledRef.current = true;
        sync();
      }, SETTLE_MS);
    };
    window.addEventListener("scroll", waitUntilSettled, { passive: true });
    waitUntilSettled();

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

    // De eerste tik ergens op de pagina zet het geluid aan. Naast click ook touchend: iOS geeft op
    // gewone elementen vaak geen click. Volgt er na touchend toch een click, dan wacht er niets meer.
    let touchX = 0;
    let touchY = 0;
    let fingerMoved = false;
    const onTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      fingerMoved = e.touches.length > 1; // knijpen is geen tik
      touchX = touch.clientX;
      touchY = touch.clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (Math.hypot(touch.clientX - touchX, touch.clientY - touchY) > TAP_MOVE_PX) {
        fingerMoved = true;
      }
    };
    const onFirstTap = (e: Event) => {
      if (e.type === "touchend" && fingerMoved) return; // dit was scrollen
      if (!tapGivesSound() || !halfInViewRef.current || video.paused || video.ended) return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      // Een link: de bezoeker gaat weg. Het filmvak regelt zijn eigen tikken.
      if (target.closest("a[href]") || frame.contains(target)) return;
      soundOnByTap();
    };

    // In de capture-fase: dan houdt geen stopPropagation op de pagina de tik tegen.
    const passive = { capture: true, passive: true };
    document.addEventListener("touchstart", onTouchStart, passive);
    document.addEventListener("touchmove", onTouchMove, passive);
    document.addEventListener("touchend", onFirstTap, passive);
    document.addEventListener("click", onFirstTap, true);
    document.addEventListener("visibilitychange", onVisibilityChange);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    video.addEventListener("webkitbeginfullscreen", onFullscreenChange);
    video.addEventListener("webkitendfullscreen", onWebkitEndFullscreen);
    return () => {
      observer.disconnect();
      window.clearTimeout(settleTimer);
      window.removeEventListener("scroll", waitUntilSettled);
      document.removeEventListener("touchstart", onTouchStart, true);
      document.removeEventListener("touchmove", onTouchMove, true);
      document.removeEventListener("touchend", onFirstTap, true);
      document.removeEventListener("click", onFirstTap, true);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      video.removeEventListener("webkitbeginfullscreen", onFullscreenChange);
      video.removeEventListener("webkitendfullscreen", onWebkitEndFullscreen);
    };
  }, [setScreen, setVideoMuted, soundOnByTap, sync, tapGivesSound]);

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
    if (
      autoSoundRef.current &&
      !video.muted &&
      document.visibilityState === "visible" &&
      (soundTryRef.current === "busy" || video.currentTime < SAFARI_PAUSE_S)
    ) {
      // Safari kan play() met geluid eerst toestaan en de film tijdens het laden of vlak na de start
      // zelf pauzeren. Een latere pauze (mediatoets) is van de bezoeker.
      startSilent();
      return;
    }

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
    const nowMuted = video.muted || video.volume === 0;
    setMuted(nowMuted);
    if (nowMuted !== expectedMutedRef.current) {
      expectedMutedRef.current = nowMuted;
      rememberSoundChoice(nowMuted); // de bezoeker, via de standaardbediening in groot beeld
    }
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
      soundTryRef.current = "done";
      autoSoundRef.current = false;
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
    // De eerste tik op een stil gestarte film zet het geluid aan in plaats van te pauzeren.
    if (tapGivesSound() && !videoRef.current?.paused) {
      soundOnByTap();
      return;
    }
    // Een tik op de poster voordat de film vanzelf begon: meteen starten met geluid.
    if (screenRef.current === "pending" && !soundOffRef.current) {
      playWithSound(false);
      return;
    }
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
    rememberSoundChoice(false);
    setVideoMuted(false);
    userPausedRef.current = false;
    if (video.paused) video.play()?.catch(() => {});
  };

  const soundOff = () => {
    rememberSoundChoice(true);
    setVideoMuted(true);
  };

  const enterFullscreen = () => {
    const video = videoRef.current;
    if (!video) return;
    // De eerste tik: ook geluid aan. Vóór het groot maken, want dat verbruikt het gebaar. Staat de
    // film op pauze, dan blijft hij op pauze.
    if (tapGivesSound()) {
      if (video.paused) {
        awaitingTapRef.current = false;
        setVideoMuted(false);
      } else {
        soundOnByTap();
      }
    }
    autoSoundRef.current = false; // een pauze in groot beeld is van de bezoeker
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
