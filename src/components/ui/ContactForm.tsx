"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { getDict, type Dictionary, type Lang } from "@/i18n";

const FORMSPREE_URL = "https://formspree.io/f/mwvynbyl";

type FormTexts = Dictionary["contact"]["form"];
type SubjectKey = keyof FormTexts["subjects"];

const SUBJECT_KEYS = ["maatwerk", "kunstwerk", "samenwerking", "overig"] as const satisfies readonly SubjectKey[];

// Het onderwerp komt in elke taal in het Nederlands bij Gijs aan: de waarde van elke optie is de
// Nederlandse tekst, alleen het zichtbare label volgt de taal van de pagina.
const SUBJECT_VALUES = getDict("nl").contact.form.subjects;

/**
 * `?onderwerp=` uit een link (bv. "Maatwerk" vanaf een detailpagina) → de optie die daarbij hoort.
 * Vergelijkt met de sleutel en met de Nederlandse en de vertaalde tekst; onbekend = de eerste optie.
 */
function subjectFromParam(param: string | undefined, labels: FormTexts["subjects"]): SubjectKey {
  const wanted = param?.trim().toLowerCase();
  if (!wanted) return SUBJECT_KEYS[0];
  return (
    SUBJECT_KEYS.find((key) =>
      [key, SUBJECT_VALUES[key], labels[key]].some((text) => text.toLowerCase().startsWith(wanted)),
    ) ?? SUBJECT_KEYS[0]
  );
}

interface ContactFormProps {
  lang: Lang;
  defaultOnderwerp?: string;
  defaultBericht?: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  message?: string;
}

function validate(data: FormData, t: FormTexts): FormErrors {
  const errors: FormErrors = {};
  const name = (data.get("name") as string | null)?.trim() ?? "";
  const email = (data.get("email") as string | null)?.trim() ?? "";
  const message = (data.get("message") as string | null)?.trim() ?? "";

  if (name.length < 2) {
    errors.name = t.errorName;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = t.errorEmail;
  }
  if (message.length < 10) {
    errors.message = t.errorMessage;
  }
  return errors;
}

const inputClasses =
  "w-full rounded-lg border border-iron-700/50 bg-iron-800 px-4 py-3 text-cream placeholder:text-cream/40 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-copper/50 focus:border-copper/50";

const errorInputClasses =
  "w-full rounded-lg border border-rust bg-iron-800 px-4 py-3 text-cream placeholder:text-cream/40 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-rust/50 focus:border-rust/50";

const labelClasses =
  "mb-2 block text-sm tracking-widest uppercase text-cream/70";

export default function ContactForm({
  lang,
  defaultOnderwerp,
  defaultBericht,
}: ContactFormProps) {
  const t = getDict(lang).contact.form;
  const [formState, setFormState] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [errors, setErrors] = useState<FormErrors>({});
  const subjectRef = useRef<HTMLSelectElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // De voorgevulde waarden komen uit de querystring en zijn er pas na het laden (zie ContactContent).
  // Alleen invullen zolang de bezoeker het veld niet zelf heeft aangeraakt.
  useEffect(() => {
    if (defaultOnderwerp && subjectRef.current) {
      subjectRef.current.value = SUBJECT_VALUES[subjectFromParam(defaultOnderwerp, t.subjects)];
    }
    if (defaultBericht && messageRef.current && !messageRef.current.value) {
      messageRef.current.value = defaultBericht;
    }
  }, [defaultOnderwerp, defaultBericht, t.subjects]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const validationErrors = validate(formData, t);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      // Naar het eerste veld dat nog niet klopt
      const first = (["name", "email", "message"] as const).find((k) => validationErrors[k]);
      if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    setErrors({});
    setFormState("submitting");

    try {
      const response = await fetch(FORMSPREE_URL, {
        method: "POST",
        body: formData,
        headers: { Accept: "application/json" },
      });

      setFormState(response.ok ? "success" : "error");
    } catch {
      setFormState("error");
    }
  };

  if (formState === "success") {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center justify-center py-16 text-center"
      >
        {/* Animated checkmark */}
        <motion.svg
          width="64"
          height="64"
          viewBox="0 0 64 64"
          fill="none"
          className="text-copper"
        >
          <motion.circle
            cx="32"
            cy="32"
            r="28"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
          <motion.path
            d="M20 32L28 40L44 24"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.4, delay: 0.5, ease: "easeOut" }}
          />
        </motion.svg>

        <h3 className="mt-6 font-playfair text-2xl text-cream">
          {t.sentHeading}
        </h3>
        <p className="mt-2 text-cream/70">
          {t.sentText}
        </p>
        <button
          onClick={() => setFormState("idle")}
          className="mt-6 text-sm tracking-widest uppercase text-copper transition-colors duration-300 hover:text-copper-light"
        >
          {t.sendAnother}
        </button>
      </motion.div>
    );
  }

  const fields = [
    { key: "name", delay: 0 },
    { key: "email", delay: 0.1 },
    { key: "phone", delay: 0.2 },
    { key: "_subject", delay: 0.3 },
    { key: "message", delay: 0.4 },
  ] as const;

  return (
    <form
      ref={formRef}
      action={FORMSPREE_URL}
      method="POST"
      onSubmit={handleSubmit}
      noValidate
    >
      {/* Taal van de pagina, zodat Gijs ziet in welke taal hij kan antwoorden */}
      <input type="hidden" name="taal" value={lang} />
      {/* Honeypot van Formspree: mensen zien dit veld niet, spamrobots vullen het in */}
      <input
        type="text"
        name="_gotcha"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

      {/* Naam */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: fields[0].delay }}
        className="mb-5"
      >
        <label htmlFor="contact-name" className={labelClasses}>
          {t.name} <span className="text-copper">*</span>
        </label>
        <input
          type="text"
          id="contact-name"
          name="name"
          autoComplete="name"
          required
          minLength={2}
          placeholder={t.namePlaceholder}
          aria-required="true"
          aria-invalid={errors.name ? "true" : undefined}
          aria-describedby={errors.name ? "name-error" : undefined}
          className={errors.name ? errorInputClasses : inputClasses}
        />
        {errors.name && (
          <p id="name-error" className="mt-1 text-sm text-rust-text" role="alert">
            {errors.name}
          </p>
        )}
      </motion.div>

      {/* E-mail */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: fields[1].delay }}
        className="mb-5"
      >
        <label htmlFor="contact-email" className={labelClasses}>
          {t.email} <span className="text-copper">*</span>
        </label>
        <input
          type="email"
          id="contact-email"
          name="email"
          autoComplete="email"
          required
          placeholder={t.emailPlaceholder}
          aria-required="true"
          aria-invalid={errors.email ? "true" : undefined}
          aria-describedby={errors.email ? "email-error" : undefined}
          className={errors.email ? errorInputClasses : inputClasses}
        />
        {errors.email && (
          <p id="email-error" className="mt-1 text-sm text-rust-text" role="alert">
            {errors.email}
          </p>
        )}
      </motion.div>

      {/* Telefoon */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: fields[2].delay }}
        className="mb-5"
      >
        <label htmlFor="contact-phone" className={labelClasses}>
          {t.phone} <span className="text-cream/60">{t.optional}</span>
        </label>
        <input
          type="tel"
          id="contact-phone"
          name="phone"
          autoComplete="tel"
          placeholder={t.phonePlaceholder}
          className={inputClasses}
        />
      </motion.div>

      {/* Onderwerp */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: fields[3].delay }}
        className="mb-5"
      >
        <label htmlFor="contact-subject" className={labelClasses}>
          {t.subject}
        </label>
        <div className="relative">
          <select
            ref={subjectRef}
            id="contact-subject"
            name="_subject"
            defaultValue={SUBJECT_VALUES[subjectFromParam(defaultOnderwerp, t.subjects)]}
            className={`${inputClasses} appearance-none pr-10`}
          >
            {SUBJECT_KEYS.map((key) => (
              <option key={key} value={SUBJECT_VALUES[key]}>
                {t.subjects[key]}
              </option>
            ))}
          </select>
          {/* Custom chevron */}
          <svg
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-cream/50"
            fill="none"
            viewBox="0 0 20 20"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M6 8l4 4 4-4"
            />
          </svg>
        </div>
      </motion.div>

      {/* Bericht */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: fields[4].delay }}
        className="mb-6"
      >
        <label htmlFor="contact-message" className={labelClasses}>
          {t.message} <span className="text-copper">*</span>
        </label>
        <textarea
          ref={messageRef}
          id="contact-message"
          name="message"
          required
          minLength={10}
          rows={5}
          placeholder={t.messagePlaceholder}
          defaultValue={defaultBericht}
          aria-required="true"
          aria-invalid={errors.message ? "true" : undefined}
          aria-describedby={errors.message ? "message-error" : undefined}
          className={`${errors.message ? errorInputClasses : inputClasses} resize-y`}
        />
        {errors.message && (
          <p
            id="message-error"
            className="mt-1 text-sm text-rust-text"
            role="alert"
          >
            {errors.message}
          </p>
        )}
      </motion.div>

      {/* Error banner */}
      {formState === "error" && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4 rounded-lg border border-rust/30 bg-rust/10 px-4 py-3 text-sm text-cream/80"
          role="alert"
        >
          {t.failed}{" "}
          <a
            href="mailto:info@gijzerwerken.com"
            className="text-copper underline hover:text-copper-light"
          >
            info@gijzerwerken.com
          </a>
          .
        </motion.div>
      )}

      {/* Submit */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.5 }}
      >
        <button
          type="submit"
          disabled={formState === "submitting"}
          className="inline-flex items-center gap-2 rounded-lg bg-copper px-8 py-3 text-sm font-semibold tracking-widest uppercase text-iron-900 transition-all duration-150 hover:bg-copper-light active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {formState === "submitting" ? (
            <>
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-iron-900/30 border-t-iron-900" />
              {t.sending}
            </>
          ) : (
            t.submit
          )}
        </button>
      </motion.div>
    </form>
  );
}
