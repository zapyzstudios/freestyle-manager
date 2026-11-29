# Freestyle Crew Manager — Street Edition

> Un simulador de manager de freestyle rap (estilo Football Manager / Comunio) con MCs reales de la escena hispana.

![FMS](https://img.shields.io/badge/FMS-Scoring%203%2F2%2F1%2F0-facc15?style=flat-square)
![GitHub Pages](https://img.shields.io/badge/Deploy-GitHub%20Pages-222?style=flat-square)
![Weekly Sync](https://img.shields.io/badge/Data-Weekly%20Sync-00e5ff?style=flat-square)

## 🎮 Cómo jugar

1. **Funda tu Crew** — Pon nombre a tu crew de freestyle
2. **Ficha MCs** — Recluta competidores del mercado (Kavron, Chuty, Aczino...)
3. **Entrena** — Mejora stats de tus MCs cada semana
4. **Compite** — Juega 9 jornadas por temporada en formato FMS (3/2/1/0 pts)
5. **Asciende** — Sube de Div.3 Parque → Div.2 Regional → Div.1 Nacional

### Mecánicas clave

- **Scoring FMS**: Victoria directa (3 pts), Victoria réplica (2 pts), Derrota réplica (1 pt), Derrota directa (0 pts)
- **Economía Comunio**: Valor de mercado dinámico, primas por PTB, bonus MVP de jornada
- **15 MCs reales** con fotos y datos de [FreestyleStats.com](https://freestylestats.com)
- **3 divisiones** con ascenso directo, playoff de permanencia y descenso

## 🚀 Deploy en GitHub Pages

1. Haz fork o clona este repositorio
2. Ve a **Settings → Pages → Source: Deploy from branch → `main` / `(root)`**
3. Espera ~1 minuto y accede a `https://tu-usuario.github.io/freestyle-manager/`

Eso es todo. No hay backend, no hay build — el juego corre 100% en el navegador con `localStorage`.

## 📡 Sync semanal de datos reales

El juego actualiza automáticamente datos de MCs (winrate, fotos, valor de mercado) cada semana:

### Cómo funciona

```
GitHub Actions (Lunes 08:00 UTC)
  → Ejecuta update_live_data.py
  → Scrape de FreestyleStats.com (15 MCs)
  → Genera live-data.json
  → Commit + Push automático
  → GitHub Pages sirve el JSON actualizado
  → El juego en el browser detecta el nuevo JSON
  → Actualiza avatares, WR, marketValue sin romper tu partida
```

### Ejecutar manualmente

```bash
# Local
pip install -r requirements.txt
python update_live_data.py --pretty

# Desde GitHub
# Actions → Weekly MC Data Sync → Run workflow
```

### Qué se actualiza vs qué se conserva

| Se actualiza (live sync) | Se conserva (tu partida) |
|---|---|
| Avatar/foto del MC | Stats de entrenamiento |
| Winrate real | Tu presupuesto y prestigio |
| Valor de mercado (±delta) | Roster y fichajes |
| Medallas y logros | Posición en la liga |
| | Temporada y jornada actual |

## 🏗️ Estructura del proyecto

```
freestyle-manager/
├── index.html          # UI principal (Tailwind CDN)
├── styles.css          # Estética FMS Broadcast + FIFA Street
├── data.js             # Base de datos de MCs, divisiones, config
├── app.js              # Motor del juego (~1800 líneas)
├── live-data.json      # Datos scrapeados (auto-generado)
├── update_live_data.py # Scraper de FreestyleStats
├── requirements.txt    # Dependencias Python (solo requests)
├── README.md
└── .github/
    └── workflows/
        └── weekly-sync.yml  # Cron semanal
```

## 🎨 Stack

- **HTML5 + Vanilla JS** — Zero build, zero dependencies
- **Tailwind CSS (CDN)** — Utility-first styling
- **localStorage** — Persistencia client-side
- **GitHub Pages** — Hosting estático gratuito
- **GitHub Actions** — Sync semanal automatizado
- **FreestyleStats API** — Datos reales de MCs

## 📌 Futuro (Phase 2)

- [ ] Supabase para ligas compartidas multijugador
- [ ] Sistema de draft / draft inverso
- [ ] Más MCs del circuito LATAM
- [ ] Eventos especiales (Red Bull, God Level)

---

*Hecho con 🎤 por ZEstudios*
