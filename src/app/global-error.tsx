'use client';

import { useState } from 'react';
import { HTML_LANG, getDict, splitLang, type Lang } from '@/i18n';

// Vangt fouten in een root layout zelf en vervangt dan het hele document, dus er is hier geen
// layout die de taal kent. De taal komt uit het adres (/en of niet); is dat niet te lezen, dan
// staan beide talen onder elkaar.
function langFromLocation(): Lang | null {
  try {
    return splitLang(window.location.pathname).lang;
  } catch {
    return null;
  }
}

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [lang] = useState<Lang | null>(langFromLocation);
  const langs: Lang[] = lang ? [lang] : ['nl', 'en'];

  return (
    <html lang={lang ? HTML_LANG[lang] : 'nl'}>
      <body className="bg-[#0a0a0a]">
        <div className="min-h-screen flex items-center justify-center px-6">
          <div className="text-center">
            {langs.map((l) => {
              const t = getDict(l).error;
              return (
                <div key={l} lang={HTML_LANG[l]} className="mb-10 last:mb-0">
                  <h2 className="text-3xl text-[#f5f0eb] mb-4" style={{ fontFamily: 'serif' }}>
                    {t.heading}
                  </h2>
                  <p className="text-[#f5f0eb]/60 mb-8">
                    {t.globalText}
                  </p>
                  <button
                    onClick={reset}
                    className="px-6 py-3 bg-[#c47a2a] text-[#0a0a0a] font-medium rounded-lg hover:bg-[#e8a849] transition-colors"
                  >
                    {t.retry}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </body>
    </html>
  );
}
