#!/usr/bin/env python3
"""
Freestyle Crew Manager — Live Data Scraper
Extrae datos reales de MCs desde FreestyleStats.com y genera live-data.json
para el sistema de sync semanal (GitHub Actions cron o ejecución manual).

Uso:
    python update_live_data.py           # genera live-data.json en el directorio actual
    python update_live_data.py --pretty  # JSON formateado (dev)
"""

import json
import re
import sys
import os
from datetime import datetime, timezone

try:
    import requests
except ImportError:
    print("ERROR: Se necesita 'requests'. Instala con: pip install requests")
    sys.exit(1)

# --- Configuración ---

BASE_URL = "https://freestylestats.com/profile"
ASSET_BASE = "https://assets.freestylestats.com/assets"
OUTPUT_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "live-data.json")

# Slugs de FreestyleStats para cada MC del juego
MC_SLUGS = {
    "kavron":    {"slug": "kavron",    "name": "Kavron"},
    "kharma":    {"slug": "kharmazs",  "name": "Kharma"},
    "iban":      {"slug": "iban",      "name": "Ibán"},
    "fabiuki":   {"slug": "fabiuki",   "name": "Fabiuki"},
    "nqp":       {"slug": "nqp",       "name": "NQP"},
    "sozat":     {"slug": "sozat",     "name": "Sozat"},
    "michu":     {"slug": "michu",     "name": "Michu"},
    "alek":      {"slug": "alek",      "name": "Alek"},
    "sweetpain": {"slug": "sweetpain", "name": "Sweet Pain"},
    "mnak":      {"slug": "mnak",      "name": "Mnak"},
    "mecha":     {"slug": "mecha",     "name": "Mecha"},
    "larrix":    {"slug": "larrix",    "name": "Larrix"},
    "gazir":     {"slug": "gazir",     "name": "Gazir"},
    "chuty":     {"slug": "chuty",     "name": "Chuty"},
    "aczino":    {"slug": "aczino",    "name": "Aczino"},
}

HEADERS = {
    "User-Agent": "FreestyleCrewManager/1.0 (data-sync)",
    "Accept": "text/html,application/xhtml+xml",
    "Accept-Language": "es-ES,es;q=0.9",
}

REQUEST_TIMEOUT = 15  # segundos


def clean_html(html: str) -> str:
    """Quita script/style tags y aplana HTML a texto con pipes como separadores."""
    clean = re.sub(r'<script[^>]*>.*?</script>', '', html, flags=re.DOTALL)
    clean = re.sub(r'<style[^>]*>.*?</style>', '', clean, flags=re.DOTALL)
    return clean


def extract_stats_from_html(html: str) -> dict:
    """
    Extrae victorias, derrotas y medallas del HTML visible de FreestyleStats.
    El HTML tiene bloques como:
      <div ...> 256 </div> <span ...>victorias</span>
      <div ...> 48 </div>  <span ...>derrotas</span>
      <div ...> 84% </div> <span ...>% victorias</span>
    """
    result = {"wins": 0, "losses": 0, "winrate": 0.0, "golds": 0, "silvers": 0, "bronzes": 0}

    clean = clean_html(html)

    # --- Victorias ---
    # Pattern: un número seguido (con tags intermedios) de la palabra "victorias"
    # En el HTML limpio aparece como: "256 | | victorias"
    wins_match = re.search(
        r'(\d+)\s*(?:<[^>]*>\s*)*(?:</?\w[^>]*>\s*)*victorias',
        html, re.IGNORECASE
    )
    if not wins_match:
        # Fallback: buscar en texto limpio
        text = re.sub(r'<[^>]+>', ' ', clean)
        wins_match = re.search(r'(\d+)\s+victorias', text, re.IGNORECASE)
    if wins_match:
        result["wins"] = int(wins_match.group(1))

    # --- Derrotas ---
    losses_match = re.search(
        r'(\d+)\s*(?:<[^>]*>\s*)*(?:</?\w[^>]*>\s*)*derrotas',
        html, re.IGNORECASE
    )
    if not losses_match:
        text = re.sub(r'<[^>]+>', ' ', clean)
        losses_match = re.search(r'(\d+)\s+derrotas', text, re.IGNORECASE)
    if losses_match:
        result["losses"] = int(losses_match.group(1))

    # --- % Victorias (winrate) ---
    wr_match = re.search(
        r'(\d+)%\s*(?:<[^>]*>\s*)*(?:</?\w[^>]*>\s*)*%?\s*victorias',
        html, re.IGNORECASE
    )
    if not wr_match:
        text = re.sub(r'<[^>]+>', ' ', clean)
        wr_match = re.search(r'(\d+)\s*%\s+(?:%\s+)?victorias', text, re.IGNORECASE)
    if wr_match:
        result["winrate"] = int(wr_match.group(1)) / 100.0
    elif result["wins"] + result["losses"] > 0:
        result["winrate"] = round(result["wins"] / (result["wins"] + result["losses"]), 3)

    # --- Medallas (1er/2do/3er lugar con conteo) ---
    text = re.sub(r'<[^>]+>', ' | ', clean)

    # Pattern: "| 10 | ... Medalla de oro | 1er lugar"
    gold_match = re.search(r'(\d+)\s*\|[^|]*(?:1er lugar|Medalla de oro)', text, re.IGNORECASE)
    if gold_match:
        result["golds"] = int(gold_match.group(1))

    silver_match = re.search(r'(\d+)\s*\|[^|]*(?:2do lugar|Medalla de plata)', text, re.IGNORECASE)
    if silver_match:
        result["silvers"] = int(silver_match.group(1))

    bronze_match = re.search(r'(\d+)\s*\|[^|]*(?:3er lugar|Medalla de bronce)', text, re.IGNORECASE)
    if bronze_match:
        result["bronzes"] = int(bronze_match.group(1))

    return result


def fetch_mc_profile(mc_id: str, info: dict) -> dict:
    """Scrape un perfil de MC desde FreestyleStats."""
    slug = info["slug"]
    url = f"{BASE_URL}/{slug}"
    result = {
        "id": mc_id,
        "name": info["name"],
        "slug": slug,
        "avatar": None,
        "wins": 0,
        "losses": 0,
        "totalBattles": 0,
        "winrate": 0.0,
        "golds": 0,
        "silvers": 0,
        "bronzes": 0,
        "scrapedOk": False,
    }

    try:
        resp = requests.get(url, headers=HEADERS, timeout=REQUEST_TIMEOUT, allow_redirects=True)
        if resp.status_code != 200:
            print(f"  ⚠ {mc_id}: HTTP {resp.status_code} en {url}")
            return result

        html = resp.text

        # --- Avatar ---
        avatar_match = re.search(
            r'<img[^>]+src="(https://assets\.freestylestats\.com/assets/[^"]+)"',
            html
        )
        if avatar_match:
            raw_url = avatar_match.group(1)
            # Normalizar a 256x256
            base_id = re.search(r'/assets/([a-f0-9\-]+)', raw_url)
            if base_id:
                result["avatar"] = f"{ASSET_BASE}/{base_id.group(1)}?width=256&height=256&format=auto"
            else:
                result["avatar"] = raw_url

        # --- Stats de batallas ---
        stats = extract_stats_from_html(html)
        result["wins"] = stats["wins"]
        result["losses"] = stats["losses"]
        result["winrate"] = stats["winrate"]
        result["golds"] = stats["golds"]
        result["silvers"] = stats["silvers"]
        result["bronzes"] = stats["bronzes"]
        result["totalBattles"] = result["wins"] + result["losses"]

        result["scrapedOk"] = True

        medals_str = ""
        if result["golds"]:
            medals_str += f" 🥇×{result['golds']}"
        if result["silvers"]:
            medals_str += f" 🥈×{result['silvers']}"
        if result["bronzes"]:
            medals_str += f" 🥉×{result['bronzes']}"

        print(f"  ✓ {mc_id}: {result['wins']}W-{result['losses']}L ({result['winrate']:.0%} WR){medals_str}, avatar={'✓' if result['avatar'] else '✗'}")

    except requests.exceptions.Timeout:
        print(f"  ✗ {mc_id}: Timeout ({REQUEST_TIMEOUT}s)")
    except requests.exceptions.ConnectionError:
        print(f"  ✗ {mc_id}: Error de conexión")
    except Exception as e:
        print(f"  ✗ {mc_id}: Error inesperado: {e}")

    return result


def calculate_form_delta(mc_data: dict) -> int:
    """
    Calcula un delta de valor de mercado basado en el winrate.
    > 65% WR = +150, > 55% = +50, > 45% = 0, < 45% = -50, < 35% = -150
    """
    wr = mc_data.get("winrate", 0.5)
    total = mc_data.get("totalBattles", 0)

    if total < 3:
        return 0  # No hay suficientes datos
    if wr >= 0.65:
        return 150
    elif wr >= 0.55:
        return 50
    elif wr >= 0.45:
        return 0
    elif wr >= 0.35:
        return -50
    else:
        return -150


def build_medals_summary(mc_data: dict) -> list:
    """Genera una lista legible de medallas para el JSON de salida."""
    medals = []
    if mc_data.get("golds", 0) > 0:
        medals.append(f"{mc_data['golds']}× Oro (1er lugar)")
    if mc_data.get("silvers", 0) > 0:
        medals.append(f"{mc_data['silvers']}× Plata (2do lugar)")
    if mc_data.get("bronzes", 0) > 0:
        medals.append(f"{mc_data['bronzes']}× Bronce (3er lugar)")
    return medals


def main():
    pretty = "--pretty" in sys.argv

    print("=" * 60)
    print("Freestyle Crew Manager — Live Data Sync")
    print(f"Scraping {len(MC_SLUGS)} MCs desde FreestyleStats.com...")
    print("=" * 60)

    now = datetime.now(timezone.utc)
    iso_week = now.isocalendar()

    mcs_data = {}
    highlights = []
    scraped_count = 0
    errors = []

    for mc_id, info in MC_SLUGS.items():
        data = fetch_mc_profile(mc_id, info)
        form_delta = calculate_form_delta(data)
        medals = build_medals_summary(data)

        mcs_data[mc_id] = {
            "name": data["name"],
            "avatar": data["avatar"],
            "wins": data["wins"],
            "losses": data["losses"],
            "totalBattles": data["totalBattles"],
            "winrate": data["winrate"],
            "formDelta": form_delta,
            "medals": medals,
            "golds": data.get("golds", 0),
            "silvers": data.get("silvers", 0),
            "bronzes": data.get("bronzes", 0),
            "scrapedOk": data["scrapedOk"],
        }

        if data["scrapedOk"]:
            scraped_count += 1
            # Generar highlights para MCs con buen WR
            if data["winrate"] >= 0.60 and data["totalBattles"] >= 5:
                highlights.append(
                    f"{data['name']} en racha ({data['wins']}V-{data['losses']}D, "
                    f"{data['winrate']:.0%} WR)"
                )
        else:
            errors.append(mc_id)

    # Construir JSON final
    output = {
        "updatedAt": now.isoformat(),
        "weekNumber": iso_week.week,
        "year": now.year,
        "scrapedCount": scraped_count,
        "totalMCs": len(MC_SLUGS),
        "errors": errors,
        "mcs": mcs_data,
        "weeklyHighlights": highlights[:8],
    }

    # Escribir archivo
    indent = 2 if pretty else None
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=indent)

    print()
    print(f"{'=' * 60}")
    print(f"✓ live-data.json generado: {scraped_count}/{len(MC_SLUGS)} MCs OK")
    if errors:
        print(f"⚠ Errores en: {', '.join(errors)}")
    print(f"→ {OUTPUT_FILE}")
    print(f"{'=' * 60}")

    # Exit con error si más de la mitad falló
    if scraped_count < len(MC_SLUGS) // 2:
        print("ERROR: Demasiados fallos. No se actualiza el JSON de producción.")
        sys.exit(1)


if __name__ == "__main__":
    main()
