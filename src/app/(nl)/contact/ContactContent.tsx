"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import ContactForm from "@/components/ui/ContactForm";
import ResponsivePicture from "@/components/ui/ResponsivePicture";
import { getDict, type Lang } from "@/i18n";

const APPLE_EASE = [0.25, 0.46, 0.45, 0.94] as const;

// Label, waarde en ondertekst van "location" en het label van "email" komen uit de woordenlijst.
const INFO_ITEMS = [
  {
    key: "location",
    icon: (
      <svg
        className="h-5 w-5 text-copper"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
        />
      </svg>
    ),
  },
  {
    key: "email",
    value: "info@gijzerwerken.com",
    href: "mailto:info@gijzerwerken.com",
    icon: (
      <svg
        className="h-5 w-5 text-copper"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
        />
      </svg>
    ),
  },
  {
    key: "instagram",
    value: "@gijzerwerken",
    href: "https://instagram.com/gijzerwerken",
    external: true,
    icon: (
      <svg
        className="h-5 w-5 text-copper"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.5}
          d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z"
        />
      </svg>
    ),
  },
] as const;

export default function ContactContent({ lang }: { lang: Lang }) {
  const t = getDict(lang).contact;
  // De querystring pas in de browser lezen, niet met useSearchParams: dat haalt bij een static export
  // het hele formulier en het e-mailadres uit de HTML.
  // De parameternamen zijn in beide talen gelijk: /en/contact?onderwerp=Maatwerk&stuk=… werkt ook.
  const [prefill, setPrefill] = useState<{ onderwerp?: string; stuk?: string }>({});
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setPrefill({
      onderwerp: params.get("onderwerp") ?? undefined,
      stuk: params.get("stuk") ?? undefined,
    });
  }, []);

  const infoItems = INFO_ITEMS.map((item) => {
    if (item.key === "location") {
      return { ...item, label: t.location, value: t.locationValue, sub: t.locationSub };
    }
    return { ...item, label: item.key === "email" ? t.email : "Instagram" };
  });

  return (
    <div className="mt-12 grid grid-cols-1 lg:grid-cols-5 gap-12 lg:gap-16">
          {/* Form column */}
          <div className="lg:col-span-3">
            <ContactForm
              lang={lang}
              defaultOnderwerp={prefill.onderwerp}
              defaultBericht={prefill.stuk ? t.questionAbout(prefill.stuk) : undefined}
            />
          </div>

          {/* Info column */}
          <div className="lg:col-span-2">
            {infoItems.map((item, i) => (
              <motion.div
                key={item.key}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: i * 0.15, ease: APPLE_EASE }}
                className="mb-8 flex items-start gap-4"
              >
                <div className="mt-1 flex-shrink-0">{item.icon}</div>
                <div>
                  <p className="text-xs tracking-widest uppercase text-cream/50">
                    {item.label}
                  </p>
                  {"href" in item && item.href ? (
                    <a
                      href={item.href}
                      {...("external" in item && item.external
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                      className="mt-1 block text-cream/80 transition-colors duration-300 hover:text-copper"
                    >
                      {item.value}
                    </a>
                  ) : (
                    <>
                      <p className="mt-1 text-cream/80">{item.value}</p>
                      {"sub" in item && item.sub && (
                        <p className="text-sm text-cream/60">{item.sub}</p>
                      )}
                    </>
                  )}
                </div>
              </motion.div>
            ))}

            {/* Werkplaats foto */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: 0.45, ease: APPLE_EASE }}
              className="mt-4 aspect-[4/3] overflow-hidden rounded-lg border border-iron-700/30 bg-iron-800"
            >
              {/* lg: 2/5 van max-w-6xl min de tussenruimte (≤ 448px), daaronder de volle breedte */}
              <ResponsivePicture
                src="/images/portfolio/gijs-marktkraam.jpg"
                sizes="(min-width: 1024px) 448px, 100vw"
              >
                <img
                  src="/images/portfolio/gijs-marktkraam.jpg"
                  alt={t.marketAlt}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </ResponsivePicture>
            </motion.div>
          </div>
    </div>
  );
}
