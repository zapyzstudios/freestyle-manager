/**
 * Freestyle Crew Manager — Base de datos inicial y configuración del juego
 * MCs reales de la escena española y latinoamericana (BDP, Gold Battle, Red Bull, FMS).
 */

const GAME_CONFIG = {
  STORAGE_KEY: 'freestyle_crew_manager_v1',
  INITIAL_BUDGET: 2500,
  INITIAL_PRESTIGE: 10,
  MIN_ROSTER_SIZE: 1,
  MAX_ROSTER_SIZE: 6,
  PRESTIGE_THRESHOLDS: {
    Parque: 0,
    Regional: 35,
    Profesional: 70
  },
  TIER_ORDER: ['Parque', 'Regional', 'Profesional']
};

/**
 * 2 MCs iniciales de nivel Parque (tu Crew de partida)
 */
const STARTER_MCS = [
  {
    id: 'kavron',
    name: 'Kavron',
    country: 'ES',
    city: 'España (Underground)',
    age: 22,
    tier: 'Parque',
    specialty: 'Rap Clásico & Respuesta',
    bio: 'Habitual de BDP, DEM y regionales de Red Bull. Naturalidad en el personaje y buen oído para el boom bap.',
    realStatsNote: '58% WR · Oro Gold Battle Regional / Plata Dragones',
    avatar: 'https://assets.freestylestats.com/assets/f2d24907-214e-4ab1-b657-aecb98c877d0?width=256&height=256&format=auto',
    marketValue: 950,
    weeklySalary: 140,
    stats: {
      ingenio: 64,
      flow: 66,
      metricas: 58,
      dobleTempo: 55,
      puestaEnEscena: 63,
      moral: 78,
      energia: 95
    }
  },
  {
    id: 'kharma',
    name: 'Kharma',
    country: 'ES',
    city: 'Cádiz',
    age: 23,
    tier: 'Parque',
    specialty: 'Sangre & Puesta en Escena',
    bio: 'Subcampeón de la Regional de Red Bull Cádiz. Competidor intenso de plaza con gran pegada en el 4x4.',
    realStatsNote: 'Plata Red Bull Regional Cádiz · Circuito BDP/Under',
    avatar: 'https://assets.freestylestats.com/assets/49f961c1-55b6-480c-9b83-9af6e3bb82fa?width=256&height=256&format=auto',
    marketValue: 850,
    weeklySalary: 125,
    stats: {
      ingenio: 61,
      flow: 59,
      metricas: 57,
      dobleTempo: 54,
      puestaEnEscena: 67,
      moral: 76,
      energia: 95
    }
  }
];

/**
 * 13 MCs reales disponibles en el mercado y circuito competitivo
 */
const MARKET_MCS = [
  // --- TIER PARQUE ---
  {
    id: 'iban',
    name: 'Ibán',
    country: 'ES',
    city: 'Cangas (Galicia)',
    age: 22,
    tier: 'Parque',
    specialty: 'Ingenio & Punchline',
    bio: 'Talento gallego forjado en plazas y BDP. Oro en FMS Under y plata en Red Bull Zaragoza.',
    realStatsNote: '61% WR (11V-7D) · Oro FMS Under / Plata RB Zaragoza',
    avatar: 'https://assets.freestylestats.com/assets/490fa553-73fb-4f67-b335-8e78506ee340?width=256&height=256&format=auto',
    marketValue: 1350,
    weeklySalary: 190,
    stats: {
      ingenio: 71,
      flow: 64,
      metricas: 65,
      dobleTempo: 58,
      puestaEnEscena: 66,
      moral: 80,
      energia: 92
    }
  },
  {
    id: 'fabiuki',
    name: 'Fabiuki',
    country: 'ES',
    city: 'Islas Canarias',
    age: 21,
    tier: 'Parque',
    specialty: 'Métricas & Terminaciones',
    bio: 'Especialista canario en estructuras complejas y terminaciones, habitual de BDM y regionales de Red Bull.',
    realStatsNote: 'Destacado en Red Bull Regional & BDM España',
    avatar: 'https://assets.freestylestats.com/assets/8d447b98-0f7f-4613-924d-bbf8e35e5491?width=256&height=256&format=auto',
    marketValue: 1150,
    weeklySalary: 165,
    stats: {
      ingenio: 63,
      flow: 65,
      metricas: 73,
      dobleTempo: 60,
      puestaEnEscena: 59,
      moral: 77,
      energia: 94
    }
  },
  {
    id: 'nqp',
    name: 'NQP',
    country: 'ES',
    city: 'Granada',
    age: 24,
    tier: 'Parque',
    specialty: '4x4 & Oficio de Plaza',
    bio: 'Veterano del circuito andaluz y nacional. Muy rocoso en formatos clásicos y Copa Federación.',
    realStatsNote: 'Múltiples Nacionales Red Bull · Podios BDM España',
    avatar: 'https://assets.freestylestats.com/assets/d5175757-2a3b-4deb-b2a5-0f7eb284c5a3?width=256&height=256&format=auto',
    marketValue: 1250,
    weeklySalary: 180,
    stats: {
      ingenio: 67,
      flow: 62,
      metricas: 61,
      dobleTempo: 56,
      puestaEnEscena: 69,
      moral: 75,
      energia: 90
    }
  },
  {
    id: 'sozat',
    name: 'Sozat',
    country: 'ES',
    city: 'España',
    age: 22,
    tier: 'Parque',
    specialty: 'Doble Tempo & Energía',
    bio: 'Competidor eléctrico del circuito BDP y BDM, capaz de cambiar el ritmo del beat en segundos.',
    realStatsNote: 'Circuito BDM España & Eliminatorias Red Bull',
    avatar: 'https://assets.freestylestats.com/assets/fb885744-6882-4c7b-b771-b5f829806ae0?width=256&height=256&format=auto',
    marketValue: 1050,
    weeklySalary: 150,
    stats: {
      ingenio: 60,
      flow: 67,
      metricas: 62,
      dobleTempo: 70,
      puestaEnEscena: 62,
      moral: 74,
      energia: 95
    }
  },

  // --- TIER REGIONAL ---
  {
    id: 'michu',
    name: 'Michu',
    country: 'ES',
    city: 'Valencia',
    age: 24,
    tier: 'Regional',
    specialty: 'Métricas & Flow',
    bio: 'Competidor de FMS España 24/25 y subcampeón de Gold Battle. Muy técnico sobre cualquier instrumental.',
    realStatsNote: '39 jornadas · Plata Gold Battle / Oro Street Warriors',
    avatar: 'https://assets.freestylestats.com/assets/a4c7bf64-285e-4512-80a7-76c6e06f82c7?width=256&height=256&format=auto',
    marketValue: 2600,
    weeklySalary: 340,
    stats: {
      ingenio: 75,
      flow: 79,
      metricas: 81,
      dobleTempo: 72,
      puestaEnEscena: 74,
      moral: 78,
      energia: 90
    }
  },
  {
    id: 'alek',
    name: 'Alek',
    country: 'ES',
    city: 'Valencia',
    age: 23,
    tier: 'Regional',
    specialty: 'Versatilidad & Respuesta',
    bio: 'Campeón de Red Bull Regional Barcelona y miembro de FMS España. Rápido de reflejos y muy completo.',
    realStatsNote: 'Oro Red Bull Barcelona · FMS España',
    avatar: 'https://assets.freestylestats.com/assets/5d8190d4-d5ba-47ad-8501-2701ec1c3021?width=256&height=256&format=auto',
    marketValue: 2950,
    weeklySalary: 380,
    stats: {
      ingenio: 80,
      flow: 77,
      metricas: 74,
      dobleTempo: 76,
      puestaEnEscena: 78,
      moral: 82,
      energia: 92
    }
  },
  {
    id: 'sweetpain',
    name: 'Sweet Pain',
    country: 'ES',
    city: 'Sevilla',
    age: 29,
    tier: 'Regional',
    specialty: 'Ingenio Poético & Sangre',
    bio: 'El Hombre de Vitruvio. Referencias cultas, comparaciones hirientes y un aura única sobre el escenario.',
    realStatsNote: 'Subcampeón Red Bull España 2019 · Veterano FMS',
    avatar: 'https://assets.freestylestats.com/assets/fc47b62a-7ca8-4e04-9eb2-ce79d14d7e0e?width=256&height=256&format=auto',
    marketValue: 3300,
    weeklySalary: 420,
    stats: {
      ingenio: 86,
      flow: 75,
      metricas: 80,
      dobleTempo: 66,
      puestaEnEscena: 84,
      moral: 76,
      energia: 86
    }
  },
  {
    id: 'mnak',
    name: 'Mnak',
    country: 'ES',
    city: 'Socuéllamos',
    age: 28,
    tier: 'Regional',
    specialty: 'Presencia & Flow Crudo',
    bio: 'El Vikingo del Verso. Voz imponente, rap puro y podio histórico en FMS España y Red Bull.',
    realStatsNote: 'Subcampeón Red Bull España 2023 · Podio FMS España',
    avatar: 'https://assets.freestylestats.com/assets/035d3184-77b9-44e8-a58b-8841c3800b14?width=256&height=256&format=auto',
    marketValue: 3500,
    weeklySalary: 450,
    stats: {
      ingenio: 79,
      flow: 84,
      metricas: 75,
      dobleTempo: 71,
      puestaEnEscena: 88,
      moral: 80,
      energia: 88
    }
  },

  // --- TIER PROFESIONAL ---
  {
    id: 'mecha',
    name: 'Mecha',
    country: 'AR',
    city: 'Córdoba',
    age: 25,
    tier: 'Profesional',
    specialty: 'Agresividad & Métricas',
    bio: 'Campeón de Red Bull Argentina y estrella de FMS. Ritmo frenético, doble tempo afilado y mentalidad ganadora.',
    realStatsNote: 'Campeón Red Bull Argentina 2022 · Élite FMS',
    avatar: 'https://assets.freestylestats.com/assets/be1df864-6fda-4616-aaa4-111ec467cfd7?width=256&height=256&format=auto',
    marketValue: 5400,
    weeklySalary: 680,
    stats: {
      ingenio: 86,
      flow: 85,
      metricas: 88,
      dobleTempo: 87,
      puestaEnEscena: 86,
      moral: 83,
      energia: 90
    }
  },
  {
    id: 'larrix',
    name: 'Larrix',
    country: 'AR',
    city: 'Córdoba',
    age: 27,
    tier: 'Profesional',
    specialty: 'Showman & Punchline',
    bio: 'Campeón de FMS Argentina e Internacional 2024. Domina la escena con puesta en escena y remates certeros.',
    realStatsNote: 'Campeón FMS Internacional 2024 · FMS Argentina',
    avatar: 'https://assets.freestylestats.com/assets/5b100f3e-9bb5-4e3f-b09b-244041eda4d2?width=256&height=256&format=auto',
    marketValue: 6100,
    weeklySalary: 760,
    stats: {
      ingenio: 89,
      flow: 87,
      metricas: 82,
      dobleTempo: 80,
      puestaEnEscena: 92,
      moral: 85,
      energia: 90
    }
  },
  {
    id: 'gazir',
    name: 'Gazir',
    country: 'ES',
    city: 'Asturias',
    age: 24,
    tier: 'Profesional',
    specialty: 'Respuesta & Análisis',
    bio: 'Velocidad mental prodigiosa. Campeón de FMS Internacional y bicampeón nacional de Red Bull España.',
    realStatsNote: 'Campeón FMS Internacional · Red Bull España',
    avatar: 'https://assets.freestylestats.com/assets/71a2bd3a-f1b7-4586-a417-3fa1964e741e?width=256&height=256&format=auto',
    marketValue: 7400,
    weeklySalary: 920,
    stats: {
      ingenio: 95,
      flow: 83,
      metricas: 91,
      dobleTempo: 88,
      puestaEnEscena: 87,
      moral: 86,
      energia: 91
    }
  },
  {
    id: 'chuty',
    name: 'Chuty',
    country: 'ES',
    city: 'Madrid',
    age: 33,
    tier: 'Profesional',
    specialty: 'Doble Tempo & Ingenio Total',
    bio: 'Leyenda histórica del freestyle hispano. Campeón Internacional de Red Bull 2023 y multicampeón de FMS.',
    realStatsNote: 'Campeón Red Bull Internacional 2023 · Leyenda FMS',
    avatar: 'https://assets.freestylestats.com/assets/7e10c4a7-a4a0-47a1-9684-56ae2a5dd453?width=256&height=256&format=auto',
    marketValue: 8600,
    weeklySalary: 1080,
    stats: {
      ingenio: 96,
      flow: 89,
      metricas: 93,
      dobleTempo: 96,
      puestaEnEscena: 91,
      moral: 88,
      energia: 88
    }
  },
  {
    id: 'aczino',
    name: 'Aczino',
    country: 'MX',
    city: 'Ciudad de México',
    age: 35,
    tier: 'Profesional',
    specialty: 'GOAT / Escenario & Punch',
    bio: 'El único tricampeón internacional de Red Bull Batalla. Letal en el 4x4, imponente bajo presión y maestro del remate.',
    realStatsNote: 'Tricampeón Red Bull Internacional · Leyenda Mundial',
    avatar: 'https://assets.freestylestats.com/assets/4e5168f6-ec4c-409e-8a5d-bb5715acf54d?width=256&height=256&format=auto',
    marketValue: 8800,
    weeklySalary: 1120,
    stats: {
      ingenio: 95,
      flow: 88,
      metricas: 87,
      dobleTempo: 84,
      puestaEnEscena: 97,
      moral: 90,
      energia: 87
    }
  }
];

/**
 * Sistema de Divisiones Reales (10 Crews por división = Temporadas de 9 jornadas)
 * Puntuación FMS: 3 pts victoria directa | 2 pts victoria réplica | 1 pt derrota réplica | 0 pts derrota directa
 */
const DIVISIONS = [
  {
    index: 0,
    id: 'div_parque',
    name: 'División 3 · BDP Circuito Parque',
    shortName: 'DIV.3 PARQUE',
    tier: 'Parque',
    entryFee: 0,
    prizeWin: 380,
    prizeReplicaWin: 300,
    prizeReplicaLoss: 160,
    prizeLoss: 110,
    prestigeWin: 5,
    prestigeLoss: 1,
    mvpBonusCash: 220,
    mvpBonusPrestige: 3,
    ptbCashMultiplier: 1.1,
    seasonPrizes: [1800, 1200, 850, 550, 400, 300, 220, 180, 140, 100],
    promoteDirectCount: 2,
    promotePlayoffRank: 3,
    relegatePlayoffRank: null,
    relegateDirectStart: null,
    description: 'Liga oficial de plazas y BDP. 10 Crews, 9 jornadas. Top 2 suben directo a Regional; el 3º juega Playoff.',
    rivalCrews: [
      { id: 'c_bdp_norte', name: 'BDP Norte Squad', city: 'Bilbao', ovr: 61, aceName: 'Kapo' },
      { id: 'c_cangas_under', name: 'Ría Brava Crew', city: 'Galicia', ovr: 63, aceName: 'Ibán' },
      { id: 'c_sur_plaza', name: 'Albaicín Cypher', city: 'Granada', ovr: 62, aceName: 'NQP' },
      { id: 'c_canarias_flow', name: 'Atlántico Bars', city: 'Canarias', ovr: 61, aceName: 'Fabiuki' },
      { id: 'c_vallekas_raw', name: 'Parque Tierno', city: 'Madrid', ovr: 64, aceName: 'Sozat' },
      { id: 'c_levante_street', name: 'Turia Underground', city: 'Valencia', ovr: 60, aceName: 'Jota' },
      { id: 'c_macba_bars', name: 'MACBA Cypher', city: 'Barcelona', ovr: 59, aceName: 'Tader' },
      { id: 'c_sevilla_kalle', name: 'Nervión Rimas', city: 'Sevilla', ovr: 58, aceName: 'Kensuke' },
      { id: 'c_astur_freak', name: 'Oviedo Plazas', city: 'Asturias', ovr: 57, aceName: 'Soid' }
    ]
  },
  {
    index: 1,
    id: 'div_regional',
    name: 'División 2 · Gold Liga Regional',
    shortName: 'DIV.2 REGIONAL',
    tier: 'Regional',
    entryFee: 240,
    prizeWin: 1100,
    prizeReplicaWin: 850,
    prizeReplicaLoss: 420,
    prizeLoss: 260,
    prestigeWin: 7,
    prestigeLoss: 1,
    mvpBonusCash: 450,
    mvpBonusPrestige: 4,
    ptbCashMultiplier: 2.0,
    seasonPrizes: [4200, 2900, 2100, 1500, 1100, 850, 650, 500, 350, 250],
    promoteDirectCount: 2,
    promotePlayoffRank: 3,
    relegatePlayoffRank: 8,
    relegateDirectStart: 9,
    description: 'Circuito de ascenso a Nacional. Top 2 suben directo, 3º juega Playoff; 9º y 10º descienden a Parque.',
    rivalCrews: [
      { id: 'c_valencia_gold', name: 'Saturno Valencia', city: 'Valencia', ovr: 76, aceName: 'Michu' },
      { id: 'c_barna_red', name: 'Condal Kings', city: 'Barcelona', ovr: 77, aceName: 'Alek' },
      { id: 'c_sevilla_vitruvio', name: 'Vitruvio Sevilla', city: 'Sevilla', ovr: 79, aceName: 'Sweet Pain' },
      { id: 'c_mancha_vikingos', name: 'Vikingos Crew', city: 'Castilla-La Mancha', ovr: 80, aceName: 'Mnak' },
      { id: 'c_zaragoza_ebro', name: 'Ebro Warriors', city: 'Zaragoza', ovr: 74, aceName: 'Botta' },
      { id: 'c_malaga_costa', name: 'Costa del Punch', city: 'Málaga', ovr: 73, aceName: 'Tirpa' },
      { id: 'c_murcia_street', name: 'Segura Street', city: 'Murcia', ovr: 72, aceName: 'JDR' },
      { id: 'c_bilbo_iron', name: 'Nervión Acero', city: 'Bilbao', ovr: 71, aceName: 'Hander' },
      { id: 'c_alicante_bdm', name: 'Levante BDM', city: 'Alicante', ovr: 70, aceName: 'Jesús LC' }
    ]
  },
  {
    index: 2,
    id: 'div_nacional',
    name: 'División 1 · Gran Nacional FMS',
    shortName: 'DIV.1 NACIONAL',
    tier: 'Profesional',
    entryFee: 650,
    prizeWin: 2800,
    prizeReplicaWin: 2200,
    prizeReplicaLoss: 1050,
    prizeLoss: 650,
    prestigeWin: 10,
    prestigeLoss: 2,
    mvpBonusCash: 900,
    mvpBonusPrestige: 5,
    ptbCashMultiplier: 3.4,
    seasonPrizes: [11000, 7500, 5200, 3800, 2900, 2200, 1700, 1300, 950, 700],
    promoteDirectCount: 0,
    promotePlayoffRank: null,
    relegatePlayoffRank: 8,
    relegateDirectStart: 9,
    description: 'La máxima categoría profesional. Título Nacional para el 1º; 8º juega permanencia y 9º-10º bajan a Regional.',
    rivalCrews: [
      { id: 'c_madrid_vk', name: 'VK Legends', city: 'Madrid', ovr: 92, aceName: 'Chuty' },
      { id: 'c_asturias_elite', name: 'Astur Respuesta', city: 'Asturias', ovr: 90, aceName: 'Gazir' },
      { id: 'c_cdmx_goat', name: 'Neza Imperial', city: 'CDMX', ovr: 91, aceName: 'Aczino' },
      { id: 'c_cordoba_show', name: 'Córdoba Showtime', city: 'Córdoba AR', ovr: 88, aceName: 'Larrix' },
      { id: 'c_paz_metrics', name: 'Carlos Paz Crew', city: 'Córdoba AR', ovr: 87, aceName: 'Mecha' },
      { id: 'c_almagro_flow', name: 'Quinto Escalón Legacy', city: 'Buenos Aires', ovr: 86, aceName: 'Stuart' },
      { id: 'c_santiago_bdm', name: 'Andes Métrica', city: 'Santiago CL', ovr: 85, aceName: 'Teorema' },
      { id: 'c_lima_sangre', name: 'Callao Barras', city: 'Lima PE', ovr: 84, aceName: 'Jaze' },
      { id: 'c_bogota_cypher', name: 'Bogotá Cypher', city: 'Bogotá CO', ovr: 83, aceName: 'Valles-T' }
    ]
  }
];

/**
 * Competiciones disponibles (referencia rápida ligada a las divisiones)
 */
const TOURNAMENTS = DIVISIONS.map((d) => ({
  id: d.id,
  name: d.name,
  tier: d.tier,
  minPrestige: GAME_CONFIG.PRESTIGE_THRESHOLDS[d.tier] || 0,
  entryFee: d.entryFee,
  prizeWin: d.prizeWin,
  prizeLoss: d.prizeLoss,
  prestigeWin: d.prestigeWin,
  prestigeLoss: d.prestigeLoss,
  description: d.description,
  opponentPoolTier: d.tier
}));

/**
 * Opciones de entrenamiento semanal (1 acción por MC a la semana)
 */
const TRAINING_OPTIONS = [
  {
    id: 'ingenio',
    label: 'Entrenar Ingenio',
    short: 'Ingenio +3',
    stat: 'ingenio',
    statDelta: 3,
    energyDelta: -18,
    moralDelta: 0,
    description: 'Sesión de estímulos y punchlines rápidos. +3 Ingenio, -18 Energía.'
  },
  {
    id: 'flow',
    label: 'Entrenar Flow',
    short: 'Flow +3',
    stat: 'flow',
    statDelta: 3,
    energyDelta: -16,
    moralDelta: 1,
    description: 'Cypher sobre distintos BPMs (boombap, trap, reggaetón). +3 Flow, -16 Energía, +1 Moral.'
  },
  {
    id: 'metricas',
    label: 'Entrenar Métricas',
    short: 'Métricas +3',
    stat: 'metricas',
    statDelta: 3,
    energyDelta: -18,
    moralDelta: 0,
    description: 'Práctica de multisilábicas y terminaciones cruzadas. +3 Métricas, -18 Energía.'
  },
  {
    id: 'dobleTempo',
    label: 'Entrenar Doble Tempo',
    short: 'Doble Tempo +3',
    stat: 'dobleTempo',
    statDelta: 3,
    energyDelta: -20,
    moralDelta: 0,
    description: 'Respiración y dicción a 140+ BPM. +3 Doble Tempo, -20 Energía.'
  },
  {
    id: 'puestaEnEscena',
    label: 'Puesta en Escena',
    short: 'Escena +3',
    stat: 'puestaEnEscena',
    statDelta: 3,
    energyDelta: -15,
    moralDelta: 2,
    description: 'Control de tarima, proyección de voz y mirada al rival. +3 Puesta en Escena, -15 Energía, +2 Moral.'
  },
  {
    id: 'descanso',
    label: 'Descanso & Cypher Libre',
    short: 'Energía +35',
    stat: null,
    statDelta: 0,
    energyDelta: 35,
    moralDelta: 5,
    description: 'Semana sin presión competitiva para recuperar forma física y confianza. +35 Energía, +5 Moral.'
  }
];

const BATTLE_TOPICS = [
  'Inteligencia Artificial',
  'El Barrio vs La Fama',
  'Redes Sociales y Hype',
  'Dinero y Lealtad',
  'Clásico vs Nueva Escuela',
  'Presión en el Escenario',
  'Viajes y Madrugadas',
  'Cultura Hip Hop'
];

const COUNTRY_META = {
  ES: { label: 'España', flag: '🇪🇸' },
  AR: { label: 'Argentina', flag: '🇦🇷' },
  MX: { label: 'México', flag: '🇲🇽' },
  CL: { label: 'Chile', flag: '🇨🇱' }
};

const STAT_LABELS = {
  ingenio: 'Ingenio',
  flow: 'Flow',
  metricas: 'Métricas',
  dobleTempo: 'Doble Tempo',
  puestaEnEscena: 'Puesta en Escena'
};

/**
 * Estrategias pre-batalla estilo FM: modifican stats en tarima y desgaste físico.
 * Si `counters` coincide con el punto fuerte del rival, da un bonus táctico en la batalla.
 */
const BATTLE_TACTICS = [
  {
    id: 'punch',
    name: 'Ataque al Punch',
    short: '+4 Ingenio, +2 Escena · -8 Energía extra',
    counters: 'metricas',
    counterLabel: 'Contrarresta Métricas',
    statMods: { ingenio: 4, puestaEnEscena: 2 },
    energyDelta: -8,
    description: 'Buscar sangre y remates directos desde el minuto libre. Rompe a rivales técnicos de métrica.'
  },
  {
    id: 'beat',
    name: 'Control de Beat',
    short: '+4 Flow, +3 Métricas · -4 Energía extra',
    counters: 'dobleTempo',
    counterLabel: 'Contrarresta Doble Tempo',
    statMods: { flow: 4, metricas: 3 },
    energyDelta: -4,
    description: 'Cabalgar la instrumental con estructuras limpias y pausa. Frena a rivales acelerados.'
  },
  {
    id: 'show',
    name: 'Show & Tarima',
    short: '+5 Escena, +4 Moral · -6 Energía extra',
    counters: 'ingenio',
    counterLabel: 'Contrarresta Ingenio',
    statMods: { puestaEnEscena: 5, moral: 4 },
    energyDelta: -6,
    description: 'Comerse el escenario y meter al público en el bolsillo para anular el ingenio frío del rival.'
  },
  {
    id: 'save',
    name: 'Conservadora',
    short: '-2 Ingenio, -2 Doble Tempo · +10 Energía ahorrada',
    counters: 'puestaEnEscena',
    counterLabel: 'Contrarresta Show/Escena',
    statMods: { ingenio: -2, dobleTempo: -2 },
    energyDelta: 10,
    description: 'Dosificar aire y asegurar rondas sin quemar al MC. Ideal si llegas justo de energía.'
  }
];

/**
 * Eventos semanales interactivos entre jornadas.
 */
const WEEKLY_EVENTS = [
  {
    id: 'sponsor_barrio',
    tag: 'PATROCINIO',
    title: 'Marca local ofrece prima por victoria',
    description: 'Una tienda streetwear del barrio quiere poner su logo en la camiseta de tu titular esta jornada.',
    choices: [
      {
        label: 'Aceptar reto (+350€ si ganas / -150€ si pierdes)',
        effect: { sponsorBet: { win: 350, loss: -150 } },
        resultText: 'Contrato firmado: +350€ si ganas la batalla, -150€ de penalización si caes.'
      },
      {
        label: 'Rechazar y centrarse (+2 Moral)',
        effect: { moral: 2 },
        resultText: 'Sin distracciones externas. Tu titular gana +2 Moral.'
      }
    ]
  },
  {
    id: 'beef_redes',
    tag: 'HYPE / REDES',
    title: 'Clip viral y pique en redes antes de la fecha',
    description: 'La crew rival ha soltado un freestyle tirando pullas a tu alineación. El público espera respuesta.',
    choices: [
      {
        label: 'Responder con clip (+6 Moral, -8 Energía titular)',
        effect: { moral: 6, energia: -8 },
        resultText: 'El clip revienta comentarios: +6 Moral para tu titular, -8 Energía por grabar de madrugada.'
      },
      {
        label: 'Pasar del circo (+3 Energía titular)',
        effect: { energia: 3 },
        resultText: 'Silencio táctico y descanso extra: +3 Energía.'
      }
    ]
  },
  {
    id: 'cypher_clandestino',
    tag: 'UNDERGROUND',
    title: 'Cypher clandestino de madrugada',
    description: 'Hay un cypher de nivel alto esta noche con bote en metálico, pero desgasta antes de la jornada.',
    choices: [
      {
        label: 'Ir a rapear (+160€, +2 Ingenio, -12 Energía)',
        effect: { budget: 160, stat: { key: 'ingenio', delta: 2 }, energia: -12 },
        resultText: 'Tu titular se sale en el cypher: +160€, +2 Ingenio, -12 Energía.'
      },
      {
        label: 'Quedarse en casa (+8 Energía)',
        effect: { energia: 8 },
        resultText: 'Priorizas la liga: +8 Energía para tu titular.'
      }
    ]
  },
  {
    id: 'sesion_estudio',
    tag: 'PREPARACIÓN',
    title: 'Sesión privada con beatmaker del circuito',
    description: 'Un productor te ofrece 2 horas de estudio probando bases inéditas de la jornada.',
    choices: [
      {
        label: 'Pagar sesión (-200€, +3 Flow titular)',
        effect: { budget: -200, stat: { key: 'flow', delta: 3 } },
        resultText: 'Gran sesión sobre bombos y traps: -200€, +3 Flow.'
      },
      {
        label: 'Entrenar en el parque gratis (+2 Moral)',
        effect: { moral: 2 },
        resultText: 'Entreno con altavoz portátil en la plaza: +2 Moral.'
      }
    ]
  },
  {
    id: 'bolo_express',
    tag: 'CONTRATO',
    title: 'Showcase rápido en sala local',
    description: 'Te ofrecen un bolo corto el jueves antes de la fecha oficial.',
    choices: [
      {
        label: 'Hacer el bolo (+260€, -10 Energía titular)',
        effect: { budget: 260, energia: -10 },
        resultText: 'Caja llena (+260€), aunque el titular llega con -10 Energía.'
      },
      {
        label: 'Rechazar bolo (+4 Moral titular)',
        effect: { moral: 4 },
        resultText: 'El MC agradece centrarse en competir: +4 Moral.'
      }
    ]
  },
  {
    id: 'rueda_prensa',
    tag: 'PRENSA FMS',
    title: 'Cara a cara promocional de la jornada',
    description: 'La organización te pide mandar a tu titular al cara a cara previo para calentar el cruce.',
    choices: [
      {
        label: 'Mandar al titular (+3 Prestigio, +3 Moral, -5 Energía)',
        effect: { prestige: 3, moral: 3, energia: -5 },
        resultText: 'Buen cara a cara ante cámaras: +3 Prestigio, +3 Moral, -5 Energía.'
      },
      {
        label: 'Mandar nota escrita (+0)',
        effect: {},
        resultText: 'Perfil bajo esta semana. Sin cambios en el vestuario.'
      }
    ]
  }
];
