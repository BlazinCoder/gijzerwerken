"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { announcement } from "@/data/announcement";
import { getTuin, TUIN_OMGEVING, type TuinPlant } from "@/data/tuin";
import { getDict, localePath, type Lang } from "@/i18n";
import type { Garden } from "./garden-scene";
import type { GardenSound } from "./garden-sound";

/**
 * /tuin: een wandeling langs de bloemen van Gijs.
 *
 * De HTML is een gewone pagina: per bloem een stuk met de uitgesneden foto en een naambordje. Dat is ook
 * wat je ziet zonder WebGL en met "beweging beperken". Kan de browser het aan, dan komt er een 3D-tuin
 * achter (garden-scene.ts) en verdwijnen de losse foto's.
 *
 * Eén stuk = 140svh hoog met daarin een vastgezet scherm van 100svh. `progress` (zie garden-scene) is
 * 0..n-1 op het moment dat een bordje midden in zijn vaste stuk zit.
 */

const VAST = 0.4 / 1.4 / 2; // helft van het vastgezette deel, in stukken

function webglOk() {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext(); // proefcontext meteen weer opruimen
    return !!gl;
  } catch {
    return false;
  }
}

export default function TuinContent({ lang }: { lang: Lang }) {
  const t = getDict(lang).garden;
  const plants = getTuin(lang);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const soundRef = useRef<GardenSound | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const wantSound = useRef(false);
  const onStage = useRef(false); // de tuin draait en is in beeld
  // "foto" = gewone pagina, "laadt" = 3D komt eraan (foto's staan er nog), "3d" = de tuin staat
  const [mode, setMode] = useState<"foto" | "laadt" | "3d">("foto");
  const [sound, setSound] = useState(false);
  const [fairOver, setFairOver] = useState(false);

  useEffect(() => {
    if (Date.now() >= Date.parse(announcement.hideFrom)) setFairOver(true);
  }, []);

  const syncSound = useCallback(() => {
    void soundRef.current?.setOn(wantSound.current && onStage.current && !document.hidden);
  }, []);

  /** Geluid helemaal weg: bij het verlaten van de pagina, of als de 3D-tuin uitvalt */
  const stopSound = useCallback(() => {
    wantSound.current = false;
    setSound(false);
    soundRef.current?.dispose();
    soundRef.current = null;
    if (audioRef.current && audioRef.current.state !== "closed") void audioRef.current.close();
    audioRef.current = null;
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!root || !stage || !canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !webglOk()) return;

    let gone = false;
    let cleanup = () => {};
    // Terug naar de gewone pagina met foto's; kan op elk moment
    const fallBack = () => {
      cleanup();
      cleanup = () => {};
      if (gone) return;
      stopSound();
      setMode("foto");
    };
    setMode("laadt");

    import("./garden-scene").then(({ Garden }) => {
      if (gone) return;
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      let garden: Garden;
      try {
        garden = new Garden(canvas, getTuin(lang), {
          small: coarse || window.innerWidth < 760,
          env: TUIN_OMGEVING,
        });
      } catch {
        fallBack();
        return;
      }
      const signs = Array.from(root.querySelectorAll<HTMLElement>("[data-bord]"));
      const photos = Array.from(root.querySelectorAll<HTMLElement>(".tuin-foto"));
      // Een foto maakt pas plaats als diezelfde bloem in 3D geladen is. Lukt dat niet, dan blijft de foto staan.
      garden.onPlant = (i) => {
        if (gone) return;
        photos[i]?.setAttribute("data-in3d", "");
        setMode("3d");
      };
      garden.onFail = fallBack; // het toestel weigert de 3D-code: terug naar de foto's
      garden.onIgnite = (i) => soundRef.current?.strike(i);

      let step = 1;
      let progress = -1;
      const measure = () => {
        const parts = root.querySelectorAll<HTMLElement>("[data-stuk]");
        step = parts.length > 1 ? parts[1].offsetTop - parts[0].offsetTop : window.innerHeight * 1.4;
        // Hoeveel ruimte houden de menubalk en elk bordje over voor de bloem? (toneel = 100lvh, scherm = 100svh)
        const nav = parseFloat(getComputedStyle(root).getPropertyValue("--navbar-h")) || 89;
        const bottoms: number[] = [];
        signs.forEach((el) => {
          const screen = el.closest<HTMLElement>(".tuin-scherm");
          const k = Math.round(Number(el.dataset.bord));
          const block = el.querySelector<HTMLElement>(".tuin-slottekst");
          if (!screen || k < 0) return;
          bottoms[k] =
            stage.clientHeight - screen.offsetHeight + (block ? block.offsetHeight - 72 : el.offsetHeight + 28);
        });
        garden.setInsets(nav, bottoms);
      };
      const onScroll = () => {
        const s = -root.getBoundingClientRect().top;
        const p = s / step - 1 - VAST;
        progress = p;
        garden.setProgress(p);
        signs.forEach((el) => {
          const d = Math.abs(p - Number(el.dataset.bord));
          const o = Math.min(1, Math.max(0, (0.4 - d) / 0.2));
          // Alleen doorzichtig, niet `visibility: hidden`: schermlezer en Tab moeten bij elk bordje kunnen
          el.style.opacity = String(o);
          el.style.pointerEvents = o < 0.05 ? "none" : "";
        });
      };
      // Tab naar een bordje dat nog niet in beeld is: loop er meteen heen
      let focused: EventTarget | null = null;
      const onFocus = (e: FocusEvent) => {
        // Terug van een ander tabblad meldt de browser dezelfde focus opnieuw: dan blijven staan
        if (e.target === focused) return;
        focused = e.target;
        const target = e.target as HTMLElement;
        const sign = target.closest<HTMLElement>("[data-bord]");
        if (!sign || !target.matches(":focus-visible")) return;
        const k = Number(sign.dataset.bord);
        if (Math.abs(progress - k) < 0.12) return;
        const top = window.scrollY + root.getBoundingClientRect().top + (k + 1 + VAST) * step;
        requestAnimationFrame(() => window.scrollTo({ top, behavior: "instant" }));
      };
      const onBlur = (e: FocusEvent) => {
        // Bij wisselen van tabblad houdt de pagina haar activeElement; alleen echt weg telt
        if (document.activeElement !== e.target) focused = null;
      };
      let width = 0;
      const onResize = () => {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        // Op een telefoon verandert alleen de hoogte als de adresbalk verdwijnt; het toneel is al 100lvh.
        if (w !== width || !coarse) garden.resize(w, h);
        width = w;
        measure();
        onScroll();
      };

      // Lantaarn: muis, of de vinger tijdens het scrollen
      let idle = 0;
      const aim = (x: number, y: number) => {
        const r = stage.getBoundingClientRect();
        garden.setPointer({
          x: ((x - r.left) / r.width) * 2 - 1,
          y: 1 - ((y - r.top) / r.height) * 2,
        });
      };
      const onMouse = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        aim(e.clientX, e.clientY);
      };
      // Alleen de muis: een vinger "verlaat" de tuin al bij het loslaten, en daar wacht onTouchEnd juist even
      const onLeave = (e: PointerEvent) => {
        if (e.pointerType === "mouse") garden.setPointer(null);
      };
      const onTouch = (e: TouchEvent) => {
        window.clearTimeout(idle);
        aim(e.touches[0].clientX, e.touches[0].clientY);
      };
      const onTouchEnd = () => {
        window.clearTimeout(idle);
        idle = window.setTimeout(() => garden.setPointer(null), 900);
      };

      // Alleen rekenen als de tuin in beeld is
      let inView = true;
      const sync = () => {
        if (inView && !document.hidden) garden.start();
        else garden.stop();
        onStage.current = inView;
        syncSound();
      };
      const io = new IntersectionObserver(([e]) => {
        inView = e.isIntersecting;
        sync();
      });
      io.observe(root);

      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onResize);
      root.addEventListener("pointermove", onMouse);
      root.addEventListener("pointerleave", onLeave);
      root.addEventListener("touchstart", onTouch, { passive: true });
      root.addEventListener("touchmove", onTouch, { passive: true });
      root.addEventListener("touchend", onTouchEnd);
      root.addEventListener("touchcancel", onTouchEnd); // de browser of het toestel neemt de aanraking over
      root.addEventListener("focusin", onFocus);
      root.addEventListener("focusout", onBlur);
      document.addEventListener("visibilitychange", sync);
      canvas.addEventListener("webglcontextlost", fallBack);
      onStage.current = true;

      cleanup = () => {
        io.disconnect();
        window.clearTimeout(idle);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onResize);
        root.removeEventListener("pointermove", onMouse);
        root.removeEventListener("pointerleave", onLeave);
        root.removeEventListener("touchstart", onTouch);
        root.removeEventListener("touchmove", onTouch);
        root.removeEventListener("touchend", onTouchEnd);
        root.removeEventListener("touchcancel", onTouchEnd);
        root.removeEventListener("focusin", onFocus);
        root.removeEventListener("focusout", onBlur);
        document.removeEventListener("visibilitychange", sync);
        canvas.removeEventListener("webglcontextlost", fallBack);
        onStage.current = false;
        garden.dispose();
        signs.forEach((el) => el.removeAttribute("style"));
        photos.forEach((el) => el.removeAttribute("data-in3d"));
      };

      onResize();
      garden.start();
    }).catch(fallBack); // 3D-code niet geladen (slecht bereik): de foto's blijven gewoon staan

    return () => {
      gone = true;
      cleanup();
      stopSound();
    };
  }, [lang, stopSound, syncSound]);

  const toggleSound = useCallback(() => {
    wantSound.current = !wantSound.current;
    setSound(wantSound.current);
    if (audioRef.current) {
      syncSound(); // geluid is er al, of wordt nog geladen en kijkt straks zelf naar wantSound
      return;
    }
    // Meteen in de klik maken: Safari staat geluid alleen toe vanuit een tik
    const ctx = new AudioContext();
    audioRef.current = ctx;
    void ctx.resume();
    import("./garden-sound")
      .then(({ GardenSound }) => {
        if (audioRef.current !== ctx) return; // pagina intussen verlaten
        soundRef.current = new GardenSound(ctx);
        syncSound();
      })
      .catch(() => {
        if (audioRef.current === ctx) stopSound();
      });
  }, [stopSound, syncSound]);

  return (
    <div ref={rootRef} className="tuin relative" data-mode={mode}>
      {/* Het toneel: blijft staan terwijl de stukken eroverheen scrollen */}
      <div ref={stageRef} className="tuin-toneel" aria-hidden="true">
        <canvas ref={canvasRef} className="block h-full w-full" />
        <div className="tuin-vignet" />
      </div>

      {/* Ingang */}
      <section data-stuk className="tuin-stuk">
        <div className="tuin-scherm items-center justify-start text-center" data-bord={-1 - VAST}>
          <div className="px-6 pt-[calc(var(--navbar-h)+9svh)] md:pt-[calc(var(--navbar-h)+7svh)]">
            <h1 className="font-playfair text-[clamp(3.75rem,11vw,8.5rem)] leading-[0.95] text-cream">
              {t.heading}
            </h1>
            <p className="mx-auto mt-6 max-w-[21rem] font-playfair text-xl leading-snug text-cream/80 [text-wrap:balance] md:max-w-md md:text-2xl">
              {t.quote}
            </p>
            <p className="mt-3 text-sm text-cream/60">Gijs Gonlag</p>
          </div>
          <div className="mt-auto flex flex-col items-center gap-3 px-6 pb-8 text-sm text-cream/90 [text-shadow:0_1px_10px_#000,0_0_3px_#000]">
            <p>{t.scrollHint}</p>
            {mode !== "foto" && (
              <p className="text-cream/80">
                <span className="hidden [@media(hover:hover)]:inline">{t.lanternMouse}</span>
                <span className="[@media(hover:hover)]:hidden">{t.lanternTouch}</span>
              </p>
            )}
            <span aria-hidden="true" className="tuin-lijn" />
          </div>
        </div>
      </section>

      {plants.map((plant, i) => (
        <PlantSection key={plant.id} plant={plant} index={i} lang={lang} />
      ))}

      {/* Slot */}
      <section className="tuin-slot">
        <div className="tuin-scherm items-center justify-end text-center" data-bord={plants.length}>
          <div className="tuin-slottekst w-full px-6 pb-[5svh] pt-24">
            <h2 className="mx-auto max-w-4xl font-playfair text-4xl leading-tight text-cream [text-wrap:balance] md:text-5xl">
              {fairOver ? t.endHeadingLater : t.endHeading}
            </h2>
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-cream/90 md:max-w-3xl md:text-lg">
              {fairOver ? t.endTextLater : t.endText}
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-x-8 gap-y-1 sm:flex-row">
              <Link
                href={localePath(lang, "/contact")}
                className="rounded-lg bg-copper px-8 py-3 text-sm font-semibold uppercase tracking-widest text-iron-900 transition-all duration-150 hover:bg-copper-light active:scale-[0.97]"
              >
                {t.contact}
              </Link>
              <Link
                href={localePath(lang, "/portfolio")}
                className="py-3 text-sm uppercase tracking-widest text-cream/85 transition-colors hover:text-copper"
              >
                {t.allWork}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {mode === "3d" && (
        <div className="tuin-geluid">
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={sound}
            className="pointer-events-auto flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-cream/20 bg-iron-900/70 text-xs md:px-4 text-cream/80 transition-colors hover:border-copper hover:text-copper"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
              <path strokeLinejoin="round" d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />
              {sound ? (
                <path strokeLinecap="round" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
              ) : (
                <path strokeLinecap="round" d="m16 9.5 5 5m0-5-5 5" />
              )}
            </svg>
            {/* op de telefoon alleen het pictogram, zodat de knop zo min mogelijk van de bloem bedekt */}
            <span className="sr-only md:not-sr-only">{t.sound}</span>
          </button>
        </div>
      )}
    </div>
  );
}

function PlantSection({ plant, index, lang }: { plant: TuinPlant; index: number; lang: Lang }) {
  const t = getDict(lang).garden;
  const right = plant.side > 0; // plant rechts, bordje links
  return (
    <section data-stuk className="tuin-stuk">
      <div
        className={`tuin-scherm justify-end md:flex-row md:items-center md:justify-between md:pt-[var(--navbar-h)] ${right ? "" : "md:flex-row-reverse"}`}
      >
        <div
          data-bord={index}
          className="tuin-bord relative z-10 order-2 mx-4 mb-6 md:order-none md:mx-[7vw] md:mb-0 md:w-[min(26rem,38vw)]"
        >
          <span aria-hidden="true" className="tuin-nagels" />
          <p lang="la" className="tuin-latijn text-lg leading-tight text-copper-light md:text-xl">
            {plant.latin ?? <span lang={lang}>{plant.common}</span>}
          </p>
          <h2 className="mt-1 font-playfair text-[1.75rem] leading-tight text-cream md:text-[2.5rem]">{plant.title}</h2>
          <p className="mt-1.5 text-sm text-cream/65">{plant.material}</p>
          <p className="mt-3 leading-relaxed text-cream/90 md:mt-5 md:text-[1.0625rem]">{plant.quote}</p>
          <Link
            href={localePath(lang, `/portfolio/${plant.id}`)}
            className="-mb-2 mt-1 inline-flex items-center gap-2 py-3 text-sm uppercase tracking-widest text-copper transition-colors hover:text-copper-light md:mt-3"
          >
            {t.viewWork}
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
        <img
          src={`${plant.src}.webp`}
          alt={t.photoAlt(plant.title)}
          width={plant.w}
          height={plant.h}
          loading="lazy"
          decoding="async"
          className={`tuin-foto ${plant.floating ? "md:w-[46vw]" : ""}`}
        />
      </div>
    </section>
  );
}
