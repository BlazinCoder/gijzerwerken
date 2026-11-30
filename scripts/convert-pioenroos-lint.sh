#!/usr/bin/env bash
# Het Lint + Pioenroos (2026-11-30): WhatsApp-JPEG's uit ~/Downloads naar de site.
# Bronnen zijn al gecomprimeerd: foto's <= 1600px worden 1-op-1 gekopieerd (geen
# hercompressie, geen enhance). Alleen de 1536x2048-foto gaat naar 1200x1600 (q85),
# de vaste conventie "langste zijde 1600px". Draaien vanuit de repo-root.
set -euo pipefail

DL="$HOME/Downloads"
WA="$DL/WhatsApp Unknown 2026-11-30 at 20.46.21"
PORTFOLIO="public/images/portfolio"
PROCES="public/images/proces/pioenroos"
mkdir -p "$PROCES"

# Controleer de afmeting, want Finder kort namen af en WhatsApp nummert ze (1), (2).
expect() {
  local f="$1" w="$2" h="$3"
  [ -f "$f" ] || { echo "Niet gevonden: $f" >&2; exit 1; }
  local gw gh
  gw=$(sips -g pixelWidth "$f" | awk '/pixelWidth/{print $2}')
  gh=$(sips -g pixelHeight "$f" | awk '/pixelHeight/{print $2}')
  [ "$gw" = "$w" ] && [ "$gh" = "$h" ] || { echo "Onverwachte maat $gw x $gh: $f" >&2; exit 1; }
}

copy() { expect "$1" "$2" "$3"; cp "$1" "$4"; echo "kopie  $4 ($2x$3)"; }

# Het Lint
copy "$DL/Unknown.jpg" 960 1280 "$PORTFOLIO/het-lint.jpg"

# Pioenroos — galerij: cover -> close-up -> galerie met stoel
copy "$WA/WhatsApp Image 2026-11-25 at 22.17.23 (1).jpeg" 1200 1600 "$PORTFOLIO/pioenroos.jpg"
copy "$WA/WhatsApp Image 2026-11-25 at 22.17.23 (2).jpeg" 960 1280 "$PORTFOLIO/pioenroos-2.jpg"
SRC3="$WA/WhatsApp Image 2026-11-25 at 22.17.23.jpeg"
expect "$SRC3" 1536 2048
sips -Z 1600 -s format jpeg -s formatOptions 85 "$SRC3" --out "$PORTFOLIO/pioenroos-3.jpg" >/dev/null
echo "resize $PORTFOLIO/pioenroos-3.jpg (1200x1600, q85)"

# Pioenroos — maakproces: lastafel -> werkplaats
copy "$WA/WhatsApp Image 2026-11-25 at 22.17.26 (1).jpeg" 960 1280 "$PROCES/stap-1.jpg"
copy "$WA/WhatsApp Image 2026-11-25 at 22.17.26.jpeg" 720 1280 "$PROCES/stap-2.jpg"

# De video (22.17.25.mp4, screenrecording van een Instagram-post) wordt bewust niet gebruikt.
