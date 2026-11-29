/**
 * Freestyle Crew Manager — Street Edition
 * Ligas reales de 10 Crews (9 jornadas FMS 3/2/1/0 + Playoff) + Economía Comunio
 */

(() => {
  'use strict';

  let state = null;
  let activeTab = 'dashboard';
  let marketFilter = 'ALL';
  let battlePlayback = null;

  // --- Utilidades ---
  const deepClone = (obj) => JSON.parse(JSON.stringify(obj));
  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
  const formatMoney = (amount) => `${Math.round(amount).toLocaleString('es-ES')} €`;

  const escapeHTML = (str) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const calculateOVR = (mc) => {
    const s = mc.stats;
    return Math.round(
      s.ingenio * 0.24 +
      s.flow * 0.20 +
      s.metricas * 0.18 +
      s.dobleTempo * 0.16 +
      s.puestaEnEscena * 0.22
    );
  };

  const getCurrentDivision = () => DIVISIONS[clamp(state.divisionIndex || 0, 0, DIVISIONS.length - 1)];

  const getCrewTier = (prestige) => {
    if (prestige >= GAME_CONFIG.PRESTIGE_THRESHOLDS.Profesional) return 'Profesional';
    if (prestige >= GAME_CONFIG.PRESTIGE_THRESHOLDS.Regional) return 'Regional';
    return 'Parque';
  };

  const getTierBadgeClass = (tier) => {
    if (tier === 'Profesional') return 'tier-profesional';
    if (tier === 'Regional') return 'tier-regional';
    return 'tier-parque';
  };

  const getCromoClass = (tier) => {
    if (tier === 'Profesional') return 'cromo-profesional';
    if (tier === 'Regional') return 'cromo-regional';
    return 'cromo-parque';
  };

  const getStatBarColor = (val) => {
    if (val >= 88) return 'bg-gradient-to-r from-yellow-400 to-[#ff3b1f]';
    if (val >= 75) return 'bg-cyan-400';
    if (val >= 65) return 'bg-lime-400';
    return 'bg-zinc-400';
  };

  const renderPortraitImg = (mc, extraClasses = 'h-full w-full object-cover object-top') => {
    const initials = escapeHTML((mc.name || 'MC').slice(0, 2).toUpperCase());
    const fallback = `<div class="flex h-full w-full items-center justify-center bg-zinc-900 font-display text-2xl font-black italic text-yellow-400">${initials}</div>`;
    if (!mc.avatar) return fallback;

    return `<img src="${escapeHTML(mc.avatar)}" alt="${escapeHTML(mc.name)}" referrerpolicy="no-referrer" loading="lazy"
      class="${extraClasses}"
      onerror="this.outerHTML='<div class=&quot;flex h-full w-full items-center justify-center bg-zinc-900 font-display text-2xl font-black italic text-yellow-400&quot;>${initials}</div>'" />`;
  };

  const showToast = (message, type = 'info') => {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const palette = {
      success: 'border-yellow-400 bg-[#12131a] text-yellow-300 shadow-[4px_4px_0px_#000]',
      error: 'border-[#ff3b1f] bg-[#180d0d] text-[#ff8b73] shadow-[4px_4px_0px_#000]',
      warning: 'border-cyan-400 bg-[#0d1418] text-cyan-300 shadow-[4px_4px_0px_#000]',
      info: 'border-zinc-700 bg-[#12131a] text-zinc-200 shadow-[4px_4px_0px_#000]'
    };

    const el = document.createElement('div');
    el.className = `pointer-events-auto clip-bevel-sm border-l-4 px-4 py-3 font-mono-hud text-xs font-bold transition-all duration-200 ${palette[type] || palette.info}`;
    el.textContent = message;
    container.appendChild(el);

    setTimeout(() => {
      el.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => el.remove(), 220);
    }, 3200);
  };

  // --- Generador de Liga Round-Robin (10 Crews -> 9 Jornadas) ---
  const generateRoundRobinSchedule = (teamIds) => {
    const list = [...teamIds];
    // Mezcla aleatoria ligera manteniendo orden estable por temporada
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }

    const n = list.length;
    const rounds = [];
    const fixed = list[0];
    let rotating = list.slice(1);

    for (let r = 0; r < n - 1; r++) {
      const order = [fixed, ...rotating];
      const matches = [];
      for (let i = 0; i < n / 2; i++) {
        const a = order[i];
        const b = order[n - 1 - i];
        matches.push(r % 2 === 0 ? [a, b] : [b, a]);
      }
      rounds.push(matches);
      rotating = [rotating[rotating.length - 1], ...rotating.slice(0, rotating.length - 1)];
    }

    return rounds;
  };

  const buildLeagueSeason = (divisionIndex, crewName) => {
    const div = DIVISIONS[clamp(divisionIndex, 0, DIVISIONS.length - 1)];
    const standings = [
      {
        id: 'player',
        name: crewName || 'Mi Crew',
        city: 'Tu Crew',
        ovr: 0,
        aceName: 'Titular',
        isPlayer: true,
        pj: 0,
        v: 0,
        vr: 0,
        dr: 0,
        d: 0,
        ptb: 0,
        pts: 0
      },
      ...div.rivalCrews.map((rc) => ({
        id: rc.id,
        name: rc.name,
        city: rc.city,
        ovr: rc.ovr,
        aceName: rc.aceName,
        isPlayer: false,
        pj: 0,
        v: 0,
        vr: 0,
        dr: 0,
        d: 0,
        ptb: 0,
        pts: 0
      }))
    ];

    return {
      standings,
      schedule: generateRoundRobinSchedule(standings.map((t) => t.id)),
      roundIndex: 0,
      lastRoundResults: [],
      lastMvp: null,
      seasonPhase: 'league', // 'league' | 'playoff_pending' | 'season_over'
      playoffResult: null
    };
  };

  const sortStandings = (standings) =>
    [...standings].sort((a, b) => {
      if (b.pts !== a.pts) return b.pts - a.pts;
      if (b.ptb !== a.ptb) return b.ptb - a.ptb;
      if ((b.v + b.vr) !== (a.v + a.vr)) return (b.v + b.vr) - (a.v + a.vr);
      if (a.isPlayer !== b.isPlayer) return a.isPlayer ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

  const getPlayerRank = () => {
    const sorted = sortStandings(state.league.standings);
    return sorted.findIndex((t) => t.isPlayer) + 1;
  };

  // --- Persistencia en localStorage ---
  const pickWeeklyEvent = (excludeId = null) => {
    const pool = WEEKLY_EVENTS.filter((e) => e.id !== excludeId);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || WEEKLY_EVENTS[0];
    return {
      eventId: chosen.id,
      resolvedChoiceIndex: null,
      resultText: null,
      sponsorBet: null
    };
  };

  const getCrewScouting = (rivalCrew) => {
    if (!rivalCrew) return { topKey: 'ingenio', topLabel: 'Ingenio', tip: 'Sin datos' };
    const catalog = [...STARTER_MCS, ...MARKET_MCS];
    const realMatch = catalog.find(
      (m) => m.name.toLowerCase() === (rivalCrew.aceName || '').toLowerCase()
    );
    const keys = ['ingenio', 'flow', 'metricas', 'dobleTempo', 'puestaEnEscena'];
    let topKey = 'ingenio';
    if (realMatch) {
      topKey = keys.reduce((best, k) => (realMatch.stats[k] > realMatch.stats[best] ? k : best), keys[0]);
    } else {
      // Hash determinista por id de crew para que el scouting sea consistente toda la temporada
      const hash = (rivalCrew.id || '').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      topKey = keys[hash % keys.length];
    }
    const topLabel = STAT_LABELS[topKey] || topKey;
    const counter = BATTLE_TACTICS.find((t) => t.counters === topKey);
    return {
      topKey,
      topLabel,
      counterName: counter ? counter.name : null
    };
  };

  const getSelectedTactic = () =>
    BATTLE_TACTICS.find((t) => t.id === state.selectedTacticId) || BATTLE_TACTICS[0];

  const createInitialState = (crewName = '') => {
    const roster = deepClone(STARTER_MCS);
    const market = deepClone(MARKET_MCS);
    const weeklyPlans = {};
    roster.forEach((mc) => {
      weeklyPlans[mc.id] = 'ingenio';
    });

    return {
      crewName,
      needsOnboarding: !crewName,
      week: 1,
      season: 1,
      divisionIndex: 0,
      budget: GAME_CONFIG.INITIAL_BUDGET,
      prestige: GAME_CONFIG.INITIAL_PRESTIGE,
      wins: 0,
      losses: 0,
      roster,
      market,
      marketDeltas: {},
      weeklyPlans,
      selectedCompetitorId: roster[0].id,
      selectedTacticId: BATTLE_TACTICS[0].id,
      weeklyEvent: pickWeeklyEvent(),
      league: buildLeagueSeason(0, crewName),
      history: [],
      news: [
        'Arranca la Temporada 1 en Div.3 Parque (9 jornadas · formato FMS 3/2/1/0).',
        'Top 2 suben directo a Liga Regional; 3º juega Playoff de ascenso.'
      ]
    };
  };

  const hydrateSave = (parsed) => {
    const catalog = [...STARTER_MCS, ...MARKET_MCS];
    const byId = new Map(catalog.map((m) => [m.id, m]));
    const patchList = (list) =>
      list.map((mc) => {
        const key = mc.id === 'soiat' ? 'sozat' : mc.id;
        const ref = byId.get(key);
        if (!ref) return mc;
        return {
          ...mc,
          id: ref.id,
          name: mc.id === 'soiat' ? ref.name : mc.name,
          avatar: mc.avatar || ref.avatar,
          realStatsNote: mc.realStatsNote || ref.realStatsNote
        };
      });

    parsed.roster = patchList(parsed.roster);
    parsed.market = patchList(parsed.market);
    if (!parsed.marketDeltas) parsed.marketDeltas = {};
    if (!parsed.selectedTacticId) parsed.selectedTacticId = BATTLE_TACTICS[0].id;
    if (!parsed.weeklyEvent || !parsed.weeklyEvent.eventId) parsed.weeklyEvent = pickWeeklyEvent();
    if (!parsed.season) parsed.season = 1;
    if (typeof parsed.divisionIndex !== 'number') {
      parsed.divisionIndex = parsed.prestige >= 70 ? 2 : parsed.prestige >= 35 ? 1 : 0;
    }
    if (!parsed.league || !Array.isArray(parsed.league.standings) || !Array.isArray(parsed.league.schedule)) {
      parsed.league = buildLeagueSeason(parsed.divisionIndex, parsed.crewName);
    }
    return parsed;
  };

  const saveState = () => {
    try {
      localStorage.setItem(GAME_CONFIG.STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Error guardando en localStorage:', err);
    }
  };

  const loadState = () => {
    try {
      const raw = localStorage.getItem(GAME_CONFIG.STORAGE_KEY);
      if (!raw) return createInitialState('');
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.roster) || parsed.roster.length === 0) {
        return createInitialState('');
      }
      return hydrateSave(parsed);
    } catch (err) {
      console.warn('Partida corrupta, reiniciando estado:', err);
      return createInitialState('');
    }
  };

  const addNews = (msg) => {
    state.news.unshift(`T${state.season}·J${String(Math.min(9, state.league.roundIndex + 1)).padStart(2, '0')} // ${msg}`);
    if (state.news.length > 8) state.news.pop();
  };

  // --- Acciones de Crew ---
  const setWeeklyPlan = (mcId, planId) => {
    state.weeklyPlans[mcId] = planId;
    saveState();
    renderAll();
  };

  const signMC = (mcId) => {
    const idx = state.market.findIndex((m) => m.id === mcId);
    if (idx === -1) return;
    const mc = state.market[idx];

    if (state.roster.length >= GAME_CONFIG.MAX_ROSTER_SIZE) {
      showToast(`ROSTER LLENO (MÁX ${GAME_CONFIG.MAX_ROSTER_SIZE} MCS).`, 'error');
      return;
    }

    const requiredPrestige = GAME_CONFIG.PRESTIGE_THRESHOLDS[mc.tier] || 0;
    if (state.prestige < requiredPrestige) {
      showToast(`NECESITAS ${requiredPrestige} PRESTIGIO PARA FICHAR A ${mc.name.toUpperCase()}.`, 'warning');
      return;
    }

    if (state.budget < mc.marketValue) {
      showToast(`CAJA INSUFICIENTE. FALTAN ${formatMoney(mc.marketValue - state.budget)}.`, 'error');
      return;
    }

    state.budget -= mc.marketValue;
    state.market.splice(idx, 1);
    state.roster.push(mc);
    state.weeklyPlans[mc.id] = 'descanso';
    addNews(`FICHAJE: ${mc.name} (${mc.tier}) firma por ${formatMoney(mc.marketValue)}.`);
    saveState();
    renderAll();
    showToast(`¡${mc.name.toUpperCase()} FICHADO POR ${formatMoney(mc.marketValue)}!`, 'success');
  };

  const releaseMC = (mcId) => {
    if (state.roster.length <= GAME_CONFIG.MIN_ROSTER_SIZE) {
      showToast('DEBES MANTENER AL MENOS 1 MC EN LA CREW.', 'warning');
      return;
    }
    const idx = state.roster.findIndex((m) => m.id === mcId);
    if (idx === -1) return;
    const mc = state.roster[idx];

    const refund = Math.round(mc.marketValue * 0.4);
    state.budget += refund;
    state.roster.splice(idx, 1);
    delete state.weeklyPlans[mc.id];
    state.market.push(mc);

    if (state.selectedCompetitorId === mc.id && state.roster.length > 0) {
      state.selectedCompetitorId = state.roster[0].id;
    }

    addNews(`SALIDA: ${mc.name} deja la Crew (+${formatMoney(refund)}).`);
    saveState();
    renderAll();
    showToast(`${mc.name.toUpperCase()} LIBERADO (+${formatMoney(refund)}).`, 'info');
  };

  // --- Construcción de Rival Real para un cruce ---
  const buildOpponentMCFromCrew = (rivalCrew, tier) => {
    const catalog = [...STARTER_MCS, ...MARKET_MCS];
    const realMatch = catalog.find(
      (m) => m.name.toLowerCase() === (rivalCrew.aceName || '').toLowerCase()
    );

    if (realMatch) {
      const cloned = deepClone(realMatch);
      // Pequeño ajuste de forma moral/energía realista
      cloned.stats.moral = clamp(cloned.stats.moral + Math.floor(Math.random() * 9 - 4), 60, 95);
      return cloned;
    }

    const base = rivalCrew.ovr || (tier === 'Profesional' ? 85 : tier === 'Regional' ? 74 : 60);
    return {
      id: `mc_${rivalCrew.id}`,
      name: rivalCrew.aceName || rivalCrew.name,
      country: 'ES',
      city: rivalCrew.city || 'Circuito',
      age: 23,
      tier,
      specialty: 'Competidor de Liga',
      avatar: '',
      stats: {
        ingenio: clamp(base + Math.floor(Math.random() * 5 - 2), 45, 95),
        flow: clamp(base + Math.floor(Math.random() * 5 - 2), 45, 95),
        metricas: clamp(base + Math.floor(Math.random() * 5 - 2), 45, 95),
        dobleTempo: clamp(base + Math.floor(Math.random() * 5 - 2), 45, 95),
        puestaEnEscena: clamp(base + Math.floor(Math.random() * 5 - 2), 45, 95),
        moral: 76,
        energia: 88
      }
    };
  };

  // --- Motor de Batalla ---
  const computeRoundScore = (mc, weights) => {
    const s = mc.stats;
    let base = 0;
    Object.entries(weights).forEach(([statKey, weight]) => {
      base += (s[statKey] || 60) * weight;
    });

    const moralMod = (s.moral - 65) * 0.08;
    const energyMod = s.energia < 35 ? Math.max(-3.0, -((35 - s.energia) * 0.12)) : (s.energia - 70) * 0.04;

    const roll = Math.random();
    let inspiration = (Math.random() * 11) - 4.5;
    let eventTag = null;

    if (roll > 0.9) {
      inspiration += 4.5;
      eventTag = 'viral';
    } else if (roll < 0.08) {
      inspiration -= 4.0;
      eventTag = 'choke';
    }

    const total = Math.max(35, Number((base + moralMod + energyMod + inspiration).toFixed(1)));
    return { score: total, eventTag };
  };

  const buildNarration = (mcName, res, roundLabel, topic) => {
    if (res.eventTag === 'viral') {
      return `[MINUTO HISTÓRICO] ${mcName} clava un punchline brutal ${topic ? `sobre "${topic}" ` : ''}y hace temblar la tarima (${res.score} pts).`;
    }
    if (res.eventTag === 'choke') {
      return `[TRABA] ${mcName} se engancha en el patrón durante ${roundLabel} y regala puntos al jurado (${res.score} pts).`;
    }
    if (res.score >= 82) {
      return `[DOMINIO] ${mcName} impone su nivel en ${roundLabel} con respuestas al instante (${res.score} pts).`;
    }
    if (res.score >= 68) {
      return `[SÓLIDO] ${mcName} mantiene la línea en ${roundLabel} conectando bien con el público (${res.score} pts).`;
    }
    return `[DISCRETO] ${mcName} pasa por ${roundLabel} sin terminar de romper la plaza (${res.score} pts).`;
  };

  const simulateBattle = (p1, p2, competitionLabel, p2CrewName, tactic = null, rivalTopStatKey = null) => {
    const fighter1 = deepClone(p1);
    let tacticCounterBonus = 0;
    if (tactic && tactic.statMods) {
      Object.entries(tactic.statMods).forEach(([k, delta]) => {
        fighter1.stats[k] = clamp((fighter1.stats[k] || 60) + delta, 1, 99);
      });
      if (rivalTopStatKey && tactic.counters === rivalTopStatKey) {
        tacticCounterBonus = 1.1; // +1.1 por ronda (~+3.3 PTB total) por lectura táctica
      }
    }

    const topic = BATTLE_TOPICS[Math.floor(Math.random() * BATTLE_TOPICS.length)];
    const roundConfigs = [
      {
        title: 'RONDA 01 // MINUTO LIBRE',
        subtitle: tactic ? `Plan táctico: ${tactic.name}${tacticCounterBonus > 0 ? ' (COUNTER ✔)' : ''}` : 'Fluidez, ingenio y presencia inicial',
        topic: null,
        weights: { flow: 0.35, ingenio: 0.35, puestaEnEscena: 0.30 }
      },
      {
        title: `RONDA 02 // TEMÁTICA: ${topic.toUpperCase()}`,
        subtitle: 'Adaptación conceptual y estructuras',
        topic,
        weights: { ingenio: 0.45, metricas: 0.35, flow: 0.20 }
      },
      {
        title: 'RONDA 03 // 4x4 SANGRE',
        subtitle: 'Respuesta directa y cierre de tarima',
        topic: null,
        weights: { ingenio: 0.35, dobleTempo: 0.25, puestaEnEscena: 0.25, moral: 0.15 }
      }
    ];

    let p1Total = 0;
    let p2Total = 0;
    const steps = [];

    roundConfigs.forEach((cfg) => {
      const r1 = computeRoundScore(fighter1, cfg.weights);
      if (tacticCounterBonus > 0) {
        r1.score = Number((r1.score + tacticCounterBonus).toFixed(1));
      }
      const r2 = computeRoundScore(p2, cfg.weights);
      p1Total = Number((p1Total + r1.score).toFixed(1));
      p2Total = Number((p2Total + r2.score).toFixed(1));

      steps.push({
        title: cfg.title,
        subtitle: cfg.subtitle,
        p1Round: r1.score,
        p2Round: r2.score,
        p1Total,
        p2Total,
        p1Text: buildNarration(fighter1.name, r1, cfg.title, cfg.topic),
        p2Text: buildNarration(p2.name, r2, cfg.title, cfg.topic),
        isReplica: false
      });
    });

    let hadReplica = false;
    let won = p1Total >= p2Total;
    if (Math.abs(p1Total - p2Total) <= 3.5) {
      hadReplica = true;
      const repWeights = { ingenio: 0.40, puestaEnEscena: 0.30, dobleTempo: 0.15, moral: 0.15 };
      const r1 = computeRoundScore(fighter1, repWeights);
      const r2 = computeRoundScore(p2, repWeights);

      if (Math.abs(r1.score - r2.score) < 0.2) {
        r1.score = Number((r1.score + 0.8).toFixed(1));
      }

      p1Total = Number((p1Total + r1.score).toFixed(1));
      p2Total = Number((p2Total + r2.score).toFixed(1));
      won = r1.score > r2.score;

      steps.push({
        title: '⚡ ¡RÉPLICA! // 4x4 MUERTE SÚBITA',
        subtitle: 'El jurado pide desempate: quien gane esta ronda se lleva la batalla',
        p1Round: r1.score,
        p2Round: r2.score,
        p1Total,
        p2Total,
        p1Text: buildNarration(fighter1.name, r1, 'la Réplica', null),
        p2Text: buildNarration(p2.name, r2, 'la Réplica', null),
        isReplica: true
      });
    }

    return {
      competitionLabel,
      p2CrewName,
      p1,
      p2,
      p1Total,
      p2Total,
      won,
      hadReplica,
      steps
    };
  };

  // --- Simulación de un partido IA vs IA ---
  const simulateAIMatchScore = (teamA, teamB) => {
    const scoreSide = (ovr) => {
      const r1 = ovr + (Math.random() * 12 - 5.5);
      const r2 = ovr + (Math.random() * 12 - 5.5);
      const r3 = ovr + (Math.random() * 12 - 5.5);
      return Number((r1 + r2 + r3).toFixed(1));
    };

    let sA = scoreSide(teamA.ovr);
    let sB = scoreSide(teamB.ovr);
    let replica = false;
    let aWon = sA >= sB;

    if (Math.abs(sA - sB) <= 3.5) {
      replica = true;
      let repA = teamA.ovr + (Math.random() * 12 - 5.5);
      let repB = teamB.ovr + (Math.random() * 12 - 5.5);
      if (Math.abs(repA - repB) < 0.3) repA += 0.9;
      sA = Number((sA + repA).toFixed(1));
      sB = Number((sB + repB).toFixed(1));
      aWon = repA > repB;
    }

    return { sA, sB, replica, aWon };
  };

  // --- Actualización dinámica de mercado (Comunio) ---
  const updateDynamicMarketValues = (competitorId, won, isMvp) => {
    state.marketDeltas = {};

    state.roster.forEach((mc) => {
      let pct = 0;
      if (mc.id === competitorId) {
        pct = won ? (isMvp ? 0.09 : 0.05) : -0.03;
      } else {
        pct = (Math.random() * 0.04) - 0.015;
      }
      const oldVal = mc.marketValue;
      const newVal = Math.max(450, Math.round((oldVal * (1 + pct)) / 10) * 10);
      mc.marketValue = newVal;
      state.marketDeltas[mc.id] = newVal - oldVal;
    });

    state.market.forEach((mc) => {
      const pct = (Math.random() * 0.08) - 0.035;
      const oldVal = mc.marketValue;
      const newVal = Math.max(450, Math.round((oldVal * (1 + pct)) / 10) * 10);
      mc.marketValue = newVal;
      state.marketDeltas[mc.id] = newVal - oldVal;
    });
  };

  // --- Liquidación de Jornada de Liga ---
  const settleLeagueRound = (competitorId, battleResult, opponentCrewId) => {
    const div = getCurrentDivision();
    const roundIdx = state.league.roundIndex;
    const roundMatches = state.league.schedule[roundIdx] || [];
    const byId = new Map(state.league.standings.map((t) => [t.id, t]));

    const playerTeam = byId.get('player');
    const oppTeam = byId.get(opponentCrewId);

    // 1. Puntos FMS partido del jugador
    const applyMatchToTeam = (team, won, replica, ptb) => {
      team.pj += 1;
      team.ptb = Number((team.ptb + ptb).toFixed(1));
      if (won && !replica) {
        team.v += 1;
        team.pts += 3;
      } else if (won && replica) {
        team.vr += 1;
        team.pts += 2;
      } else if (!won && replica) {
        team.dr += 1;
        team.pts += 1;
      } else {
        team.d += 1;
      }
    };

    applyMatchToTeam(playerTeam, battleResult.won, battleResult.hadReplica, battleResult.p1Total);
    applyMatchToTeam(oppTeam, !battleResult.won, battleResult.hadReplica, battleResult.p2Total);

    const roundResults = [
      {
        home: playerTeam.name,
        away: oppTeam.name,
        sA: battleResult.p1Total,
        sB: battleResult.p2Total,
        replica: battleResult.hadReplica,
        involvesPlayer: true
      }
    ];

    const performances = [
      { mcName: battleResult.p1.name, crewName: playerTeam.name, ptb: battleResult.p1Total, isPlayer: true },
      { mcName: battleResult.p2.name, crewName: oppTeam.name, ptb: battleResult.p2Total, isPlayer: false }
    ];

    // 2. Simular los otros 4 cruces de la jornada
    roundMatches.forEach(([idA, idB]) => {
      if (idA === 'player' || idB === 'player') return;
      const tA = byId.get(idA);
      const tB = byId.get(idB);
      if (!tA || !tB) return;

      const sim = simulateAIMatchScore(tA, tB);
      applyMatchToTeam(tA, sim.aWon, sim.replica, sim.sA);
      applyMatchToTeam(tB, !sim.aWon, sim.replica, sim.sB);

      roundResults.push({
        home: tA.name,
        away: tB.name,
        sA: sim.sA,
        sB: sim.sB,
        replica: sim.replica,
        involvesPlayer: false
      });

      performances.push(
        { mcName: tA.aceName, crewName: tA.name, ptb: sim.sA, isPlayer: false },
        { mcName: tB.aceName, crewName: tB.name, ptb: sim.sB, isPlayer: false }
      );
    });

    // 3. MVP Comunio de la Jornada
    performances.sort((a, b) => b.ptb - a.ptb);
    const mvp = performances[0];
    const playerIsMvp = mvp && mvp.isPlayer;

    state.league.lastRoundResults = roundResults;
    state.league.lastMvp = mvp;

    // 4. Economía Comunio + Salarios
    const totalWages = state.roster.reduce((sum, mc) => sum + mc.weeklySalary, 0);
    state.budget -= totalWages;

    let basePrize = div.prizeLoss;
    if (battleResult.won && !battleResult.hadReplica) basePrize = div.prizeWin;
    else if (battleResult.won && battleResult.hadReplica) basePrize = div.prizeReplicaWin;
    else if (!battleResult.won && battleResult.hadReplica) basePrize = div.prizeReplicaLoss;

    const ptbBonus = Math.round(battleResult.p1Total * div.ptbCashMultiplier);
    const mvpCash = playerIsMvp ? div.mvpBonusCash : 0;

    // Liquidar apuesta de sponsor semanal si el mánager aceptó el reto
    let sponsorCash = 0;
    if (state.weeklyEvent && state.weeklyEvent.sponsorBet) {
      sponsorCash = battleResult.won ? state.weeklyEvent.sponsorBet.win : state.weeklyEvent.sponsorBet.loss;
      addNews(
        sponsorCash >= 0
          ? `SPONSOR: Prima de +${formatMoney(sponsorCash)} cobrada por victoria.`
          : `SPONSOR: Penalización de ${formatMoney(sponsorCash)} por derrota.`
      );
    }

    const totalPrize = basePrize + ptbBonus + mvpCash + sponsorCash;

    const prestigeGain = (battleResult.won ? div.prestigeWin : div.prestigeLoss) + (playerIsMvp ? div.mvpBonusPrestige : 0);

    state.budget += totalPrize;
    state.prestige = clamp(state.prestige + prestigeGain, 0, 100);

    if (battleResult.won) state.wins += 1;
    else state.losses += 1;

    // 5. Entrenos y desgaste (+ modificador de energía de la táctica elegida)
    const tactic = getSelectedTactic();
    state.roster.forEach((mc) => {
      if (mc.id === competitorId) {
        const battleFatigue = -22 + (tactic ? tactic.energyDelta : 0);
        mc.stats.energia = clamp(mc.stats.energia + battleFatigue, 5, 100);
        mc.stats.moral = clamp(mc.stats.moral + (battleResult.won ? 7 : -5), 10, 100);
      }

      const planId = state.weeklyPlans[mc.id] || 'descanso';
      const plan = TRAINING_OPTIONS.find((o) => o.id === planId) || TRAINING_OPTIONS[TRAINING_OPTIONS.length - 1];

      if (plan.stat) {
        const gain = mc.stats.energia < 20 ? 1 : plan.statDelta;
        mc.stats[plan.stat] = clamp(mc.stats[plan.stat] + gain, 1, 99);
      }

      mc.stats.energia = clamp(mc.stats.energia + plan.energyDelta, 5, 100);
      mc.stats.moral = clamp(mc.stats.moral + plan.moralDelta, 10, 100);

      if (state.budget < 0) {
        mc.stats.moral = clamp(mc.stats.moral - 8, 10, 100);
      }
    });

    updateDynamicMarketValues(competitorId, battleResult.won, playerIsMvp);

    // 6. Historial y feed
    const fmsPts = battleResult.won ? (battleResult.hadReplica ? 2 : 3) : (battleResult.hadReplica ? 1 : 0);
    state.history.unshift({
      week: state.week,
      season: state.season,
      round: roundIdx + 1,
      tournamentName: `${div.shortName} · J${String(roundIdx + 1).padStart(2, '0')}`,
      tier: div.tier,
      mcName: battleResult.p1.name,
      opponentName: `${battleResult.p2.name} (${oppTeam.name})`,
      p1Total: battleResult.p1Total,
      p2Total: battleResult.p2Total,
      won: battleResult.won,
      hadReplica: battleResult.hadReplica,
      fmsPts,
      prize: totalPrize,
      prestigeGain,
      isMvp: playerIsMvp
    });

    addNews(
      `${battleResult.won ? 'WIN' : 'LOSS'} (+${fmsPts} pts FMS): ${battleResult.p1.name} vs ${oppTeam.name} | +${formatMoney(totalPrize)} (incl. prima PTB${playerIsMvp ? ' + MVP' : ''})`
    );

    if (!playerIsMvp && mvp) {
      addNews(`MVP J${roundIdx + 1}: ${mvp.mcName} (${mvp.crewName}) con ${mvp.ptb} PTB.`);
    }

    state.league.roundIndex += 1;
    state.week += 1;
    state.weeklyEvent = pickWeeklyEvent(state.weeklyEvent?.eventId);

    // 7. Comprobar cierre de temporada (tras Jornada 9)
    if (state.league.roundIndex >= 9) {
      const rank = getPlayerRank();
      const needsPlayoff = rank === div.promotePlayoffRank || rank === div.relegatePlayoffRank;
      state.league.seasonPhase = needsPlayoff ? 'playoff_pending' : 'season_over';
    }

    saveState();
    return { totalPrize, prestigeGain, fmsPts, ptbBonus, basePrize, playerIsMvp, mvp };
  };

  // --- Modal de Batalla (Liga o Playoff) ---
  const openBattleModal = (battleResult, competitorId, options = {}) => {
    const modal = document.getElementById('modal-battle');
    const logEl = document.getElementById('battle-log');
    const p1ScoreEl = document.getElementById('battle-p1-score');
    const p2ScoreEl = document.getElementById('battle-p2-score');
    const roundIndEl = document.getElementById('battle-round-indicator');
    const statusPill = document.getElementById('battle-status-pill');
    const summaryEl = document.getElementById('battle-result-summary');
    const btnNext = document.getElementById('btn-battle-next');
    const btnSkip = document.getElementById('btn-battle-skip');
    const btnClose = document.getElementById('btn-battle-close');

    document.getElementById('battle-tournament-name').textContent = battleResult.competitionLabel;
    document.getElementById('battle-p1-crew').textContent = state.crewName || 'TU CREW';
    document.getElementById('battle-p2-crew').textContent = battleResult.p2CrewName || 'RIVAL';
    document.getElementById('battle-p1-name').textContent = battleResult.p1.name;
    document.getElementById('battle-p2-name').textContent = battleResult.p2.name;
    document.getElementById('battle-p1-avatar').innerHTML = renderPortraitImg(battleResult.p1);
    document.getElementById('battle-p2-avatar').innerHTML = renderPortraitImg(battleResult.p2);

    p1ScoreEl.textContent = '0.0';
    p2ScoreEl.textContent = '0.0';
    logEl.innerHTML = '';
    roundIndEl.textContent = 'READY';
    statusPill.textContent = '● EN DIRECTO';
    statusPill.className = 'border border-red-500/50 bg-red-500/20 px-2.5 py-0.5 font-mono-hud text-[10px] font-bold uppercase text-red-300';
    summaryEl.textContent = 'SIMULANDO TARIMA...';

    btnNext.classList.remove('hidden');
    btnSkip.classList.remove('hidden');
    btnClose.classList.add('hidden');

    modal.classList.remove('hidden');
    modal.classList.add('flex');

    battlePlayback = {
      result: battleResult,
      competitorId,
      options,
      stepIndex: 0,
      settled: false,
      timer: null
    };

    const renderNextStep = () => {
      if (!battlePlayback) return;
      const { result, stepIndex } = battlePlayback;

      if (stepIndex >= result.steps.length) {
        finishBattleModal();
        return;
      }

      const step = result.steps[stepIndex];
      roundIndEl.textContent = step.isReplica ? 'RÉPLICA' : `R0${stepIndex + 1}/03`;
      p1ScoreEl.textContent = step.p1Total.toFixed(1);
      p2ScoreEl.textContent = step.p2Total.toFixed(1);

      const card = document.createElement('div');
      card.className = `battle-log-entry border-l-4 p-3.5 ${
        step.isReplica
          ? 'border-l-yellow-400 border border-yellow-400/40 bg-yellow-400/10'
          : 'border-l-cyan-400 border border-zinc-800 bg-[#111219]'
      }`;

      card.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2">
          <div>
            <p class="font-display text-lg font-black uppercase italic leading-none ${step.isReplica ? 'text-yellow-400' : 'text-white'}">${escapeHTML(step.title)}</p>
            <p class="mt-0.5 font-mono-hud text-[10px] text-zinc-400">${escapeHTML(step.subtitle)}</p>
          </div>
          <div class="bg-black/70 px-2.5 py-1 font-mono-hud text-xs font-extrabold">
            <span class="text-yellow-400">${step.p1Round.toFixed(1)}</span>
            <span class="mx-1 text-zinc-500">//</span>
            <span class="text-[#ff6b4a]">${step.p2Round.toFixed(1)}</span>
          </div>
        </div>
        <div class="mt-2.5 space-y-1.5 font-mono-hud text-[11px] leading-relaxed">
          <p class="text-yellow-100">${escapeHTML(step.p1Text)}</p>
          <p class="text-orange-100">${escapeHTML(step.p2Text)}</p>
        </div>
      `;

      logEl.appendChild(card);
      logEl.scrollTop = logEl.scrollHeight;
      battlePlayback.stepIndex += 1;

      if (battlePlayback.stepIndex >= result.steps.length) {
        finishBattleModal();
      }
    };

    const finishBattleModal = () => {
      if (!battlePlayback || battlePlayback.settled) return;
      if (battlePlayback.timer) {
        clearInterval(battlePlayback.timer);
        battlePlayback.timer = null;
      }

      battlePlayback.settled = true;
      const res = battlePlayback.result;
      const opts = battlePlayback.options;

      let summaryHtml = '';
      let extraBoxHtml = '';

      if (opts.isPlayoff) {
        state.league.playoffResult = { won: res.won, type: opts.playoffType };
        state.league.seasonPhase = 'season_over';
        if (res.won) state.wins += 1;
        else state.losses += 1;
        state.prestige = clamp(state.prestige + (res.won ? 10 : 2), 0, 100);
        saveState();

        const outcomeText = opts.playoffType === 'promote'
          ? (res.won ? '¡ASCENSO CONSEGUIDO EN PLAYOFF!' : 'TE QUEDAS EN LA DIVISIÓN ACTUAL')
          : (res.won ? '¡PERMANENCIA SALVADA EN PLAYOFF!' : 'DESCIENDES DE CATEGORÍA');

        extraBoxHtml = `<p class="mt-2 font-mono-hud text-xs font-extrabold text-cyan-300">${outcomeText}</p>`;
        summaryHtml = `PLAYOFF FINALIZADO // ${outcomeText}`;
      } else {
        const settlement = settleLeagueRound(battlePlayback.competitorId, res, opts.opponentCrewId);
        extraBoxHtml = `
          <p class="mt-2 font-mono-hud text-xs font-extrabold text-cyan-300">
            +${settlement.fmsPts} PTS FMS // CAJA: +${formatMoney(settlement.totalPrize)} (Prima PTB +${formatMoney(settlement.ptbBonus)}${settlement.playerIsMvp ? ' + ★ MVP JORNADA' : ''})
          </p>
        `;
        summaryHtml = `JORNADA CERRADA // <span class="text-yellow-400">+${settlement.fmsPts} PTS FMS</span> · <span class="text-cyan-400">+${formatMoney(settlement.totalPrize)}</span>`;
      }

      roundIndEl.textContent = res.hadReplica ? 'RÉPLICA' : 'FINAL';
      statusPill.textContent = res.won ? '★ VICTORIA CREW' : '✖ DERROTA';
      statusPill.className = res.won
        ? 'bg-yellow-400 px-2.5 py-0.5 font-mono-hud text-[10px] font-extrabold uppercase text-black'
        : 'bg-[#ff3b1f] px-2.5 py-0.5 font-mono-hud text-[10px] font-extrabold uppercase text-white';

      const verdictBox = document.createElement('div');
      verdictBox.className = `battle-log-entry clip-bevel-sm border-2 p-4 text-center ${
        res.won ? 'border-yellow-400 bg-yellow-400/10' : 'border-[#ff3b1f] bg-[#ff3b1f]/10'
      }`;
      verdictBox.innerHTML = `
        <p class="font-display text-2xl font-black uppercase italic tracking-wide ${res.won ? 'text-yellow-400' : 'text-[#ff6b4a]'}">
          ${res.won ? `🏆 ¡${escapeHTML(res.p1.name)} SE LLEVA LA TARIMA!` : `✖️ ${escapeHTML(res.p2.name)} GANA EL VEREDICTO`}
        </p>
        <p class="mt-1 font-mono-hud text-xs text-zinc-200">
          MARCADOR: <strong>${res.p1Total.toFixed(1)}</strong> VS <strong>${res.p2Total.toFixed(1)}</strong>
          ${res.hadReplica ? ' // DECIDIDO EN RÉPLICA' : ''}
        </p>
        ${extraBoxHtml}
      `;

      logEl.appendChild(verdictBox);
      logEl.scrollTop = logEl.scrollHeight;

      summaryEl.innerHTML = summaryHtml;
      btnNext.classList.add('hidden');
      btnSkip.classList.add('hidden');
      btnClose.classList.remove('hidden');

      renderAll();
    };

    battlePlayback.renderNextStep = renderNextStep;
    battlePlayback.skipAll = () => {
      if (!battlePlayback) return;
      if (battlePlayback.timer) {
        clearInterval(battlePlayback.timer);
        battlePlayback.timer = null;
      }
      while (battlePlayback.stepIndex < battlePlayback.result.steps.length) {
        renderNextStep();
      }
      finishBattleModal();
    };

    renderNextStep();
    battlePlayback.timer = setInterval(renderNextStep, 1150);
  };

  // --- Modal Fin de Temporada & Playoff ---
  const computeSeasonOutcome = () => {
    const div = getCurrentDivision();
    const rank = getPlayerRank();
    const playoff = state.league.playoffResult;
    let nextDivIdx = div.index;
    let outcomeType = 'stay';
    let headline = `PERMANECES EN ${div.shortName}`;

    if (div.promoteDirectCount && rank <= div.promoteDirectCount) {
      nextDivIdx = Math.min(DIVISIONS.length - 1, div.index + 1);
      outcomeType = 'promote';
      headline = rank === 1 ? `🏆 ¡CAMPEÓN DE ${div.shortName}! ASCIENDES` : `🚀 ¡ASCENSO DIRECTO A ${DIVISIONS[nextDivIdx].shortName}!`;
    } else if (rank === div.promotePlayoffRank) {
      if (playoff) {
        if (playoff.won) {
          nextDivIdx = Math.min(DIVISIONS.length - 1, div.index + 1);
          outcomeType = 'promote';
          headline = `🔥 ¡ASCENSO EN PLAYOFF A ${DIVISIONS[nextDivIdx].shortName}!`;
        } else {
          outcomeType = 'stay';
          headline = `CAÍSTE EN EL PLAYOFF · SIGUES EN ${div.shortName}`;
        }
      } else {
        outcomeType = 'playoff_promote';
        headline = `⚡ ¡CLASIFICADO AL PLAYOFF DE ASCENSO (3º)!`;
      }
    } else if (div.relegateDirectStart && rank >= div.relegateDirectStart) {
      nextDivIdx = Math.max(0, div.index - 1);
      outcomeType = 'relegate';
      headline = `⬇️ DESCENSO A ${DIVISIONS[nextDivIdx].shortName}`;
    } else if (rank === div.relegatePlayoffRank) {
      if (playoff) {
        if (playoff.won) {
          outcomeType = 'stay';
          headline = `🛡️ ¡PERMANENCIA SALVADA EN PLAYOFF!`;
        } else {
          nextDivIdx = Math.max(0, div.index - 1);
          outcomeType = 'relegate';
          headline = `⬇️ DESCENSO EN PLAYOFF A ${DIVISIONS[nextDivIdx].shortName}`;
        }
      } else {
        outcomeType = 'playoff_relegate';
        headline = `⚠️ PLAYOFF DE PERMANENCIA (8º PUESTO)`;
      }
    } else if (div.index === DIVISIONS.length - 1 && rank === 1) {
      outcomeType = 'champion';
      headline = `👑 ¡CAMPEÓN NACIONAL FMS DE LA TEMPORADA ${state.season}!`;
    }

    const seasonPrize = div.seasonPrizes[rank - 1] || 100;
    return { div, rank, nextDivIdx, outcomeType, headline, seasonPrize };
  };

  const openSeasonEndModal = () => {
    const modal = document.getElementById('modal-season-end');
    const info = computeSeasonOutcome();
    const sorted = sortStandings(state.league.standings);
    const champion = sorted[0];

    document.getElementById('season-end-badge').textContent = `FIN TEMPORADA ${String(state.season).padStart(2, '0')} // ${info.div.shortName}`;
    document.getElementById('season-end-title').textContent = info.headline;
    document.getElementById('season-end-rank').innerHTML = `
      <span class="block font-mono-hud text-[9px] text-zinc-400">POSICIÓN</span>
      <span class="font-display text-3xl font-black italic text-yellow-400">${info.rank}º</span>
    `;

    const playerRow = sorted.find((t) => t.isPlayer);
    document.getElementById('season-end-body').innerHTML = `
      <div class="grid grid-cols-3 gap-2 border border-zinc-800 bg-[#0b0c11] p-3 text-center">
        <div><span class="block text-[10px] text-zinc-400">PUNTOS FMS</span><strong class="text-lg text-yellow-400">${playerRow.pts}</strong></div>
        <div><span class="block text-[10px] text-zinc-400">PTB TOTAL</span><strong class="text-lg text-cyan-400">${playerRow.ptb.toFixed(1)}</strong></div>
        <div><span class="block text-[10px] text-zinc-400">PREMIO LIGA</span><strong class="text-lg text-lime-400">+${formatMoney(info.seasonPrize)}</strong></div>
      </div>
      <p class="text-zinc-300">
        Campeón de la división: <strong class="text-yellow-400">${escapeHTML(champion.name)}</strong> (${champion.pts} pts · ${champion.ptb.toFixed(1)} PTB).
      </p>
      ${
        state.league.seasonPhase === 'playoff_pending'
          ? `<p class="border-l-4 border-l-[#ff3b1f] bg-[#ff3b1f]/10 p-3 text-[#ff8b73]">
              ${info.outcomeType === 'playoff_promote'
                ? 'Tu Crew terminó 3ª. Juega la batalla única de Playoff contra el 8º de la división superior para ascender.'
                : 'Tu Crew terminó 8ª. Juega la batalla de Playoff contra el 3º de la división inferior para evitar el descenso.'}
            </p>`
          : `<p class="border-l-4 border-l-yellow-400 bg-yellow-400/10 p-3 text-yellow-200">
              Al arrancar la Temporada ${state.season + 1} cobrarás el premio final de ${formatMoney(info.seasonPrize)} y jugarás en <strong>${DIVISIONS[info.nextDivIdx].name}</strong>.
            </p>`
      }
    `;

    const btnPlayoff = document.getElementById('btn-season-playoff');
    const btnNext = document.getElementById('btn-season-next');
    const isPendingPlayoff = state.league.seasonPhase === 'playoff_pending';

    btnPlayoff.classList.toggle('hidden', !isPendingPlayoff);
    btnNext.classList.toggle('hidden', isPendingPlayoff);

    modal.classList.remove('hidden');
    modal.classList.add('flex');
  };

  const closeSeasonEndModal = () => {
    const modal = document.getElementById('modal-season-end');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  };

  const startPlayoffBattle = () => {
    const info = computeSeasonOutcome();
    const isPromote = info.outcomeType === 'playoff_promote';
    const targetDiv = DIVISIONS[isPromote ? info.div.index + 1 : info.div.index - 1];
    const rivalPool = targetDiv.rivalCrews;
    const rivalCrew = rivalPool[Math.floor(Math.random() * rivalPool.length)];
    const competitor = state.roster.find((m) => m.id === state.selectedCompetitorId) || state.roster[0];
    const opponentMC = buildOpponentMCFromCrew(rivalCrew, targetDiv.tier);

    closeSeasonEndModal();
    const battleResult = simulateBattle(
      deepClone(competitor),
      opponentMC,
      `PLAYOFF ${isPromote ? 'ASCENSO' : 'PERMANENCIA'} // VS ${targetDiv.shortName}`,
      rivalCrew.name
    );
    openBattleModal(battleResult, competitor.id, {
      isPlayoff: true,
      playoffType: isPromote ? 'promote' : 'relegate'
    });
  };

  const startNextSeason = () => {
    const info = computeSeasonOutcome();
    state.budget += info.seasonPrize;

    if (info.outcomeType === 'promote' || info.outcomeType === 'champion') {
      state.prestige = clamp(state.prestige + 15, 0, 100);
    }

    state.season += 1;
    state.divisionIndex = info.nextDivIdx;
    state.league = buildLeagueSeason(state.divisionIndex, state.crewName);

    const newDiv = getCurrentDivision();
    addNews(`TEMPORADA ${state.season}: Premio T${state.season - 1} +${formatMoney(info.seasonPrize)}. Destino: ${newDiv.name}.`);
    saveState();
    closeSeasonEndModal();
    renderAll();
    showToast(`¡TEMPORADA ${state.season} EN ${newDiv.shortName}!`, 'success');
  };

  // --- Acción Principal: Avanzar Jornada ---
  const advanceWeek = () => {
    if (state.league.seasonPhase === 'season_over' || state.league.seasonPhase === 'playoff_pending') {
      openSeasonEndModal();
      return;
    }

    const div = getCurrentDivision();
    const competitor = state.roster.find((m) => m.id === state.selectedCompetitorId) || state.roster[0];
    if (!competitor) {
      showToast('NO TIENES MCS EN PLANTILLA.', 'error');
      return;
    }

    const roundIdx = state.league.roundIndex;
    const matches = state.league.schedule[roundIdx] || [];
    const playerMatch = matches.find(([a, b]) => a === 'player' || b === 'player');
    if (!playerMatch) {
      openSeasonEndModal();
      return;
    }

    const opponentCrewId = playerMatch[0] === 'player' ? playerMatch[1] : playerMatch[0];
    const opponentCrew = state.league.standings.find((t) => t.id === opponentCrewId);
    const opponentMC = buildOpponentMCFromCrew(opponentCrew, div.tier);
    const tactic = getSelectedTactic();
    const scouting = getCrewScouting(opponentCrew);

    // En liga oficial siempre compites; si hay entryFee se descuenta (puede bajar caja si vas justo)
    state.budget -= div.entryFee;

    const battleResult = simulateBattle(
      deepClone(competitor),
      opponentMC,
      `${div.shortName} · JORNADA ${String(roundIdx + 1).padStart(2, '0')}/09`,
      opponentCrew.name,
      tactic,
      scouting.topKey
    );

    openBattleModal(battleResult, competitor.id, {
      isPlayoff: false,
      opponentCrewId
    });
  };

  const resolveWeeklyEventChoice = (choiceIndex) => {
    if (!state.weeklyEvent || state.weeklyEvent.resolvedChoiceIndex !== null) return;
    const evDef = WEEKLY_EVENTS.find((e) => e.id === state.weeklyEvent.eventId);
    if (!evDef || !evDef.choices[choiceIndex]) return;

    const choice = evDef.choices[choiceIndex];
    const eff = choice.effect || {};
    const comp = state.roster.find((m) => m.id === state.selectedCompetitorId) || state.roster[0];

    if (typeof eff.budget === 'number') state.budget += eff.budget;
    if (typeof eff.prestige === 'number') state.prestige = clamp(state.prestige + eff.prestige, 0, 100);
    if (comp) {
      if (typeof eff.moral === 'number') comp.stats.moral = clamp(comp.stats.moral + eff.moral, 10, 100);
      if (typeof eff.energia === 'number') comp.stats.energia = clamp(comp.stats.energia + eff.energia, 5, 100);
      if (eff.stat && eff.stat.key) {
        comp.stats[eff.stat.key] = clamp((comp.stats[eff.stat.key] || 60) + eff.stat.delta, 1, 99);
      }
    }
    if (eff.sponsorBet) {
      state.weeklyEvent.sponsorBet = eff.sponsorBet;
    }

    state.weeklyEvent.resolvedChoiceIndex = choiceIndex;
    state.weeklyEvent.resultText = choice.resultText;
    addNews(`EVENTO (${evDef.tag}): ${choice.resultText}`);
    saveState();
    renderAll();
    showToast(choice.resultText, 'info');
  };

  // --- Renderizado UI ---
  const renderHeader = () => {
    const div = getCurrentDivision();
    const roundDisplay = Math.min(9, state.league.roundIndex + 1);

    document.getElementById('header-crew-name').textContent = state.crewName || 'SIN TAG';
    document.getElementById('header-division-sub').textContent = `TEMPORADA ${String(state.season).padStart(2, '0')} // ${div.shortName}`;
    document.getElementById('header-week').textContent = `T${state.season} · J${String(roundDisplay).padStart(2, '0')}/09`;

    const budgetEl = document.getElementById('header-budget');
    budgetEl.textContent = formatMoney(state.budget);
    budgetEl.className = `font-mono-hud text-sm font-extrabold ${state.budget >= 0 ? 'text-yellow-400' : 'text-[#ff3b1f]'}`;

    document.getElementById('header-prestige').textContent = `${state.prestige} PTS`;

    const tierBadge = document.getElementById('header-tier-badge');
    tierBadge.textContent = div.tier.toUpperCase();
    tierBadge.className = `px-2 py-0.5 font-display text-xs font-black uppercase italic tracking-wider ${getTierBadgeClass(div.tier)}`;

    const btnLabel = document.getElementById('btn-advance-label');
    if (state.league.seasonPhase === 'playoff_pending') btnLabel.textContent = 'Jugar Playoff';
    else if (state.league.seasonPhase === 'season_over') btnLabel.textContent = 'Cerrar Temporada';
    else btnLabel.textContent = 'Avanzar Jornada';
  };

  const renderTabsNav = () => {
    const tabLabels = {
      dashboard: 'CENTRAL',
      squad: 'PLANTILLA',
      market: 'MERCADO',
      tournaments: 'LIGA & ACTAS'
    };

    document.querySelectorAll('.nav-tab').forEach((btn) => {
      const isActive = btn.dataset.tab === activeTab;
      btn.textContent = tabLabels[btn.dataset.tab] || btn.dataset.tab;
      btn.className = isActive
        ? 'nav-tab clip-slant-r bg-yellow-400 px-4 py-1.5 font-display text-base font-black uppercase italic tracking-wider text-black transition'
        : 'nav-tab px-3.5 py-1.5 font-display text-base font-bold uppercase italic tracking-wider text-zinc-400 hover:bg-zinc-800/80 hover:text-white transition';
    });

    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('hidden', panel.id !== `tab-${activeTab}`);
    });
  };

  const renderDashboard = () => {
    const div = getCurrentDivision();
    const sorted = sortStandings(state.league.standings);
    const rank = sorted.findIndex((t) => t.isPlayer) + 1;
    const playerRow = sorted[rank - 1];

    const totalWages = state.roster.reduce((sum, mc) => sum + mc.weeklySalary, 0);
    const avgOvr = state.roster.length
      ? Math.round(state.roster.reduce((sum, mc) => sum + calculateOVR(mc), 0) / state.roster.length)
      : 0;

    document.getElementById('dash-league-pos').textContent = `${rank}º / 10`;
    document.getElementById('dash-league-pts').textContent = `${playerRow.pts} PTS FMS · ${playerRow.ptb.toFixed(1)} PTB`;
    document.getElementById('dash-wages').textContent = `${formatMoney(totalWages)}/SEM`;
    document.getElementById('dash-roster-count').textContent = `${state.roster.length} / ${GAME_CONFIG.MAX_ROSTER_SIZE} MCS · ${avgOvr} OVR`;

    const totalBattles = state.wins + state.losses;
    const winrate = totalBattles > 0 ? Math.round((state.wins / totalBattles) * 100) : 0;
    document.getElementById('dash-record').textContent = `${state.wins}V - ${state.losses}D`;
    document.getElementById('dash-winrate').textContent = `WINRATE: ${winrate}%`;

    const nextGoalEl = document.getElementById('dash-next-tier');
    const prestigeBar = document.getElementById('dash-prestige-bar');
    const progressPct = clamp((state.league.roundIndex / 9) * 100, 8, 100);
    nextGoalEl.textContent = div.index < 2 ? `TOP 2 ASCENSO (${state.league.roundIndex}/9)` : `CAMPEÓN FMS (${state.league.roundIndex}/9)`;
    prestigeBar.style.width = `${progressPct}%`;

    document.getElementById('dash-division-pill').textContent = div.shortName;
    const roundIdx = state.league.roundIndex;
    document.getElementById('dash-round-label').textContent =
      roundIdx < 9 ? `JORNADA ${String(roundIdx + 1).padStart(2, '0')} DE 09` : 'TEMPORADA COMPLETADA';

    // Próximo Rival Oficial + Scouting
    const matchupEl = document.getElementById('dash-matchup-card');
    let currentScouting = null;
    if (roundIdx < 9) {
      const matches = state.league.schedule[roundIdx] || [];
      const pair = matches.find(([a, b]) => a === 'player' || b === 'player');
      const oppId = pair ? (pair[0] === 'player' ? pair[1] : pair[0]) : null;
      const opp = state.league.standings.find((t) => t.id === oppId);
      const oppRank = sorted.findIndex((t) => t.id === oppId) + 1;
      currentScouting = getCrewScouting(opp);

      matchupEl.innerHTML = opp ? `
        <p class="font-display text-2xl font-black uppercase italic leading-none text-white">${escapeHTML(opp.name)}</p>
        <p class="mt-1 font-mono-hud text-[11px] text-zinc-400">${escapeHTML(opp.city)} · Posición actual: <strong class="text-yellow-400">${oppRank}º (${opp.pts} pts)</strong></p>
        <p class="mt-1 font-mono-hud text-[11px] text-cyan-400">MC Estrella rival: <strong>${escapeHTML(opp.aceName)}</strong> (~${opp.ovr} OVR)</p>
        <div class="mt-2 border border-cyan-400/30 bg-cyan-400/5 px-2.5 py-1.5 font-mono-hud text-[10px]">
          <span class="font-bold uppercase text-cyan-300">🔍 SCOUTING:</span>
          <span class="text-zinc-200">Fuerte en <strong class="text-yellow-400">${escapeHTML(currentScouting.topLabel)}</strong></span>
          ${currentScouting.counterName ? `<span class="text-zinc-400"> · Counter: <strong class="text-lime-400">${escapeHTML(currentScouting.counterName)}</strong></span>` : ''}
        </div>
      ` : '';
    } else {
      matchupEl.innerHTML = `<p class="font-display text-xl font-black uppercase italic text-yellow-400">Pulsa el botón para cerrar la temporada / jugar Playoff</p>`;
    }

    // Evento Semanal (FM Style)
    const eventEl = document.getElementById('dash-weekly-event');
    if (eventEl) {
      const evState = state.weeklyEvent;
      const evDef = evState ? WEEKLY_EVENTS.find((e) => e.id === evState.eventId) : null;
      if (roundIdx >= 9 || !evDef) {
        eventEl.classList.add('hidden');
      } else {
        eventEl.classList.remove('hidden');
        const isResolved = evState.resolvedChoiceIndex !== null;
        eventEl.innerHTML = `
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span class="bg-cyan-400 px-2 py-0.5 font-mono-hud text-[9px] font-extrabold uppercase text-black">${escapeHTML(evDef.tag)}</span>
                <span class="font-mono-hud text-[10px] uppercase tracking-widest text-zinc-400">DECISIÓN DE SEMANA · JORNADA ${String(roundIdx + 1).padStart(2, '0')}</span>
              </div>
              <h3 class="mt-1 font-display text-xl font-black uppercase italic leading-tight text-white">${escapeHTML(evDef.title)}</h3>
              <p class="mt-0.5 text-xs text-zinc-300">${escapeHTML(evDef.description)}</p>
            </div>
            <div class="flex flex-col gap-1.5 sm:items-end">
              ${isResolved
                ? `<div class="border border-lime-400/40 bg-lime-400/10 px-3 py-2 font-mono-hud text-[11px] font-bold text-lime-300">✔ ${escapeHTML(evState.resultText || 'Decisión tomada')}</div>`
                : evDef.choices.map((ch, idx) => `
                  <button data-event-choice="${idx}" class="btn-weekly-choice border border-zinc-700 bg-[#0b0c12] px-3 py-1.5 text-left font-mono-hud text-[11px] font-bold text-zinc-100 transition hover:border-yellow-400 hover:bg-yellow-400/10 hover:text-yellow-300">
                    ▶ ${escapeHTML(ch.label)}
                  </button>
                `).join('')
              }
            </div>
          </div>
        `;
      }
    }

    document.getElementById('selected-tournament-info').innerHTML = `
      ${escapeHTML(div.description)}<br/>
      <span class="font-mono-hud text-[11px] font-extrabold text-yellow-400">
        Inscripción: ${div.entryFee > 0 ? formatMoney(div.entryFee) : 'GRATIS'} · Victoria: ${formatMoney(div.prizeWin)} + prima PTB
      </span>
    `;

    // Selector de MC titular
    const selComp = document.getElementById('select-competitor');
    if (!state.roster.some((m) => m.id === state.selectedCompetitorId) && state.roster.length > 0) {
      state.selectedCompetitorId = state.roster[0].id;
    }
    selComp.innerHTML = state.roster.map((mc) => {
      const ovr = calculateOVR(mc);
      return `<option value="${mc.id}" ${state.selectedCompetitorId === mc.id ? 'selected' : ''}>
        ${mc.name.toUpperCase()} // ${ovr} OVR · ENE ${mc.stats.energia}% · MOR ${mc.stats.moral}%
      </option>`;
    }).join('');

    const comp = state.roster.find((m) => m.id === state.selectedCompetitorId) || state.roster[0];
    const previewEl = document.getElementById('selected-competitor-preview');
    if (comp) {
      const flag = COUNTRY_META[comp.country]?.flag || '🎤';
      const tiredWarn = comp.stats.energia < 35
        ? '<p class="mt-1.5 font-mono-hud text-[10px] font-bold text-[#ff6b4a]">⚠️ FATIGA ALTA: PENALIZACIÓN EN TARIMA</p>'
        : '';
      previewEl.innerHTML = `
        <div class="flex items-center gap-3">
          <div class="h-14 w-14 shrink-0 overflow-hidden border border-yellow-400/50 bg-zinc-900">
            ${renderPortraitImg(comp)}
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-2">
              <span class="truncate font-display text-lg font-black uppercase italic text-white">${flag} ${escapeHTML(comp.name)}</span>
              <span class="px-1.5 py-0.5 font-display text-[11px] font-black uppercase italic ${getTierBadgeClass(comp.tier)}">${comp.tier}</span>
            </div>
            <p class="truncate font-mono-hud text-[10px] text-zinc-400">${escapeHTML(comp.specialty)}</p>
            <div class="mt-1.5 grid grid-cols-3 gap-1 font-mono-hud text-[10px] text-zinc-300">
              <span>ING <strong class="text-white">${comp.stats.ingenio}</strong></span>
              <span>FLW <strong class="text-white">${comp.stats.flow}</strong></span>
              <span>MET <strong class="text-white">${comp.stats.metricas}</strong></span>
              <span>DT <strong class="text-white">${comp.stats.dobleTempo}</strong></span>
              <span>ESC <strong class="text-white">${comp.stats.puestaEnEscena}</strong></span>
              <span>ENE <strong class="${comp.stats.energia < 35 ? 'text-[#ff3b1f]' : 'text-lime-400'}">${comp.stats.energia}%</strong></span>
            </div>
          </div>
        </div>
        ${tiredWarn}
      `;
    }

    // Selector de Estrategia de Batalla
    const selTactic = document.getElementById('select-tactic');
    const tacticPreview = document.getElementById('tactic-preview');
    if (selTactic && tacticPreview) {
      const activeTactic = getSelectedTactic();
      selTactic.innerHTML = BATTLE_TACTICS.map((t) => {
        const isCounter = currentScouting && t.counters === currentScouting.topKey;
        return `<option value="${t.id}" ${activeTactic.id === t.id ? 'selected' : ''}>
          ${t.name.toUpperCase()}${isCounter ? ' ★ COUNTER' : ''} — ${t.short}
        </option>`;
      }).join('');

      const isCounter = currentScouting && activeTactic.counters === currentScouting.topKey;
      tacticPreview.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-bold text-white">${escapeHTML(activeTactic.name)}</span>
          ${isCounter
            ? '<span class="bg-lime-400/20 border border-lime-400/50 px-1.5 py-0.5 text-[10px] font-bold text-lime-300">★ COUNTER TÁCTICO (+3.3 PTB aprox.)</span>'
            : `<span class="text-[10px] text-zinc-400">${escapeHTML(activeTactic.counterLabel)}</span>`
          }
        </div>
        <p class="mt-1 text-[10px] leading-snug text-zinc-400">${escapeHTML(activeTactic.description)}</p>
      `;
    }

    const feedEl = document.getElementById('dash-news-feed');
    feedEl.innerHTML = state.news
      .map((item) => `<li class="border-l-2 border-zinc-700 bg-[#0b0c11] px-3 py-2 leading-relaxed">${escapeHTML(item)}</li>`)
      .join('');
  };

  const renderStatRow = (label, value, customColor = null) => `
    <div>
      <div class="mb-1 flex items-center justify-between font-mono-hud text-[10px]">
        <span class="font-bold uppercase tracking-wider text-zinc-400">${label}</span>
        <span class="font-extrabold text-white">${value}</span>
      </div>
      <div class="seg-track w-full">
        <div class="seg-fill ${customColor || getStatBarColor(value)}" style="width: ${clamp(value, 0, 100)}%"></div>
      </div>
    </div>
  `;

  const renderMarketDeltaBadge = (mcId) => {
    const delta = state.marketDeltas?.[mcId] || 0;
    if (!delta) return '';
    return delta > 0
      ? `<span class="ml-1.5 text-lime-400">▲ +${formatMoney(delta)}</span>`
      : `<span class="ml-1.5 text-[#ff6b4a]">▼ ${formatMoney(delta)}</span>`;
  };

  const renderSquad = () => {
    const totalWages = state.roster.reduce((sum, mc) => sum + mc.weeklySalary, 0);
    document.getElementById('squad-total-wages').textContent = formatMoney(totalWages);

    const grid = document.getElementById('squad-grid');
    grid.innerHTML = state.roster.map((mc) => {
      const ovr = calculateOVR(mc);
      const flag = COUNTRY_META[mc.country]?.flag || '🎤';
      const currentPlan = state.weeklyPlans[mc.id] || 'descanso';
      const planObj = TRAINING_OPTIONS.find((p) => p.id === currentPlan);

      return `
        <article class="${getCromoClass(mc.tier)} clip-bevel p-4 sm:p-5">
          <div class="flex gap-4 border-b border-zinc-800 pb-4">
            <div class="portrait-scanlines clip-cromo-photo relative h-28 w-24 shrink-0 overflow-hidden border border-zinc-700 bg-zinc-950">
              ${renderPortraitImg(mc)}
              <span class="absolute left-0 top-0 px-1.5 py-0.5 font-display text-xs font-black uppercase italic leading-none ${getTierBadgeClass(mc.tier)}">
                ${mc.tier}
              </span>
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <h3 class="truncate font-display text-3xl font-black uppercase italic leading-none text-white">
                    ${flag} ${escapeHTML(mc.name)}
                  </h3>
                  <p class="mt-1 font-mono-hud text-[11px] text-zinc-400">${escapeHTML(mc.city)} · ${mc.age} AÑOS</p>
                  <p class="mt-0.5 font-mono-hud text-[11px] font-bold text-yellow-400">${escapeHTML(mc.specialty)}</p>
                </div>

                <div class="clip-bevel-sm flex flex-col items-center justify-center border border-zinc-700 bg-black/80 px-3 py-1.5">
                  <span class="font-display text-3xl font-black italic leading-none text-yellow-400">${ovr}</span>
                  <span class="font-mono-hud text-[9px] font-bold uppercase text-zinc-400">OVR</span>
                </div>
              </div>

              <div class="mt-3 flex flex-wrap items-center gap-2 font-mono-hud text-[11px]">
                <span class="bg-zinc-900 px-2 py-0.5 font-bold text-[#ff7b5c]">NÓMINA: ${formatMoney(mc.weeklySalary)}</span>
                <span class="bg-zinc-900 px-2 py-0.5 text-zinc-300">VALOR: ${formatMoney(mc.marketValue)}${renderMarketDeltaBadge(mc.id)}</span>
              </div>
            </div>
          </div>

          <p class="mt-3 text-xs leading-relaxed text-zinc-300">${escapeHTML(mc.bio)}</p>
          ${mc.realStatsNote ? `<p class="mt-1 font-mono-hud text-[10px] font-bold text-cyan-400">STATS // ${escapeHTML(mc.realStatsNote)}</p>` : ''}

          <div class="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-3">
            ${renderStatRow('Ingenio', mc.stats.ingenio)}
            ${renderStatRow('Flow', mc.stats.flow)}
            ${renderStatRow('Métricas', mc.stats.metricas)}
            ${renderStatRow('Doble Tempo', mc.stats.dobleTempo)}
            ${renderStatRow('Escena', mc.stats.puestaEnEscena)}
            ${renderStatRow('Moral', mc.stats.moral, mc.stats.moral >= 60 ? 'bg-cyan-400' : 'bg-[#ff3b1f]')}
          </div>

          <div class="mt-3">
            ${renderStatRow('Stamina / Energía Semanal', mc.stats.energia, mc.stats.energia >= 45 ? 'bg-lime-400' : 'bg-[#ff3b1f]')}
          </div>

          <div class="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-zinc-800 pt-3.5">
            <div class="min-w-[210px] flex-1">
              <label class="mb-1 block font-mono-hud text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                ENTRENO SEMANAL
              </label>
              <select data-mc-plan="${mc.id}" class="squad-plan-select w-full border border-zinc-700 bg-[#09090d] px-3 py-2 font-mono-hud text-xs font-bold text-white outline-none focus:border-yellow-400">
                ${TRAINING_OPTIONS.map((opt) => `
                  <option value="${opt.id}" ${currentPlan === opt.id ? 'selected' : ''}>
                    ${opt.label.toUpperCase()} (${opt.short})
                  </option>
                `).join('')}
              </select>
              <p class="mt-1 font-mono-hud text-[10px] text-zinc-400">${planObj ? escapeHTML(planObj.description) : ''}</p>
            </div>

            <button data-release-mc="${mc.id}" class="btn-release-mc border border-red-500/40 bg-red-500/10 px-3 py-2 font-mono-hud text-[11px] font-bold uppercase text-red-400 transition hover:bg-red-500 hover:text-black">
              LIBERAR (+40%)
            </button>
          </div>
        </article>
      `;
    }).join('');
  };

  const renderMarket = () => {
    const filterLabels = { ALL: 'TODOS', Parque: 'PARQUE', Regional: 'REGIONAL', Profesional: 'PROFESIONAL' };

    document.querySelectorAll('.market-filter-btn').forEach((btn) => {
      const active = btn.dataset.marketFilter === marketFilter;
      btn.textContent = filterLabels[btn.dataset.marketFilter] || btn.dataset.marketFilter;
      btn.className = active
        ? 'market-filter-btn clip-slant-r bg-yellow-400 px-3.5 py-1.5 font-display text-sm font-black uppercase italic text-black transition'
        : 'market-filter-btn border border-zinc-700 bg-[#12131a] px-3 py-1.5 font-display text-sm font-bold uppercase italic text-zinc-300 hover:border-yellow-400 hover:text-white transition';
    });

    const filtered = state.market
      .filter((mc) => marketFilter === 'ALL' || mc.tier === marketFilter)
      .sort((a, b) => calculateOVR(a) - calculateOVR(b));

    const grid = document.getElementById('market-grid');
    if (filtered.length === 0) {
      grid.innerHTML = `<div class="street-card col-span-full p-8 text-center font-mono-hud text-xs uppercase text-zinc-400">
        NO QUEDAN MCS LIBRES EN ESTA CATEGORÍA.
      </div>`;
      return;
    }

    grid.innerHTML = filtered.map((mc) => {
      const ovr = calculateOVR(mc);
      const flag = COUNTRY_META[mc.country]?.flag || '🎤';
      const reqPrestige = GAME_CONFIG.PRESTIGE_THRESHOLDS[mc.tier] || 0;
      const prestigeOk = state.prestige >= reqPrestige;
      const budgetOk = state.budget >= mc.marketValue;
      const rosterOk = state.roster.length < GAME_CONFIG.MAX_ROSTER_SIZE;
      const canSign = prestigeOk && budgetOk && rosterOk;

      let buttonLabel = `FICHAR // ${formatMoney(mc.marketValue)}`;
      if (!prestigeOk) buttonLabel = `LOCKED (${reqPrestige} PREST)`;
      else if (!rosterOk) buttonLabel = 'ROSTER LLENO';
      else if (!budgetOk) buttonLabel = `FALTAN ${formatMoney(mc.marketValue - state.budget)}`;

      return `
        <article class="${getCromoClass(mc.tier)} clip-bevel flex flex-col justify-between p-4 transition hover:-translate-y-0.5">
          <div>
            <div class="flex gap-3.5 border-b border-zinc-800 pb-3">
              <div class="portrait-scanlines clip-cromo-photo relative h-24 w-20 shrink-0 overflow-hidden border border-zinc-700 bg-zinc-950">
                ${renderPortraitImg(mc)}
                <span class="absolute left-0 top-0 px-1.5 py-0.5 font-display text-[11px] font-black uppercase italic leading-none ${getTierBadgeClass(mc.tier)}">
                  ${mc.tier}
                </span>
              </div>

              <div class="min-w-0 flex-1">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <h3 class="truncate font-display text-2xl font-black uppercase italic leading-none text-white">${flag} ${escapeHTML(mc.name)}</h3>
                    <p class="mt-1 font-mono-hud text-[10px] text-zinc-400">${escapeHTML(mc.city)} · ${mc.age}A</p>
                  </div>
                  <div class="border border-zinc-700 bg-black/85 px-2 py-1 text-center">
                    <span class="block font-display text-2xl font-black italic leading-none text-yellow-400">${ovr}</span>
                    <span class="font-mono-hud text-[8px] font-bold uppercase text-zinc-400">OVR</span>
                  </div>
                </div>
                <p class="mt-2 truncate font-mono-hud text-[10px] font-bold text-yellow-300">${escapeHTML(mc.specialty)}</p>
              </div>
            </div>

            <p class="mt-2.5 text-xs leading-relaxed text-zinc-300">${escapeHTML(mc.bio)}</p>
            ${mc.realStatsNote ? `<p class="mt-1 font-mono-hud text-[10px] font-bold text-cyan-400">STATS // ${escapeHTML(mc.realStatsNote)}</p>` : ''}

            <div class="mt-3 grid grid-cols-5 gap-1 border border-zinc-800 bg-[#09090d] p-2 text-center font-mono-hud text-[10px]">
              <div><span class="block text-zinc-500">ING</span><strong class="text-white">${mc.stats.ingenio}</strong></div>
              <div><span class="block text-zinc-500">FLW</span><strong class="text-white">${mc.stats.flow}</strong></div>
              <div><span class="block text-zinc-500">MET</span><strong class="text-white">${mc.stats.metricas}</strong></div>
              <div><span class="block text-zinc-500">DT</span><strong class="text-white">${mc.stats.dobleTempo}</strong></div>
              <div><span class="block text-zinc-500">ESC</span><strong class="text-white">${mc.stats.puestaEnEscena}</strong></div>
            </div>
          </div>

          <div class="mt-4 flex items-center justify-between gap-2 border-t border-zinc-800 pt-3">
            <div class="font-mono-hud text-[10px] text-zinc-400">
              NÓMINA: <strong class="text-[#ff7b5c]">${formatMoney(mc.weeklySalary)}</strong>
              ${renderMarketDeltaBadge(mc.id)}
            </div>
            <button data-sign-mc="${mc.id}" ${canSign ? '' : 'disabled'}
              class="btn-sign-mc clip-bevel-sm px-3.5 py-2 font-display text-sm font-black uppercase italic tracking-wide transition ${
                canSign
                  ? 'bg-yellow-400 text-black shadow-[2px_2px_0px_#ff3b1f] hover:bg-yellow-300'
                  : 'cursor-not-allowed border border-zinc-800 bg-zinc-900 text-zinc-500'
              }">
              ${buttonLabel}
            </button>
          </div>
        </article>
      `;
    }).join('');
  };

  const renderTournamentsAndHistory = () => {
    const div = getCurrentDivision();
    document.getElementById('league-table-title').textContent = `${div.name} · TEMPORADA ${String(state.season).padStart(2, '0')}`;

    const sorted = sortStandings(state.league.standings);
    const tbody = document.getElementById('league-table-body');
    tbody.innerHTML = sorted.map((team, idx) => {
      const pos = idx + 1;
      let zoneBorder = 'border-l-4 border-l-transparent';
      if (div.promoteDirectCount && pos <= div.promoteDirectCount) zoneBorder = 'border-l-4 border-l-lime-400';
      else if (pos === div.promotePlayoffRank) zoneBorder = 'border-l-4 border-l-cyan-400';
      else if (pos === div.relegatePlayoffRank) zoneBorder = 'border-l-4 border-l-amber-400';
      else if (div.relegateDirectStart && pos >= div.relegateDirectStart) zoneBorder = 'border-l-4 border-l-[#ff3b1f]';

      const rowBg = team.isPlayer ? 'bg-yellow-400/15 text-white font-bold' : 'hover:bg-zinc-900/60 text-zinc-300';

      return `
        <tr class="${zoneBorder} ${rowBg}">
          <td class="px-3 py-2.5 font-extrabold">${pos}º</td>
          <td class="px-3 py-2.5">
            <span class="${team.isPlayer ? 'text-yellow-400 font-extrabold' : 'text-white font-semibold'}">${escapeHTML(team.name)}</span>
            ${team.isPlayer ? '<span class="ml-1.5 bg-yellow-400 px-1 py-0.5 text-[9px] font-extrabold text-black">TÚ</span>' : ''}
          </td>
          <td class="px-2 py-2.5 text-center">${team.pj}</td>
          <td class="px-2 py-2.5 text-center text-lime-400">${team.v}</td>
          <td class="px-2 py-2.5 text-center text-cyan-300">${team.vr}</td>
          <td class="px-2 py-2.5 text-center text-amber-300">${team.dr}</td>
          <td class="px-2 py-2.5 text-center text-red-400">${team.d}</td>
          <td class="px-2 py-2.5 text-right">${team.ptb.toFixed(1)}</td>
          <td class="px-3 py-2.5 text-right text-sm font-extrabold text-yellow-400">${team.pts}</td>
        </tr>
      `;
    }).join('');

    // MVP de la última jornada
    const mvpBox = document.getElementById('league-mvp-box');
    const mvp = state.league.lastMvp;
    mvpBox.innerHTML = mvp
      ? `<p class="text-sm font-extrabold text-yellow-400">${escapeHTML(mvp.mcName)} <span class="text-zinc-400 font-normal">(${escapeHTML(mvp.crewName)})</span></p>
         <p class="mt-1 text-xs text-cyan-300">Puntuación: <strong>${mvp.ptb.toFixed(1)} PTB</strong> · Bono Comunio: +${formatMoney(div.mvpBonusCash)}</p>`
      : `<p class="text-zinc-400">Simula la Jornada 01 para coronar al primer MVP.</p>`;

    // Resultados última jornada
    const roundResBox = document.getElementById('league-round-results');
    const results = state.league.lastRoundResults || [];
    roundResBox.innerHTML = results.length
      ? results.map((r) => `
          <div class="flex items-center justify-between gap-2 border-b border-zinc-800/70 pb-1 ${r.involvesPlayer ? 'text-yellow-300 font-bold' : ''}">
            <span class="truncate">${escapeHTML(r.home)} vs ${escapeHTML(r.away)}</span>
            <span class="shrink-0">${r.sA.toFixed(1)} - ${r.sB.toFixed(1)}${r.replica ? ' (R)' : ''}</span>
          </div>
        `).join('')
      : `<p class="text-zinc-400">Sin cruces disputados todavía en esta temporada.</p>`;

    // Pirámide de Divisiones
    const listEl = document.getElementById('tournaments-list');
    listEl.innerHTML = DIVISIONS.map((d) => {
      const isCurrent = d.index === state.divisionIndex;
      return `
        <article class="street-card clip-bevel p-5 ${isCurrent ? 'border-t-4 border-t-yellow-400' : 'opacity-80'}">
          <div class="flex items-center justify-between gap-2">
            <span class="px-2 py-0.5 font-display text-xs font-black uppercase italic ${getTierBadgeClass(d.tier)}">${d.tier}</span>
            <span class="font-mono-hud text-[10px] font-bold uppercase ${isCurrent ? 'text-yellow-400' : 'text-zinc-400'}">
              ${isCurrent ? '★ TU DIVISIÓN ACTUAL' : (d.index > state.divisionIndex ? '▲ DIVISIÓN SUPERIOR' : '▼ DIVISIÓN INFERIOR')}
            </span>
          </div>
          <h3 class="mt-2.5 font-display text-2xl font-black uppercase italic leading-none text-white">${escapeHTML(d.name)}</h3>
          <p class="mt-2 text-xs leading-relaxed text-zinc-400">${escapeHTML(d.description)}</p>
          <div class="mt-4 space-y-1 border-t border-zinc-800 pt-3 font-mono-hud text-[11px]">
            <div class="flex justify-between"><span class="text-zinc-400">PREMIO CAMPEÓN:</span><strong class="text-yellow-400">${formatMoney(d.seasonPrizes[0])}</strong></div>
            <div class="flex justify-between"><span class="text-zinc-400">BONO MVP JORNADA:</span><strong class="text-cyan-400">+${formatMoney(d.mvpBonusCash)}</strong></div>
            <div class="flex justify-between"><span class="text-zinc-400">PRIMA POR PTB:</span><strong class="text-lime-400">×${d.ptbCashMultiplier} €/pt</strong></div>
          </div>
        </article>
      `;
    }).join('');

    // Actas de Batalla
    const histEl = document.getElementById('history-list');
    if (state.history.length === 0) {
      histEl.innerHTML = `<p class="font-mono-hud text-xs text-zinc-400">SIN ACTAS TODAVÍA. PULSA "AVANZAR JORNADA" PARA DEBUTAR.</p>`;
      return;
    }

    histEl.innerHTML = state.history.map((h) => `
      <div class="flex flex-wrap items-center justify-between gap-3 border-l-4 ${h.won ? 'border-l-yellow-400' : 'border-l-[#ff3b1f]'} bg-[#0b0c11] px-4 py-3 font-mono-hud text-xs">
        <div class="flex items-center gap-3">
          <span class="px-2 py-0.5 text-[10px] font-extrabold uppercase ${h.won ? 'bg-yellow-400 text-black' : 'bg-[#ff3b1f] text-white'}">
            ${h.won ? 'WIN' : 'LOSS'} +${h.fmsPts ?? (h.won ? 3 : 0)}
          </span>
          <div>
            <p class="font-bold text-white">${escapeHTML(h.tournamentName)} // ${escapeHTML(h.mcName)} VS ${escapeHTML(h.opponentName)} (${h.p1Total} - ${h.p2Total})</p>
            <p class="text-[10px] text-zinc-400">${h.hadReplica ? 'Con Réplica · ' : ''}${h.isMvp ? '★ MVP de la Jornada' : `Temporada ${h.season || 1}`}</p>
          </div>
        </div>
        <div class="text-right font-extrabold">
          <span class="text-yellow-400">+${formatMoney(h.prize)}</span>
          <span class="ml-2 text-cyan-400">+${h.prestigeGain} PREST</span>
        </div>
      </div>
    `).join('');
  };

  const renderAll = () => {
    renderHeader();
    renderTabsNav();
    renderDashboard();
    renderSquad();
    renderMarket();
    renderTournamentsAndHistory();
  };

  // --- Modal Crew Name ---
  const openCrewModal = (allowCancel) => {
    const modal = document.getElementById('modal-crew');
    const input = document.getElementById('input-crew-name');
    const cancelBtn = document.getElementById('btn-cancel-crew-modal');
    input.value = state.crewName || '';
    cancelBtn.classList.toggle('hidden', !allowCancel);
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    setTimeout(() => input.focus(), 50);
  };

  const closeCrewModal = () => {
    const modal = document.getElementById('modal-crew');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  };

  // --- Eventos ---
  const bindEvents = () => {
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        renderTabsNav();
      });
    });

    document.getElementById('btn-goto-table').addEventListener('click', () => {
      activeTab = 'tournaments';
      renderTabsNav();
    });

    document.getElementById('btn-advance-week').addEventListener('click', advanceWeek);
    document.getElementById('btn-dash-advance').addEventListener('click', advanceWeek);

    document.getElementById('select-competitor').addEventListener('change', (e) => {
      state.selectedCompetitorId = e.target.value;
      saveState();
      renderDashboard();
    });

    document.getElementById('select-tactic')?.addEventListener('change', (e) => {
      state.selectedTacticId = e.target.value;
      saveState();
      renderDashboard();
    });

    document.getElementById('dash-weekly-event')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-weekly-choice');
      if (btn) {
        resolveWeeklyEventChoice(Number(btn.dataset.eventChoice));
      }
    });

    document.getElementById('squad-grid').addEventListener('change', (e) => {
      if (e.target.classList.contains('squad-plan-select')) {
        setWeeklyPlan(e.target.dataset.mcPlan, e.target.value);
      }
    });

    document.getElementById('squad-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-release-mc');
      if (btn) releaseMC(btn.dataset.releaseMc);
    });

    document.querySelectorAll('.market-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        marketFilter = btn.dataset.marketFilter;
        renderMarket();
      });
    });

    document.getElementById('market-grid').addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-sign-mc');
      if (btn && !btn.disabled) signMC(btn.dataset.signMc);
    });

    document.getElementById('btn-edit-crew').addEventListener('click', () => openCrewModal(true));
    document.getElementById('btn-cancel-crew-modal').addEventListener('click', closeCrewModal);

    document.getElementById('form-crew-name').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = document.getElementById('input-crew-name').value.trim();
      if (!val) return;
      state.crewName = val;
      state.needsOnboarding = false;
      const playerRow = state.league.standings.find((t) => t.isPlayer);
      if (playerRow) playerRow.name = val;
      saveState();
      closeCrewModal();
      renderAll();
      showToast(`CREW "${val.toUpperCase()}" REGISTRADA.`, 'success');
    });

    document.getElementById('btn-battle-next').addEventListener('click', () => {
      if (battlePlayback && battlePlayback.renderNextStep) battlePlayback.renderNextStep();
    });

    document.getElementById('btn-battle-skip').addEventListener('click', () => {
      if (battlePlayback && battlePlayback.skipAll) battlePlayback.skipAll();
    });

    document.getElementById('btn-battle-close').addEventListener('click', () => {
      if (battlePlayback && battlePlayback.timer) clearInterval(battlePlayback.timer);
      battlePlayback = null;
      const modal = document.getElementById('modal-battle');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      renderAll();

      if (state.league.seasonPhase === 'playoff_pending' || state.league.seasonPhase === 'season_over') {
        openSeasonEndModal();
      }
    });

    document.getElementById('btn-season-playoff').addEventListener('click', startPlayoffBattle);
    document.getElementById('btn-season-next').addEventListener('click', startNextSeason);

    const howToModal = document.getElementById('modal-how-to-play');
    const toggleHowTo = (show) => {
      if (!howToModal) return;
      howToModal.classList.toggle('hidden', !show);
      howToModal.classList.toggle('flex', show);
    };
    document.getElementById('btn-how-to-play')?.addEventListener('click', () => toggleHowTo(true));
    document.getElementById('btn-how-to-play-close')?.addEventListener('click', () => toggleHowTo(false));
    document.getElementById('btn-how-to-play-close-top')?.addEventListener('click', () => toggleHowTo(false));
    howToModal?.addEventListener('click', (e) => {
      if (e.target === howToModal) toggleHowTo(false);
    });

    document.getElementById('btn-reset-save').addEventListener('click', () => {
      if (!window.confirm('¿Reiniciar la partida desde la Temporada 1? Se borrará tu progreso en localStorage.')) {
        return;
      }
      localStorage.removeItem(GAME_CONFIG.STORAGE_KEY);
      state = createInitialState('');
      saveState();
      renderAll();
      openCrewModal(false);
    });
  };

  // --- Live Data Sync ---

  const SYNC_BADGE_ID = 'header-sync-badge';

  const updateSyncBadge = (text, cssClass = 'text-zinc-500') => {
    const el = document.getElementById(SYNC_BADGE_ID);
    if (!el) return;
    el.textContent = text;
    el.className = `font-mono-hud text-[9px] uppercase tracking-widest ${cssClass}`;
  };

  /**
   * Intenta cargar live-data.json (generado por el scraper semanal).
   * Si hay datos más nuevos que el último sync, actualiza avatares y deltas
   * de valor de mercado SIN tocar los stats de entrenamiento del jugador.
   */
  const syncLiveFeed = async () => {
    updateSyncBadge('SYNC...', 'text-yellow-400 animate-pulse');

    try {
      const resp = await fetch('./live-data.json?t=' + Date.now());
      if (!resp.ok) {
        updateSyncBadge('OFFLINE', 'text-zinc-600');
        return;
      }

      const feed = await resp.json();
      if (!feed || !feed.mcs || !feed.updatedAt) {
        updateSyncBadge('OFFLINE', 'text-zinc-600');
        return;
      }

      // Comprobar si ya procesamos este feed
      const lastSync = state.lastSync || '';
      if (feed.updatedAt === lastSync) {
        const d = new Date(feed.updatedAt);
        const label = `SYNC: ${d.getDate()} ${['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'][d.getMonth()]}`;
        updateSyncBadge(label, 'text-lime-400');
        return;
      }

      // Aplicar actualizaciones
      let updatedCount = 0;
      const patchMCList = (list) => {
        list.forEach((mc) => {
          const liveData = feed.mcs[mc.id];
          if (!liveData || !liveData.scrapedOk) return;

          // Actualizar avatar si hay uno nuevo
          if (liveData.avatar) {
            mc.avatar = liveData.avatar;
          }

          // Actualizar nota de stats reales
          if (liveData.wins || liveData.losses) {
            mc.realStatsNote = `${liveData.wins}V-${liveData.losses}D (${Math.round(liveData.winrate * 100)}% WR)`;
            if (liveData.medals && liveData.medals.length > 0) {
              mc.realStatsNote += ' · ' + liveData.medals[0];
            }
          }

          // Aplicar formDelta al marketValue (sin tocar stats de entrenamiento)
          if (typeof liveData.formDelta === 'number' && liveData.formDelta !== 0) {
            const prevValue = mc.marketValue;
            mc.marketValue = Math.max(200, mc.marketValue + liveData.formDelta);
            // Registrar el delta visual en marketDeltas
            const delta = mc.marketValue - prevValue;
            if (delta !== 0) {
              state.marketDeltas[mc.id] = (state.marketDeltas[mc.id] || 0) + delta;
            }
          }

          updatedCount++;
        });
      };

      patchMCList(state.roster);
      patchMCList(state.market);

      // Guardar timestamp de sync
      state.lastSync = feed.updatedAt;

      // Añadir highlights a noticias del juego
      if (feed.weeklyHighlights && feed.weeklyHighlights.length > 0) {
        const syncNews = feed.weeklyHighlights.map(h => `📡 ${h}`);
        state.news = [...syncNews, ...state.news].slice(0, 20);
      }

      if (updatedCount > 0) {
        state.news.unshift(`📡 LIVE SYNC: ${updatedCount} MCs actualizados con datos reales (Sem. ${feed.weekNumber || '?'}).`);
      }

      saveState();
      renderAll();

      const d = new Date(feed.updatedAt);
      const label = `SYNC: ${d.getDate()} ${['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'][d.getMonth()]}`;
      updateSyncBadge(label, 'text-lime-400');

      if (updatedCount > 0) {
        showToast(`📡 Live sync completado: ${updatedCount} MCs actualizados`, 'success');
      }

    } catch (err) {
      console.warn('Sync offline o error:', err.message);
      updateSyncBadge('OFFLINE', 'text-zinc-600');
    }
  };

  // --- Bootstrap ---
  document.addEventListener('DOMContentLoaded', () => {
    state = loadState();
    saveState();
    bindEvents();
    renderAll();
    if (state.needsOnboarding || !state.crewName) {
      openCrewModal(false);
    } else if (state.league.seasonPhase === 'playoff_pending' || state.league.seasonPhase === 'season_over') {
      openSeasonEndModal();
    }

    // Intentar live sync (no bloqueante, funciona en GitHub Pages, falla silenciosamente en file://)
    syncLiveFeed();
  });
})();
