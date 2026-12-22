export const MOCK_DEMO_PLAYERS = [
  { steamId: '76561198084219504', name: 'PulseRifler', team: 'CT' },
  { steamId: '76561198112045611', name: 'm1rage_igl', team: 'CT' },
  { steamId: '76561198043981207', name: 'sh4dow_awp', team: 'CT' },
  { steamId: '76561198195402389', name: 'LurkerUA', team: 'CT' },
  { steamId: '76561198207841192', name: 'anchorB', team: 'CT' },
  { steamId: '76561198055190823', name: 'k0bra', team: 'T' },
  { steamId: '76561198133472901', name: 'froz1k', team: 'T' },
  { steamId: '76561198077823415', name: 'vortex', team: 'T' },
  { steamId: '76561198164209118', name: 'n3xus', team: 'T' },
  { steamId: '76561198099114560', name: 'savage', team: 'T' },
];

export const MOCK_DEMO_ANALYSIS = {
  filePath: 'match730_de_mirage_premier.dem',
  steamId: '76561198084219504',
  playerName: 'PulseRifler',
  mapName: 'de_mirage',
  players: MOCK_DEMO_PLAYERS,
  totalRounds: 23,
  teamScore: 13,
  opponentScore: 10,
  summary: {
    kills: 24,
    deaths: 16,
    assists: 5,
    kdRatio: 1.5,
    totalDamage: 2231,
    adr: 97.0,
    headshots: 13,
    headshotPercentage: 54.2,
    openKills: 5,
    openDeaths: 3,
    openDuelsWinrate: 62.5,
    earlyDeathsCount: 4,
    avgDeathTimeSeconds: 41.8,
    enemiesFlashed: 14,
    flashAssists: 3,
    utilityDamage: 312,
    tradeKills: 5,
  },
  topWeapons: [
    {
      weapon: 'AK-47',
      rawWeapon: 'ak47',
      kills: 11,
      headshots: 7,
      headshotPercentage: 63.6,
      sharePercentage: 45.8,
    },
    {
      weapon: 'M4A1-S',
      rawWeapon: 'm4a1_silencer',
      kills: 6,
      headshots: 3,
      headshotPercentage: 50.0,
      sharePercentage: 25.0,
    },
    {
      weapon: 'USP-S',
      rawWeapon: 'usp_silencer',
      kills: 3,
      headshots: 2,
      headshotPercentage: 66.7,
      sharePercentage: 12.5,
    },
    {
      weapon: 'Desert Eagle',
      rawWeapon: 'deagle',
      kills: 2,
      headshots: 1,
      headshotPercentage: 50.0,
      sharePercentage: 8.3,
    },
    {
      weapon: 'MP9',
      rawWeapon: 'mp9',
      kills: 2,
      headshots: 0,
      headshotPercentage: 0.0,
      sharePercentage: 8.3,
    },
  ],
  rounds: [
    {
      roundNumber: 1,
      playerSide: 'CT',
      result: 'Win',
      winnerSide: 'CT',
      kills: 2,
      assists: 0,
      damage: 188,
      died: false,
      weapons: ['USP-S'],
      firstActionSeconds: 16.4,
      firstActionType: 'Kill',
      firstKillSeconds: 16.4,
      deathSeconds: null,
      isEarlyDeath: false,
      isOpenKill: true,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 16.4, weapon: 'USP-S', headshot: true, isOpening: true, opponent: 'k0bra' },
        { type: 'Kill', seconds: 29.8, weapon: 'USP-S', headshot: true, isOpening: false, opponent: 'froz1k' },
      ],
    },
    {
      roundNumber: 2,
      playerSide: 'CT',
      result: 'Win',
      winnerSide: 'CT',
      kills: 2,
      assists: 1,
      damage: 214,
      died: false,
      weapons: ['MP9'],
      firstActionSeconds: 21.2,
      firstActionType: 'Kill',
      firstKillSeconds: 21.2,
      deathSeconds: null,
      isEarlyDeath: false,
      isOpenKill: false,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 21.2, weapon: 'MP9', headshot: false, isOpening: false, opponent: 'vortex' },
        { type: 'Kill', seconds: 34.5, weapon: 'MP9', headshot: false, isOpening: false, opponent: 'n3xus' },
      ],
    },
    {
      roundNumber: 3,
      playerSide: 'CT',
      result: 'Loss',
      winnerSide: 'T',
      kills: 0,
      assists: 0,
      damage: 27,
      died: true,
      weapons: [],
      firstActionSeconds: 14.1,
      firstActionType: 'Death',
      firstKillSeconds: null,
      deathSeconds: 14.1,
      isEarlyDeath: true,
      isOpenKill: false,
      isOpenDeath: true,
      events: [
        { type: 'Death', seconds: 14.1, weapon: 'AK-47', headshot: true, isOpening: true, opponent: 'k0bra' },
      ],
    },
    {
      roundNumber: 4,
      playerSide: 'CT',
      result: 'Loss',
      winnerSide: 'T',
      kills: 1,
      assists: 0,
      damage: 100,
      died: true,
      weapons: ['Desert Eagle'],
      firstActionSeconds: 31.6,
      firstActionType: 'Kill',
      firstKillSeconds: 31.6,
      deathSeconds: 38.9,
      isEarlyDeath: false,
      isOpenKill: false,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 31.6, weapon: 'Desert Eagle', headshot: true, isOpening: false, opponent: 'savage' },
        { type: 'Death', seconds: 38.9, weapon: 'AK-47', headshot: false, isOpening: false, opponent: 'vortex' },
      ],
    },
    {
      roundNumber: 5,
      playerSide: 'CT',
      result: 'Win',
      winnerSide: 'CT',
      kills: 2,
      assists: 0,
      damage: 196,
      died: false,
      weapons: ['M4A1-S'],
      firstActionSeconds: 28.4,
      firstActionType: 'Kill',
      firstKillSeconds: 28.4,
      deathSeconds: null,
      isEarlyDeath: false,
      isOpenKill: true,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 28.4, weapon: 'M4A1-S', headshot: true, isOpening: true, opponent: 'n3xus' },
        { type: 'Kill', seconds: 54.0, weapon: 'M4A1-S', headshot: false, isOpening: false, opponent: 'froz1k' },
      ],
    },
    {
      roundNumber: 6,
      playerSide: 'CT',
      result: 'Loss',
      winnerSide: 'T',
      kills: 0,
      assists: 1,
      damage: 64,
      died: true,
      weapons: [],
      firstActionSeconds: 18.7,
      firstActionType: 'Death',
      firstKillSeconds: null,
      deathSeconds: 18.7,
      isEarlyDeath: true,
      isOpenKill: false,
      isOpenDeath: true,
      events: [
        { type: 'Death', seconds: 18.7, weapon: 'AWP', headshot: false, isOpening: true, opponent: 'savage' },
      ],
    },
    {
      roundNumber: 7,
      playerSide: 'CT',
      result: 'Win',
      winnerSide: 'CT',
      kills: 3,
      assists: 0,
      damage: 274,
      died: true,
      weapons: ['M4A1-S'],
      firstActionSeconds: 41.2,
      firstActionType: 'Kill',
      firstKillSeconds: 41.2,
      deathSeconds: 67.5,
      isEarlyDeath: false,
      isOpenKill: false,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 41.2, weapon: 'M4A1-S', headshot: true, isOpening: false, opponent: 'k0bra' },
        { type: 'Kill', seconds: 45.8, weapon: 'M4A1-S', headshot: false, isOpening: false, opponent: 'vortex' },
        { type: 'Kill', seconds: 62.1, weapon: 'M4A1-S', headshot: true, isOpening: false, opponent: 'n3xus' },
        { type: 'Death', seconds: 67.5, weapon: 'AK-47', headshot: false, isOpening: false, opponent: 'froz1k' },
      ],
    },
    {
      roundNumber: 8,
      playerSide: 'CT',
      result: 'Win',
      winnerSide: 'CT',
      kills: 1,
      assists: 0,
      damage: 98,
      died: false,
      weapons: ['M4A1-S'],
      firstActionSeconds: 51.3,
      firstActionType: 'Kill',
      firstKillSeconds: 51.3,
      deathSeconds: null,
      isEarlyDeath: false,
      isOpenKill: false,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 51.3, weapon: 'M4A1-S', headshot: false, isOpening: false, opponent: 'savage' },
      ],
    },
    {
      roundNumber: 9,
      playerSide: 'CT',
      result: 'Loss',
      winnerSide: 'T',
      kills: 0,
      assists: 0,
      damage: 42,
      died: true,
      weapons: [],
      firstActionSeconds: 22.8,
      firstActionType: 'Death',
      firstKillSeconds: null,
      deathSeconds: 22.8,
      isEarlyDeath: true,
      isOpenKill: false,
      isOpenDeath: false,
      events: [
        { type: 'Death', seconds: 22.8, weapon: 'AK-47', headshot: true, isOpening: false, opponent: 'k0bra' },
      ],
    },
    {
      roundNumber: 10,
      playerSide: 'CT',
      result: 'Win',
      winnerSide: 'CT',
      kills: 1,
      assists: 1,
      damage: 112,
      died: true,
      weapons: ['USP-S'],
      firstActionSeconds: 36.5,
      firstActionType: 'Kill',
      firstKillSeconds: 36.5,
      deathSeconds: 49.0,
      isEarlyDeath: false,
      isOpenKill: false,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 36.5, weapon: 'USP-S', headshot: false, isOpening: false, opponent: 'n3xus' },
        { type: 'Death', seconds: 49.0, weapon: 'Galil AR', headshot: false, isOpening: false, opponent: 'vortex' },
      ],
    },
    {
      roundNumber: 11,
      playerSide: 'CT',
      result: 'Win',
      winnerSide: 'CT',
      kills: 0,
      assists: 1,
      damage: 58,
      died: true,
      weapons: [],
      firstActionSeconds: 58.2,
      firstActionType: 'Death',
      firstKillSeconds: null,
      deathSeconds: 58.2,
      isEarlyDeath: false,
      isOpenKill: false,
      isOpenDeath: false,
      events: [
        { type: 'Death', seconds: 58.2, weapon: 'AK-47', headshot: false, isOpening: false, opponent: 'froz1k' },
      ],
    },
    {
      roundNumber: 12,
      playerSide: 'CT',
      result: 'Loss',
      winnerSide: 'T',
      kills: 1,
      assists: 0,
      damage: 86,
      died: true,
      weapons: ['Desert Eagle'],
      firstActionSeconds: 29.4,
      firstActionType: 'Kill',
      firstKillSeconds: 29.4,
      deathSeconds: 44.1,
      isEarlyDeath: false,
      isOpenKill: false,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 29.4, weapon: 'Desert Eagle', headshot: false, isOpening: false, opponent: 'vortex' },
        { type: 'Death', seconds: 44.1, weapon: 'AK-47', headshot: true, isOpening: false, opponent: 'k0bra' },
      ],
    },
    {
      roundNumber: 13,
      playerSide: 'T',
      result: 'Loss',
      winnerSide: 'CT',
      kills: 0,
      assists: 0,
      damage: 34,
      died: true,
      weapons: [],
      firstActionSeconds: 11.9,
      firstActionType: 'Death',
      firstKillSeconds: null,
      deathSeconds: 11.9,
      isEarlyDeath: true,
      isOpenKill: false,
      isOpenDeath: true,
      events: [
        { type: 'Death', seconds: 11.9, weapon: 'USP-S', headshot: true, isOpening: true, opponent: 'savage' },
      ],
    },
    {
      roundNumber: 14,
      playerSide: 'T',
      result: 'Loss',
      winnerSide: 'CT',
      kills: 1,
      assists: 0,
      damage: 91,
      died: true,
      weapons: ['AK-47'],
      firstActionSeconds: 34.0,
      firstActionType: 'Kill',
      firstKillSeconds: 34.0,
      deathSeconds: 47.6,
      isEarlyDeath: false,
      isOpenKill: false,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 34.0, weapon: 'AK-47', headshot: true, isOpening: false, opponent: 'n3xus' },
        { type: 'Death', seconds: 47.6, weapon: 'M4A4', headshot: false, isOpening: false, opponent: 'k0bra' },
      ],
    },
    {
      roundNumber: 15,
      playerSide: 'T',
      result: 'Win',
      winnerSide: 'T',
      kills: 2,
      assists: 0,
      damage: 189,
      died: false,
      weapons: ['AK-47'],
      firstActionSeconds: 20.5,
      firstActionType: 'Kill',
      firstKillSeconds: 20.5,
      deathSeconds: null,
      isEarlyDeath: false,
      isOpenKill: true,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 20.5, weapon: 'AK-47', headshot: true, isOpening: true, opponent: 'savage' },
        { type: 'Kill', seconds: 56.2, weapon: 'AK-47', headshot: false, isOpening: false, opponent: 'froz1k' },
      ],
    },
    {
      roundNumber: 16,
      playerSide: 'T',
      result: 'Win',
      winnerSide: 'T',
      kills: 2,
      assists: 0,
      damage: 172,
      died: true,
      weapons: ['AK-47'],
      firstActionSeconds: 38.7,
      firstActionType: 'Kill',
      firstKillSeconds: 38.7,
      deathSeconds: 73.4,
      isEarlyDeath: false,
      isOpenKill: false,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 38.7, weapon: 'AK-47', headshot: true, isOpening: false, opponent: 'vortex' },
        { type: 'Kill', seconds: 64.9, weapon: 'AK-47', headshot: true, isOpening: false, opponent: 'k0bra' },
        { type: 'Death', seconds: 73.4, weapon: 'M4A1-S', headshot: false, isOpening: false, opponent: 'n3xus' },
      ],
    },
    {
      roundNumber: 17,
      playerSide: 'T',
      result: 'Loss',
      winnerSide: 'CT',
      kills: 0,
      assists: 0,
      damage: 18,
      died: true,
      weapons: [],
      firstActionSeconds: 46.2,
      firstActionType: 'Death',
      firstKillSeconds: null,
      deathSeconds: 46.2,
      isEarlyDeath: false,
      isOpenKill: false,
      isOpenDeath: false,
      events: [
        { type: 'Death', seconds: 46.2, weapon: 'AWP', headshot: false, isOpening: false, opponent: 'savage' },
      ],
    },
    {
      roundNumber: 18,
      playerSide: 'T',
      result: 'Win',
      winnerSide: 'T',
      kills: 1,
      assists: 1,
      damage: 118,
      died: false,
      weapons: ['AK-47'],
      firstActionSeconds: 26.8,
      firstActionType: 'Kill',
      firstKillSeconds: 26.8,
      deathSeconds: null,
      isEarlyDeath: false,
      isOpenKill: true,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 26.8, weapon: 'AK-47', headshot: false, isOpening: true, opponent: 'froz1k' },
      ],
    },
    {
      roundNumber: 19,
      playerSide: 'T',
      result: 'Loss',
      winnerSide: 'CT',
      kills: 1,
      assists: 0,
      damage: 94,
      died: true,
      weapons: ['AK-47'],
      firstActionSeconds: 33.1,
      firstActionType: 'Kill',
      firstKillSeconds: 33.1,
      deathSeconds: 52.8,
      isEarlyDeath: false,
      isOpenKill: false,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 33.1, weapon: 'AK-47', headshot: true, isOpening: false, opponent: 'vortex' },
        { type: 'Death', seconds: 52.8, weapon: 'M4A4', headshot: true, isOpening: false, opponent: 'k0bra' },
      ],
    },
    {
      roundNumber: 20,
      playerSide: 'T',
      result: 'Win',
      winnerSide: 'T',
      kills: 2,
      assists: 0,
      damage: 192,
      died: true,
      weapons: ['AK-47'],
      firstActionSeconds: 19.3,
      firstActionType: 'Kill',
      firstKillSeconds: 19.3,
      deathSeconds: 61.5,
      isEarlyDeath: false,
      isOpenKill: true,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 19.3, weapon: 'AK-47', headshot: true, isOpening: true, opponent: 'savage' },
        { type: 'Kill', seconds: 42.0, weapon: 'AK-47', headshot: false, isOpening: false, opponent: 'n3xus' },
        { type: 'Death', seconds: 61.5, weapon: 'M4A1-S', headshot: false, isOpening: false, opponent: 'froz1k' },
      ],
    },
    {
      roundNumber: 21,
      playerSide: 'T',
      result: 'Loss',
      winnerSide: 'CT',
      kills: 0,
      assists: 0,
      damage: 45,
      died: true,
      weapons: [],
      firstActionSeconds: 48.0,
      firstActionType: 'Death',
      firstKillSeconds: null,
      deathSeconds: 48.0,
      isEarlyDeath: false,
      isOpenKill: false,
      isOpenDeath: false,
      events: [
        { type: 'Death', seconds: 48.0, weapon: 'M4A4', headshot: false, isOpening: false, opponent: 'k0bra' },
      ],
    },
    {
      roundNumber: 22,
      playerSide: 'T',
      result: 'Win',
      winnerSide: 'T',
      kills: 1,
      assists: 0,
      damage: 100,
      died: true,
      weapons: ['AK-47'],
      firstActionSeconds: 30.2,
      firstActionType: 'Kill',
      firstKillSeconds: 30.2,
      deathSeconds: 54.7,
      isEarlyDeath: false,
      isOpenKill: false,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 30.2, weapon: 'AK-47', headshot: true, isOpening: false, opponent: 'vortex' },
        { type: 'Death', seconds: 54.7, weapon: 'AWP', headshot: false, isOpening: false, opponent: 'savage' },
      ],
    },
    {
      roundNumber: 23,
      playerSide: 'T',
      result: 'Win',
      winnerSide: 'T',
      kills: 1,
      assists: 0,
      damage: 100,
      died: false,
      weapons: ['AK-47'],
      firstActionSeconds: 68.4,
      firstActionType: 'Kill',
      firstKillSeconds: 68.4,
      deathSeconds: null,
      isEarlyDeath: false,
      isOpenKill: false,
      isOpenDeath: false,
      events: [
        { type: 'Kill', seconds: 68.4, weapon: 'AK-47', headshot: false, isOpening: false, opponent: 'k0bra' },
      ],
    },
  ],
  // Realistic de_mirage CS2 world coordinates (pos_x=-3230, pos_y=1713, scale=5.0)
  radarEvents: [
    // R1: CT Pistol - 2 kills holding A Site / Ticket against A Ramp & Palace
    { attackerX: -940, attackerY: -1860, victimX: -120, victimY: -1460, isPlayerKill: true, isEarlyDeath: false, isHeadshot: true, isOpening: true, weapon: 'USP-S', roundNumber: 1, roundTimeSeconds: 16.4, opponent: 'k0bra', playerSide: 'CT' },
    { attackerX: -720, attackerY: -1760, victimX: 180, victimY: -2060, isPlayerKill: true, isEarlyDeath: false, isHeadshot: true, isOpening: false, weapon: 'USP-S', roundNumber: 1, roundTimeSeconds: 29.8, opponent: 'froz1k', playerSide: 'CT' },
    // R2: CT Anti-Eco - 2 MP9 kills around Mid / Connector
    { attackerX: -820, attackerY: -1280, victimX: -410, victimY: -780, isPlayerKill: true, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'MP9', roundNumber: 2, roundTimeSeconds: 21.2, opponent: 'vortex', playerSide: 'CT' },
    { attackerX: -790, attackerY: -1020, victimX: -260, victimY: -640, isPlayerKill: true, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'MP9', roundNumber: 2, roundTimeSeconds: 34.5, opponent: 'n3xus', playerSide: 'CT' },
    // R3: EARLY DEATH (<25s) peeking Mid Window at 14.1s
    { attackerX: 240, attackerY: -680, victimX: -1180, victimY: -820, isPlayerKill: false, isEarlyDeath: true, isHeadshot: true, isOpening: true, weapon: 'AK-47', roundNumber: 3, roundTimeSeconds: 14.1, opponent: 'k0bra', playerSide: 'CT' },
    // R4: Deagle kill Short, died at Jungle
    { attackerX: -1120, attackerY: -180, victimX: -620, victimY: -440, isPlayerKill: true, isEarlyDeath: false, isHeadshot: true, isOpening: false, weapon: 'Desert Eagle', roundNumber: 4, roundTimeSeconds: 31.6, opponent: 'savage', playerSide: 'CT' },
    { attackerX: -240, attackerY: -1380, victimX: -980, victimY: -1490, isPlayerKill: false, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'AK-47', roundNumber: 4, roundTimeSeconds: 38.9, opponent: 'vortex', playerSide: 'CT' },
    // R5: M4A1-S 2K on A Stairs & Default
    { attackerX: -740, attackerY: -1360, victimX: -150, victimY: -1480, isPlayerKill: true, isEarlyDeath: false, isHeadshot: true, isOpening: true, weapon: 'M4A1-S', roundNumber: 5, roundTimeSeconds: 28.4, opponent: 'n3xus', playerSide: 'CT' },
    { attackerX: -540, attackerY: -1820, victimX: -190, victimY: -2140, isPlayerKill: true, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'M4A1-S', roundNumber: 5, roundTimeSeconds: 54.0, opponent: 'froz1k', playerSide: 'CT' },
    // R6: EARLY DEATH (<25s) peeking A Ramp vs AWP at 18.7s
    { attackerX: 290, attackerY: -1440, victimX: -580, victimY: -1520, isPlayerKill: false, isEarlyDeath: true, isHeadshot: false, isOpening: true, weapon: 'AWP', roundNumber: 6, roundTimeSeconds: 18.7, opponent: 'savage', playerSide: 'CT' },
    // R7: 3K defending B Site (Van / Bench) then traded from Apps
    { attackerX: -2140, attackerY: 460, victimX: -1420, victimY: 740, isPlayerKill: true, isEarlyDeath: false, isHeadshot: true, isOpening: false, weapon: 'M4A1-S', roundNumber: 7, roundTimeSeconds: 41.2, opponent: 'k0bra', playerSide: 'CT' },
    { attackerX: -2060, attackerY: 320, victimX: -1540, victimY: 660, isPlayerKill: true, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'M4A1-S', roundNumber: 7, roundTimeSeconds: 45.8, opponent: 'vortex', playerSide: 'CT' },
    { attackerX: -1920, attackerY: 180, victimX: -1240, victimY: -80, isPlayerKill: true, isEarlyDeath: false, isHeadshot: true, isOpening: false, weapon: 'M4A1-S', roundNumber: 7, roundTimeSeconds: 62.1, opponent: 'n3xus', playerSide: 'CT' },
    { attackerX: -1510, attackerY: 690, victimX: -1960, victimY: 220, isPlayerKill: false, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'AK-47', roundNumber: 7, roundTimeSeconds: 67.5, opponent: 'froz1k', playerSide: 'CT' },
    // R8: Market retake kill
    { attackerX: -1980, attackerY: -460, victimX: -1820, victimY: 190, isPlayerKill: true, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'M4A1-S', roundNumber: 8, roundTimeSeconds: 51.3, opponent: 'savage', playerSide: 'CT' },
    // R9: EARLY DEATH (<25s) caught pushing Short/Catwalk at 22.8s
    { attackerX: -390, attackerY: -510, victimX: -1020, victimY: -120, isPlayerKill: false, isEarlyDeath: true, isHeadshot: true, isOpening: false, weapon: 'AK-47', roundNumber: 9, roundTimeSeconds: 22.8, opponent: 'k0bra', playerSide: 'CT' },
    // R10: Eco USP kill at Ticket then died
    { attackerX: -1240, attackerY: -1820, victimX: -590, victimY: -1920, isPlayerKill: true, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'USP-S', roundNumber: 10, roundTimeSeconds: 36.5, opponent: 'n3xus', playerSide: 'CT' },
    { attackerX: -480, attackerY: -1780, victimX: -1190, victimY: -1840, isPlayerKill: false, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'Galil AR', roundNumber: 10, roundTimeSeconds: 49.0, opponent: 'vortex', playerSide: 'CT' },
    // R11: Died in CT Spawn rotation
    { attackerX: -820, attackerY: -1580, victimX: -1540, victimY: -1720, isPlayerKill: false, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'AK-47', roundNumber: 11, roundTimeSeconds: 58.2, opponent: 'froz1k', playerSide: 'CT' },
    // R12: Deagle kill Connector, died from A Ramp
    { attackerX: -860, attackerY: -1180, victimX: -460, victimY: -760, isPlayerKill: true, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'Desert Eagle', roundNumber: 12, roundTimeSeconds: 29.4, opponent: 'vortex', playerSide: 'CT' },
    { attackerX: -120, attackerY: -1480, victimX: -840, victimY: -1320, isPlayerKill: false, isEarlyDeath: false, isHeadshot: true, isOpening: false, weapon: 'AK-47', roundNumber: 12, roundTimeSeconds: 44.1, opponent: 'k0bra', playerSide: 'CT' },
    // R13 (T Side): EARLY DEATH (<25s) rushing A Ramp on Pistol at 11.9s
    { attackerX: -620, attackerY: -1720, victimX: -80, victimY: -1460, isPlayerKill: false, isEarlyDeath: true, isHeadshot: true, isOpening: true, weapon: 'USP-S', roundNumber: 13, roundTimeSeconds: 11.9, opponent: 'savage', playerSide: 'T' },
    // R14 (T Side): Mid AK kill, died to Window
    { attackerX: -180, attackerY: -590, victimX: -940, victimY: -220, isPlayerKill: true, isEarlyDeath: false, isHeadshot: true, isOpening: false, weapon: 'AK-47', roundNumber: 14, roundTimeSeconds: 34.0, opponent: 'n3xus', playerSide: 'T' },
    { attackerX: -1160, attackerY: -830, victimX: -340, victimY: -620, isPlayerKill: false, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'M4A4', roundNumber: 14, roundTimeSeconds: 47.6, opponent: 'k0bra', playerSide: 'T' },
    // R15 (T Side): Open kill Top Mid + Palace entry kill
    { attackerX: 210, attackerY: -690, victimX: -1120, victimY: -810, isPlayerKill: true, isEarlyDeath: false, isHeadshot: true, isOpening: true, weapon: 'AK-47', roundNumber: 15, roundTimeSeconds: 20.5, opponent: 'savage', playerSide: 'T' },
    { attackerX: 160, attackerY: -2060, victimX: -660, victimY: -1940, isPlayerKill: true, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'AK-47', roundNumber: 15, roundTimeSeconds: 56.2, opponent: 'froz1k', playerSide: 'T' },
    // R16 (T Side): B Apps 2K entry, traded from Market
    { attackerX: -1380, attackerY: 710, victimX: -2040, victimY: 420, isPlayerKill: true, isEarlyDeath: false, isHeadshot: true, isOpening: false, weapon: 'AK-47', roundNumber: 16, roundTimeSeconds: 38.7, opponent: 'vortex', playerSide: 'T' },
    { attackerX: -1820, attackerY: 360, victimX: -2140, victimY: 120, isPlayerKill: true, isEarlyDeath: false, isHeadshot: true, isOpening: false, weapon: 'AK-47', roundNumber: 16, roundTimeSeconds: 64.9, opponent: 'k0bra', playerSide: 'T' },
    { attackerX: -2020, attackerY: -490, victimX: -1860, victimY: 210, isPlayerKill: false, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'M4A1-S', roundNumber: 16, roundTimeSeconds: 73.4, opponent: 'n3xus', playerSide: 'T' },
    // R17 (T Side): Died to AWP in Palace
    { attackerX: -1020, attackerY: -1780, victimX: 190, victimY: -2080, isPlayerKill: false, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'AWP', roundNumber: 17, roundTimeSeconds: 46.2, opponent: 'savage', playerSide: 'T' },
    // R18 (T Side): Open kill on Connector from Mid
    { attackerX: -320, attackerY: -720, victimX: -840, victimY: -1240, isPlayerKill: true, isEarlyDeath: false, isHeadshot: false, isOpening: true, weapon: 'AK-47', roundNumber: 18, roundTimeSeconds: 26.8, opponent: 'froz1k', playerSide: 'T' },
    // R19 (T Side): Kill on A Tetris, died from Jungle
    { attackerX: -260, attackerY: -1580, victimX: -540, victimY: -2040, isPlayerKill: true, isEarlyDeath: false, isHeadshot: true, isOpening: false, weapon: 'AK-47', roundNumber: 19, roundTimeSeconds: 33.1, opponent: 'vortex', playerSide: 'T' },
    { attackerX: -1020, attackerY: -1480, victimX: -380, victimY: -1760, isPlayerKill: false, isEarlyDeath: false, isHeadshot: true, isOpening: false, weapon: 'M4A4', roundNumber: 19, roundTimeSeconds: 52.8, opponent: 'k0bra', playerSide: 'T' },
    // R20 (T Side): Open kill B Apps + Short split kill, traded on site
    { attackerX: -1260, attackerY: 740, victimX: -1960, victimY: 480, isPlayerKill: true, isEarlyDeath: false, isHeadshot: true, isOpening: true, weapon: 'AK-47', roundNumber: 20, roundTimeSeconds: 19.3, opponent: 'savage', playerSide: 'T' },
    { attackerX: -1480, attackerY: 360, victimX: -1940, victimY: -140, isPlayerKill: true, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'AK-47', roundNumber: 20, roundTimeSeconds: 42.0, opponent: 'n3xus', playerSide: 'T' },
    { attackerX: -2060, attackerY: -360, victimX: -1740, victimY: 260, isPlayerKill: false, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'M4A1-S', roundNumber: 20, roundTimeSeconds: 61.5, opponent: 'froz1k', playerSide: 'T' },
    // R21 (T Side): Died on Mid Catwalk
    { attackerX: -1280, attackerY: 240, victimX: -940, victimY: -140, isPlayerKill: false, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'M4A4', roundNumber: 21, roundTimeSeconds: 48.0, opponent: 'k0bra', playerSide: 'T' },
    // R22 (T Side): Kill Jungle, died to AWP CT
    { attackerX: -640, attackerY: -1640, victimX: -1020, victimY: -1420, isPlayerKill: true, isEarlyDeath: false, isHeadshot: true, isOpening: false, weapon: 'AK-47', roundNumber: 22, roundTimeSeconds: 30.2, opponent: 'vortex', playerSide: 'T' },
    { attackerX: -1580, attackerY: -1880, victimX: -720, victimY: -1780, isPlayerKill: false, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'AWP', roundNumber: 22, roundTimeSeconds: 54.7, opponent: 'savage', playerSide: 'T' },
    // R23 (T Side): Match-winning clutch kill on Bombsite A
    { attackerX: -520, attackerY: -1960, victimX: -1160, victimY: -1840, isPlayerKill: true, isEarlyDeath: false, isHeadshot: false, isOpening: false, weapon: 'AK-47', roundNumber: 23, roundTimeSeconds: 68.4, opponent: 'k0bra', playerSide: 'T' },
  ],
  roundReplays: buildMockMirageReplays(),
  personalAnalysis: {
    counterStrafeAccuracyPercent: 78.4,
    totalTrackedShots: 148,
    counterStrafedShots: 116,
    runningShots: 32,
    diedWithGrenadeInHand: 1,
    diedWhileReloading: 1,
    diedWithUnusedUtilityCount: 9,
    unusedUtilityTotalValue: 2300,
    selfFlashCount: 1,
    dryEarlyDeathCount: 3,
    multiKillRounds: {
      twoKills: 6,
      threeKills: 1,
      fourKills: 0,
      fiveKills: 0,
      total: 7,
    },
    clutchesAttempted: 3,
    clutchesWon: 2,
    clutchDetails: [
      { roundNumber: 8, enemiesRemaining: 1, won: true, startSeconds: 47.0 },
      { roundNumber: 19, enemiesRemaining: 2, won: false, startSeconds: 31.0 },
      { roundNumber: 23, enemiesRemaining: 1, won: true, startSeconds: 62.5 },
    ],
    skillProfile: {
      aimScore: 84,
      positioningScore: 61,
      utilityScore: 76,
      impactScore: 88,
    },
    personalMistakes: [
      {
        id: 'pm-1',
        category: 'DryEarlyDeath',
        severity: 'high',
        roundNumber: 1,
        timeSeconds: 14.1,
        title: 'Рання суха смерть на 14.1с',
        description: 'Вихід на мід без флешки чи смоку під преаім опонента (AK-47).',
      },
      {
        id: 'pm-2',
        category: 'GrenadeInHand',
        severity: 'high',
        roundNumber: 5,
        timeSeconds: 18.7,
        title: 'Смерть із гранатою в руках (Flashbang)',
        description: 'Загинув від AWP на A Ramp, діставши флешку на відкритому куті.',
      },
      {
        id: 'pm-3',
        category: 'UnusedUtility',
        severity: 'medium',
        roundNumber: 5,
        timeSeconds: 22.8,
        title: 'Смерть із 3 невикористаними гранатами ($800)',
        description: 'В інвентарі залишились: Smoke, Flashbang, HE Grenade.',
      },
      {
        id: 'pm-4',
        category: 'Reloading',
        severity: 'high',
        roundNumber: 15,
        timeSeconds: 47.6,
        title: 'Смерть під час перезарядки (AK-47)',
        description: 'Почав перезаряджатися на міді без укриття після першого кілу.',
      },
    ],
    deepMistakeAnalysis: {
      backstabDeathsCount: 2,
      greedyOverpeeksCount: 2,
      lostFirstShotDuelsCount: 3,
      antiEcoDeathsCount: 1,
      predictablePositionsCount: 1,
      avgTimeToDamageMs: 368,
      engagementCount: 31,
      predictableZones: [
        {
          side: 'CT',
          deathCount: 3,
          roundNumbers: [3, 6, 9],
          centerX: -940,
          centerY: -1290,
          summary: 'За CT ти загинув 3 рази в одній зоні (раунди R3, R6, R9) — суперники легко читали твою позицію.',
        },
      ],
      incidents: [
        {
          id: 'deep-1',
          roundNumber: 1,
          timeSeconds: 14.1,
          category: 'DryEarlyDeath',
          severity: 'high',
          title: 'Рання суха смерть на 14.1с',
          details: 'Вихід на мід без попередньої флешки чи смоку під преаім опонента (AK-47).',
          x: -1180,
          y: -820,
        },
        {
          id: 'deep-2',
          roundNumber: 1,
          timeSeconds: 24.5,
          category: 'GreedyOverpeek',
          severity: 'high',
          title: 'Жадібний перепік (+2.1с після фрагу)',
          details: 'Зробив фраг по k0bra, але загинув від vortex (Glock-18) через 2.1с. За CT у перевазі 5v4 достатньо було відійти після фрагу.',
          x: -720,
          y: -1760,
        },
        {
          id: 'deep-3',
          roundNumber: 5,
          timeSeconds: 18.7,
          category: 'GrenadeInHand',
          severity: 'high',
          title: 'Смерть із гранатою в руках (Flashbang)',
          details: 'Загинув від AWP на A Ramp, діставши флешку на відкритому куті без укриття.',
          x: -580,
          y: -1520,
        },
        {
          id: 'deep-4',
          roundNumber: 5,
          timeSeconds: 22.8,
          category: 'AntiEcoDeath',
          severity: 'high',
          title: 'Смерть на анти-еко (M4A1-S → P250)',
          details: 'Маючи M4A1-S, віддав девайс ворогу froz1k із P250 на дистанції ~340 юнітів. Тримай дальню дистанцію проти еко-закупу.',
          x: -1020,
          y: -120,
        },
        {
          id: 'deep-5',
          roundNumber: 5,
          timeSeconds: 36.2,
          category: 'BackstabDeath',
          severity: 'high',
          title: 'Смерть у спину / збоку (146°)',
          details: 'Смерть у спину, кут 146° — ворог k0bra (AK-47) зайшов із флангу через Connector у невдалий таймінг.',
          x: -860,
          y: -1960,
        },
        {
          id: 'deep-6',
          roundNumber: 5,
          timeSeconds: 44.1,
          category: 'PredictablePosition',
          severity: 'high',
          title: 'Передбачувана позиція за CT (3 смерті в зоні)',
          details: 'За CT ти загинув 3 рази в одній зоні біля Connector / Stairs (раунди R3, R6, R9) — суперники префайрили твою точку.',
          x: -940,
          y: -1290,
        },
        {
          id: 'deep-7',
          roundNumber: 15,
          timeSeconds: 34.0,
          category: 'LostFirstShotDuel',
          severity: 'high',
          title: 'Програна дуель: наніс 81 HP',
          details: 'Наніс 81 HP по k0bra (7 пострілів), але не дотиснув спрей / доведення й програв дуель проти M4A4.',
          x: -340,
          y: -620,
        },
        {
          id: 'deep-8',
          roundNumber: 15,
          timeSeconds: 44.2,
          category: 'BackstabDeath',
          severity: 'medium',
          title: 'Смерть у спину / збоку (118°)',
          details: 'Смерть у спину, кут 118° — ворог savage (M4A1-S) пікнув із Jungle, поки ти тримав приціл на CT.',
          x: -840,
          y: -1480,
        },
        {
          id: 'deep-9',
          roundNumber: 15,
          timeSeconds: 47.6,
          category: 'Reloading',
          severity: 'high',
          title: 'Смерть під час перезарядки (AK-47)',
          details: 'Почав перезаряджатися на міді без укриття після першого кілу з 14 патронами в магазині.',
          x: -540,
          y: -1820,
        },
        {
          id: 'deep-10',
          roundNumber: 15,
          timeSeconds: 50.8,
          category: 'GreedyOverpeek',
          severity: 'high',
          title: 'Жадібний перепік (+1.8с після фрагу)',
          details: 'Зробив фраг по vortex, але вийшов на повторний пік у перевазі 4v2 і загинув через 1.8с.',
          x: -540,
          y: -1820,
        },
        {
          id: 'deep-11',
          roundNumber: 15,
          timeSeconds: 52.4,
          category: 'LostFirstShotDuel',
          severity: 'high',
          title: 'Програна дуель: наніс 78 HP',
          details: 'Наніс 78 HP по froz1k (6 пострілів), але втратив контроль спрею на середній дистанції.',
          x: -660,
          y: -1940,
        },
      ],
      trainingPlan: [
        'Контроль спрею та доведення (3 програних перестрілки, де ти стріляв першим): 15 хв на Recoil Master (AK-47 / M4) + Deathmatch із фокусом на перші 5–7 куль.',
        'Мінімапа та таймінги флангів (2 смерті у спину >100°): перевіряй радар після кожного контакту й не відвертайся від відкритого кута без інфи від команди.',
        'Дисципліна «1 фраг і відхід» (2 жадібних перепіки <3с): після першого кілу за CT або в перевазі одразу міняй кут або відкочуйся під розмін.',
        'Варіативність позицій (1 «прочитана» зона з 3+ смертями за CT): чергуй 2–3 різні точки на A (оф-енгл Stairs, пасивний Ticket, агресія під флешку).',
      ],
    },
  },
  teamAnalysis: {
    untradedDeathsNearTeammate: 3,
    teamFlashedCount: 3,
    teamFlashedTotalSeconds: 5.4,
    diedWhileTeamFlashedCount: 1,
    thrownAdvantageRoundsCount: 2,
    teamDamageReceived: 48,
    teamKillsReceived: 0,
    teamIncidents: [
      {
        id: 'ti-1',
        category: 'UntradedDeath',
        severity: 'high',
        roundNumber: 1,
        timeSeconds: 24.5,
        title: 'Нерозміняна смерть поруч із тіммейтом',
        description: 'Тіммейт m1rage_igl був за ~410 юнітів на A Stairs, але не розміняв ворога протягом 4.5с.',
      },
      {
        id: 'ti-2',
        category: 'TeamFlash',
        severity: 'high',
        roundNumber: 5,
        timeSeconds: 21.4,
        title: 'Тіммейт засліпив перед смертю',
        description: 'LurkerUA засліпив тебе флешкою на 2.3с перед пушем, і ворог миттєво забрав фраг.',
      },
      {
        id: 'ti-3',
        category: 'ThrownAdvantage',
        severity: 'high',
        roundNumber: 15,
        timeSeconds: 28.0,
        title: 'Злитий раунд із перевагою (5v3)',
        description: 'Команда мала перевагу 5v3 після твого Open Kill, але програла ретейк поодинці.',
      },
      {
        id: 'ti-4',
        category: 'TeamDamage',
        severity: 'medium',
        roundNumber: 15,
        timeSeconds: 43.2,
        title: 'Френдлі-фаєр від тіммейта (-34 HP)',
        description: 'anchorB зачепив тебе HE-гранатою під час заходу на A.',
      },
    ],
  },
  matchVerdict: {
    personalImprovements: [
      'Забагато ранніх «сухих» смертей до 25с (3 рази) — виходь на перші дуелі під флешку або смок.',
      'Таймінг рук підвів: 1 смерть із гранатою в руках і 1 — під час перезарядки.',
      'Ти помер із невикористаними гранатами на $2,300 (9 шт.) — активніше витрачай utility.',
    ],
    teamShortcomings: [
      'Команда не розміняла тебе 3 рази, хоча живий тіммейт був у межах 750 юнітів.',
      'Злито 2 раунди із чисельною перевагою (5v3 / 4v2) — команді бракує дисципліни в пост-пленті.',
      'Тіммейти засліпили тебе 3 рази на 5.4с (1 раз призвів до смерті) та завдали 48 HP френдлі-фаєру.',
    ],
  },
};

function interpolateTrack(track, time) {
  if (time <= track[0].t) return track[0];
  const last = track[track.length - 1];
  if (time >= last.t) return last;
  for (let i = 0; i < track.length - 1; i++) {
    const a = track[i];
    const b = track[i + 1];
    if (time >= a.t && time <= b.t) {
      const ratio = (time - a.t) / Math.max(0.001, b.t - a.t);
      let dYaw = ((b.yaw - a.yaw + 540) % 360) - 180;
      const az = a.z ?? -160;
      const bz = b.z ?? -160;
      return {
        x: Math.round(a.x + (b.x - a.x) * ratio),
        y: Math.round(a.y + (b.y - a.y) * ratio),
        z: Math.round(az + (bz - az) * ratio),
        yaw: Math.round((a.yaw + dYaw * ratio) * 10) / 10,
        hp: ratio < 0.5 ? a.hp : b.hp,
        weapon: ratio < 0.5 ? a.weapon : b.weapon,
        flashed: Boolean(a.flashed && ratio < 0.8),
      };
    }
  }
  return last;
}

function generateFrames(duration, actorConfigs, bombOptions = null) {
  const frames = [];
  const plantTime = bombOptions?.plantTimeSeconds ?? null;
  const carrierSteamId = bombOptions?.carrierSteamId ?? null;
  const carrierDeath = bombOptions?.carrierDeathTime ?? null;
  const dropPos = bombOptions?.droppedPos ?? null;

  for (let t = 0; t <= duration + 0.001; t = Math.round((t + 0.25) * 100) / 100) {
    const players = [];
    const isPlanted = plantTime != null && t >= plantTime;

    for (const actor of actorConfigs) {
      if (actor.deathTime != null && t >= actor.deathTime) continue;
      const state = interpolateTrack(actor.track, t);
      const hasBomb = !isPlanted && carrierSteamId != null && actor.steamId === carrierSteamId;
      players.push({
        steamId: actor.steamId,
        name: actor.name,
        team: actor.team,
        x: state.x,
        y: state.y,
        z: state.z ?? -160,
        yaw: state.yaw,
        hp: state.hp,
        isAlive: true,
        activeWeapon: state.weapon,
        isFlashed: state.flashed,
        hasBomb,
      });
    }

    let droppedBombX = null;
    let droppedBombY = null;
    let droppedBombZ = null;
    if (!isPlanted && carrierDeath != null && t >= carrierDeath && dropPos) {
      droppedBombX = dropPos.x;
      droppedBombY = dropPos.y;
      droppedBombZ = dropPos.z ?? -168;
    }

    frames.push({ timeSeconds: t, droppedBombX, droppedBombY, droppedBombZ, players });
  }
  return frames;
}

function buildMockMirageReplays() {
  const ct = MOCK_DEMO_PLAYERS.slice(0, 5);
  const t = MOCK_DEMO_PLAYERS.slice(5, 10);

  // Round 1: CT Pistol Hold on A Site (PulseRifler 2K USP-S + Smoke & Flash)
  const r1Duration = 36;
  const r1Actors = [
    { ...ct[0], deathTime: null, track: [
      { t: 0, x: -1650, y: -1880, yaw: 15, hp: 100, weapon: 'USP-S' },
      { t: 6, x: -1120, y: -1820, yaw: 18, hp: 100, weapon: 'USP-S' },
      { t: 14, x: -940, y: -1860, yaw: 24, hp: 100, weapon: 'USP-S' },
      { t: 22, x: -720, y: -1760, yaw: -18, hp: 82, weapon: 'USP-S' },
      { t: 36, x: -560, y: -1860, yaw: 10, hp: 82, weapon: 'USP-S' },
    ]},
    { ...ct[1], deathTime: 24.5, track: [
      { t: 0, x: -1610, y: -1760, yaw: 35, hp: 100, weapon: 'USP-S' },
      { t: 8, x: -820, y: -1350, yaw: 25, hp: 100, weapon: 'USP-S' },
      { t: 18, x: -740, y: -1460, yaw: -12, hp: 56, weapon: 'USP-S', flashed: true },
      { t: 24.5, x: -690, y: -1580, yaw: -25, hp: 20, weapon: 'USP-S' },
    ]},
    { ...ct[2], deathTime: null, track: [
      { t: 0, x: -1700, y: -1680, yaw: 65, hp: 100, weapon: 'USP-S' },
      { t: 9, x: -1120, y: -820, yaw: 5, hp: 100, weapon: 'USP-S' },
      { t: 21, x: -1020, y: -1280, yaw: -35, hp: 100, weapon: 'USP-S' },
      { t: 36, x: -780, y: -1640, yaw: 5, hp: 100, weapon: 'USP-S' },
    ]},
    { ...ct[3], deathTime: null, track: [
      { t: 0, x: -1760, y: -1540, yaw: 90, hp: 100, weapon: 'USP-S' },
      { t: 10, x: -1220, y: -120, yaw: 12, hp: 100, weapon: 'USP-S' },
      { t: 24, x: -960, y: -980, yaw: -50, hp: 100, weapon: 'USP-S' },
      { t: 36, x: -860, y: -1480, yaw: -20, hp: 100, weapon: 'USP-S' },
    ]},
    { ...ct[4], deathTime: null, track: [
      { t: 0, x: -1820, y: -1420, yaw: 95, hp: 100, weapon: 'USP-S' },
      { t: 11, x: -2050, y: 360, yaw: 15, hp: 100, weapon: 'USP-S' },
      { t: 25, x: -1920, y: -560, yaw: -75, hp: 100, weapon: 'USP-S' },
      { t: 36, x: -1420, y: -1760, yaw: 10, hp: 100, weapon: 'USP-S' },
    ]},
    { ...t[0], deathTime: 16.4, track: [
      { t: 0, x: 1200, y: -320, yaw: -140, hp: 100, weapon: 'Glock-18' },
      { t: 8, x: 460, y: -1240, yaw: -155, hp: 100, weapon: 'Glock-18' },
      { t: 14, x: 60, y: -1420, yaw: -165, hp: 100, weapon: 'Glock-18', flashed: true },
      { t: 16.4, x: -120, y: -1460, yaw: -170, hp: 100, weapon: 'Glock-18' },
    ]},
    { ...t[1], deathTime: 29.8, track: [
      { t: 0, x: 1160, y: -420, yaw: -135, hp: 100, weapon: 'Glock-18' },
      { t: 10, x: 620, y: -1880, yaw: -170, hp: 100, weapon: 'Glock-18' },
      { t: 22, x: 340, y: -2040, yaw: -175, hp: 100, weapon: 'Glock-18' },
      { t: 29.8, x: 180, y: -2060, yaw: 165, hp: 100, weapon: 'Glock-18' },
    ]},
    { ...t[2], deathTime: 26.2, track: [
      { t: 0, x: 1120, y: -240, yaw: -145, hp: 100, weapon: 'Glock-18' },
      { t: 11, x: 240, y: -1380, yaw: -165, hp: 100, weapon: 'Glock-18' },
      { t: 20, x: -240, y: -1540, yaw: -150, hp: 100, weapon: 'Glock-18' },
      { t: 26.2, x: -420, y: -1680, yaw: -165, hp: 45, weapon: 'Glock-18' },
    ]},
    { ...t[3], deathTime: 32.0, track: [
      { t: 0, x: 1240, y: -180, yaw: -155, hp: 100, weapon: 'Glock-18' },
      { t: 12, x: -140, y: -620, yaw: -145, hp: 100, weapon: 'Glock-18' },
      { t: 24, x: -580, y: -1120, yaw: -120, hp: 100, weapon: 'Glock-18' },
      { t: 32.0, x: -720, y: -1420, yaw: -135, hp: 38, weapon: 'Glock-18' },
    ]},
    { ...t[4], deathTime: 34.4, track: [
      { t: 0, x: 1100, y: -380, yaw: -140, hp: 100, weapon: 'Glock-18' },
      { t: 14, x: 180, y: -1480, yaw: -170, hp: 100, weapon: 'Glock-18' },
      { t: 28, x: -340, y: -1940, yaw: 170, hp: 100, weapon: 'Glock-18' },
      { t: 34.4, x: -480, y: -1980, yaw: 165, hp: 24, weapon: 'Glock-18' },
    ]},
  ];

  // Round 5: CT M4A1-S Full Buy A Hold with Smoke, Molotov, HE & Flash
  const r5Duration = 58;
  const r5Actors = [
    { ...ct[0], deathTime: null, track: [
      { t: 0, x: -1650, y: -1860, yaw: 20, hp: 100, weapon: 'M4A1-S' },
      { t: 10, x: -820, y: -1380, yaw: -12, hp: 100, weapon: 'M4A1-S' },
      { t: 26, x: -740, y: -1360, yaw: -18, hp: 100, weapon: 'M4A1-S' },
      { t: 40, x: -610, y: -1680, yaw: -35, hp: 78, weapon: 'M4A1-S' },
      { t: 58, x: -540, y: -1820, yaw: -22, hp: 78, weapon: 'M4A1-S' },
    ]},
    { ...ct[1], deathTime: 36.2, track: [
      { t: 0, x: -1580, y: -1780, yaw: 12, hp: 100, weapon: 'M4A4' },
      { t: 12, x: -1160, y: -1820, yaw: 14, hp: 100, weapon: 'M4A4' },
      { t: 28, x: -940, y: -1940, yaw: 18, hp: 62, weapon: 'M4A4' },
      { t: 36.2, x: -860, y: -1960, yaw: 22, hp: 15, weapon: 'M4A4' },
    ]},
    { ...ct[2], deathTime: null, track: [
      { t: 0, x: -1680, y: -1650, yaw: 65, hp: 100, weapon: 'AWP' },
      { t: 9, x: -1140, y: -840, yaw: 4, hp: 100, weapon: 'AWP' },
      { t: 32, x: -1080, y: -1440, yaw: -25, hp: 100, weapon: 'AWP' },
      { t: 58, x: -1020, y: -1660, yaw: -12, hp: 100, weapon: 'AWP' },
    ]},
    { ...ct[3], deathTime: null, track: [
      { t: 0, x: -1750, y: -1520, yaw: 85, hp: 100, weapon: 'M4A1-S' },
      { t: 12, x: -1180, y: -140, yaw: 8, hp: 100, weapon: 'M4A1-S' },
      { t: 35, x: -820, y: -960, yaw: -65, hp: 100, weapon: 'M4A1-S' },
      { t: 58, x: -640, y: -1420, yaw: -45, hp: 100, weapon: 'M4A1-S' },
    ]},
    { ...ct[4], deathTime: null, track: [
      { t: 0, x: -1810, y: -1400, yaw: 92, hp: 100, weapon: 'MP9' },
      { t: 14, x: -2060, y: 420, yaw: 12, hp: 100, weapon: 'MP9' },
      { t: 40, x: -1960, y: -480, yaw: -80, hp: 100, weapon: 'MP9' },
      { t: 58, x: -1480, y: -1780, yaw: 8, hp: 100, weapon: 'MP9' },
    ]},
    { ...t[0], deathTime: 39.4, track: [
      { t: 0, x: 1180, y: -310, yaw: -145, hp: 100, weapon: 'AK-47' },
      { t: 14, x: 240, y: -680, yaw: 175, hp: 100, weapon: 'AK-47' },
      { t: 30, x: -180, y: -1220, yaw: -140, hp: 72, weapon: 'AK-47' },
      { t: 39.4, x: -460, y: -1580, yaw: -155, hp: 28, weapon: 'AK-47' },
    ]},
    { ...t[1], deathTime: 54.0, track: [
      { t: 0, x: 1140, y: -410, yaw: -135, hp: 100, weapon: 'AK-47' },
      { t: 18, x: 480, y: -2020, yaw: 178, hp: 100, weapon: 'AK-47' },
      { t: 42, x: 140, y: -2100, yaw: 172, hp: 84, weapon: 'AK-47' },
      { t: 54.0, x: -190, y: -2140, yaw: 150, hp: 42, weapon: 'AK-47' },
    ]},
    { ...t[2], deathTime: 46.1, track: [
      { t: 0, x: 1120, y: -260, yaw: -150, hp: 100, weapon: 'AK-47' },
      { t: 16, x: 320, y: -1420, yaw: -168, hp: 64, weapon: 'AK-47' },
      { t: 34, x: -210, y: -1640, yaw: -158, hp: 52, weapon: 'AK-47' },
      { t: 46.1, x: -480, y: -1880, yaw: -170, hp: 22, weapon: 'AK-47' },
    ]},
    { ...t[3], deathTime: 28.4, track: [
      { t: 0, x: 1220, y: -360, yaw: -140, hp: 100, weapon: 'AK-47' },
      { t: 12, x: 420, y: -1360, yaw: -165, hp: 100, weapon: 'AK-47' },
      { t: 24, x: 80, y: -1460, yaw: -172, hp: 58, weapon: 'AK-47', flashed: true },
      { t: 28.4, x: -150, y: -1480, yaw: -175, hp: 58, weapon: 'AK-47' },
    ]},
    { ...t[4], deathTime: 49.5, track: [
      { t: 0, x: 1080, y: -220, yaw: -160, hp: 100, weapon: 'AWP' },
      { t: 15, x: 260, y: -640, yaw: 178, hp: 100, weapon: 'AWP' },
      { t: 38, x: -240, y: -880, yaw: -125, hp: 100, weapon: 'AWP' },
      { t: 49.5, x: -460, y: -1280, yaw: -135, hp: 100, weapon: 'AWP' },
    ]},
  ];

  // Round 15: T Side Mid-to-A Execute (Window Smoke, Jungle Smoke, A Ramp Flash + 2K)
  const r15Duration = 60;
  const r15Actors = [
    { ...ct[0], team: 'T', deathTime: null, track: [
      { t: 0, x: 1200, y: -320, yaw: 175, hp: 100, weapon: 'AK-47' },
      { t: 10, x: 380, y: -660, yaw: 178, hp: 100, weapon: 'AK-47' },
      { t: 20, x: 210, y: -690, yaw: 176, hp: 100, weapon: 'AK-47' },
      { t: 38, x: 380, y: -1760, yaw: -160, hp: 100, weapon: 'AK-47' },
      { t: 54, x: 160, y: -2060, yaw: 172, hp: 74, weapon: 'AK-47' },
      { t: 60, x: -240, y: -1980, yaw: 165, hp: 74, weapon: 'AK-47' },
    ]},
    { ...ct[1], team: 'T', deathTime: 44.2, track: [
      { t: 0, x: 1160, y: -400, yaw: -145, hp: 100, weapon: 'AK-47' },
      { t: 16, x: -280, y: -740, yaw: -135, hp: 100, weapon: 'AK-47' },
      { t: 34, x: -780, y: -1240, yaw: -115, hp: 64, weapon: 'AK-47' },
      { t: 44.2, x: -840, y: -1480, yaw: -140, hp: 18, weapon: 'AK-47' },
    ]},
    { ...ct[2], team: 'T', deathTime: null, track: [
      { t: 0, x: 1120, y: -240, yaw: 175, hp: 100, weapon: 'AWP' },
      { t: 14, x: 140, y: -640, yaw: 175, hp: 100, weapon: 'AWP' },
      { t: 36, x: -160, y: -1420, yaw: -165, hp: 100, weapon: 'AWP' },
      { t: 60, x: -380, y: -1720, yaw: -170, hp: 100, weapon: 'AWP' },
    ]},
    { ...ct[3], team: 'T', deathTime: null, track: [
      { t: 0, x: 1220, y: -180, yaw: 145, hp: 100, weapon: 'AK-47' },
      { t: 18, x: -420, y: 680, yaw: 178, hp: 100, weapon: 'AK-47' },
      { t: 40, x: -960, y: -160, yaw: -95, hp: 100, weapon: 'AK-47' },
      { t: 60, x: -860, y: -1180, yaw: -105, hp: 100, weapon: 'AK-47' },
    ]},
    { ...ct[4], team: 'T', deathTime: 50.8, track: [
      { t: 0, x: 1100, y: -360, yaw: -145, hp: 100, weapon: 'Galil AR' },
      { t: 22, x: 180, y: -1440, yaw: -168, hp: 100, weapon: 'Galil AR' },
      { t: 42, x: -360, y: -1660, yaw: -160, hp: 50, weapon: 'Galil AR' },
      { t: 50.8, x: -540, y: -1820, yaw: 175, hp: 12, weapon: 'Galil AR' },
    ]},
    { ...t[0], team: 'CT', deathTime: 47.0, track: [
      { t: 0, x: -1640, y: -1860, yaw: 20, hp: 100, weapon: 'M4A4' },
      { t: 14, x: -820, y: -1380, yaw: -5, hp: 100, weapon: 'M4A4' },
      { t: 36, x: -960, y: -1580, yaw: 15, hp: 70, weapon: 'M4A4' },
      { t: 47.0, x: -1040, y: -1760, yaw: 10, hp: 30, weapon: 'M4A4' },
    ]},
    { ...t[1], team: 'CT', deathTime: 56.2, track: [
      { t: 0, x: -1580, y: -1760, yaw: 15, hp: 100, weapon: 'M4A1-S' },
      { t: 14, x: -580, y: -1960, yaw: 25, hp: 100, weapon: 'M4A1-S' },
      { t: 46, x: -660, y: -1940, yaw: 10, hp: 62, weapon: 'M4A1-S', flashed: true },
      { t: 56.2, x: -660, y: -1940, yaw: 5, hp: 62, weapon: 'M4A1-S' },
    ]},
    { ...t[2], team: 'CT', deathTime: 52.4, track: [
      { t: 0, x: -1720, y: -1540, yaw: 85, hp: 100, weapon: 'M4A1-S' },
      { t: 14, x: -1160, y: -180, yaw: 10, hp: 100, weapon: 'M4A1-S' },
      { t: 38, x: -1340, y: -1560, yaw: -15, hp: 100, weapon: 'M4A1-S' },
      { t: 52.4, x: -1180, y: -1840, yaw: 5, hp: 44, weapon: 'M4A1-S' },
    ]},
    { ...t[3], team: 'CT', deathTime: 58.1, track: [
      { t: 0, x: -1800, y: -1420, yaw: 92, hp: 100, weapon: 'M4A4' },
      { t: 14, x: -2060, y: 400, yaw: 15, hp: 100, weapon: 'M4A4' },
      { t: 42, x: -1820, y: -1240, yaw: -65, hp: 100, weapon: 'M4A4' },
      { t: 58.1, x: -1380, y: -1860, yaw: 8, hp: 32, weapon: 'M4A4' },
    ]},
    { ...t[4], team: 'CT', deathTime: 20.5, track: [
      { t: 0, x: -1680, y: -1680, yaw: 60, hp: 100, weapon: 'AWP' },
      { t: 10, x: -1120, y: -810, yaw: 2, hp: 100, weapon: 'AWP' },
      { t: 18, x: -1120, y: -810, yaw: 0, hp: 100, weapon: 'AWP', flashed: true },
      { t: 20.5, x: -1120, y: -810, yaw: 0, hp: 100, weapon: 'AWP' },
    ]},
  ];

  return [
    {
      roundNumber: 1,
      durationSeconds: r1Duration,
      playerSide: 'CT',
      result: 'Win',
      winnerSide: 'CT',
      buyType: 'Pistol',
      enemyBuyType: 'Pistol',
      teamEquipmentValue: 4100,
      enemyEquipmentValue: 4200,
      bombState: null,
      frames: generateFrames(r1Duration, r1Actors, {
        carrierSteamId: t[4].steamId,
        carrierDeathTime: 34.4,
        droppedPos: { x: -480, y: -1980 },
      }),
      grenades: [
        {
          id: 'r1-g1',
          type: 'Smoke',
          x: -210,
          y: -1470,
          throwTimeSeconds: 6.4,
          detonateTimeSeconds: 8.5,
          endTimeSeconds: 28.5,
          startSeconds: 8.5,
          endSeconds: 28.5,
          throwerSteamId: ct[0].steamId,
          throwerName: ct[0].name,
          throwerTeam: 'CT',
          isTargetPlayer: true,
          damage: 0,
          flashedEnemies: [],
          bounces: [{ x: -420, y: -1560 }],
          trajectory: [
            { timeSeconds: 6.4, x: -1100, y: -1815 },
            { timeSeconds: 6.9, x: -870, y: -1725 },
            { timeSeconds: 7.4, x: -640, y: -1640 },
            { timeSeconds: 7.8, x: -420, y: -1560 },
            { timeSeconds: 8.15, x: -305, y: -1505 },
            { timeSeconds: 8.5, x: -210, y: -1470 },
          ],
        },
        {
          id: 'r1-g2',
          type: 'Flash',
          x: -160,
          y: -1520,
          throwTimeSeconds: 12.8,
          detonateTimeSeconds: 14.2,
          endTimeSeconds: 15.7,
          startSeconds: 14.2,
          endSeconds: 15.7,
          throwerSteamId: ct[0].steamId,
          throwerName: ct[0].name,
          throwerTeam: 'CT',
          isTargetPlayer: true,
          damage: 0,
          flashedEnemies: [{ steamId: t[0].steamId, name: t[0].name, duration: 2.35 }],
          bounces: [{ x: -490, y: -1675 }],
          trajectory: [
            { timeSeconds: 12.8, x: -940, y: -1850 },
            { timeSeconds: 13.2, x: -720, y: -1760 },
            { timeSeconds: 13.6, x: -490, y: -1675 },
            { timeSeconds: 13.9, x: -315, y: -1590 },
            { timeSeconds: 14.2, x: -160, y: -1520 },
          ],
        },
        {
          id: 'r1-g3',
          type: 'Flash',
          x: -690,
          y: -1520,
          throwTimeSeconds: 16.0,
          detonateTimeSeconds: 17.5,
          endTimeSeconds: 19.0,
          startSeconds: 17.5,
          endSeconds: 19.0,
          throwerSteamId: t[2].steamId,
          throwerName: t[2].name,
          throwerTeam: 'T',
          isTargetPlayer: false,
          damage: 0,
          flashedEnemies: [{ steamId: ct[1].steamId, name: ct[1].name, duration: 1.9 }],
          bounces: [],
          trajectory: [
            { timeSeconds: 16.0, x: -50, y: -1460 },
            { timeSeconds: 16.5, x: -260, y: -1485 },
            { timeSeconds: 17.0, x: -480, y: -1505 },
            { timeSeconds: 17.5, x: -690, y: -1520 },
          ],
        },
      ],
      kills: [
        { timeSeconds: 16.4, attackerSteamId: ct[0].steamId, attackerName: ct[0].name, attackerTeam: 'CT', attackerX: -940, attackerY: -1860, victimSteamId: t[0].steamId, victimName: t[0].name, victimTeam: 'T', victimX: -120, victimY: -1460, weapon: 'USP-S', isHeadshot: true, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 24.5, attackerSteamId: t[2].steamId, attackerName: t[2].name, attackerTeam: 'T', attackerX: -390, attackerY: -1640, victimSteamId: ct[1].steamId, victimName: ct[1].name, victimTeam: 'CT', victimX: -690, victimY: -1580, weapon: 'Glock-18', isHeadshot: false, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 26.2, attackerSteamId: ct[2].steamId, attackerName: ct[2].name, attackerTeam: 'CT', attackerX: -980, attackerY: -1380, victimSteamId: t[2].steamId, victimName: t[2].name, victimTeam: 'T', victimX: -420, victimY: -1680, weapon: 'USP-S', isHeadshot: true, isTrade: true, isFlashAssisted: false },
        { timeSeconds: 29.8, attackerSteamId: ct[0].steamId, attackerName: ct[0].name, attackerTeam: 'CT', attackerX: -720, attackerY: -1760, victimSteamId: t[1].steamId, victimName: t[1].name, victimTeam: 'T', victimX: 180, victimY: -2060, weapon: 'USP-S', isHeadshot: true, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 32.0, attackerSteamId: ct[3].steamId, attackerName: ct[3].name, attackerTeam: 'CT', attackerX: -910, attackerY: -1280, victimSteamId: t[3].steamId, victimName: t[3].name, victimTeam: 'T', victimX: -720, victimY: -1420, weapon: 'USP-S', isHeadshot: false, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 34.4, attackerSteamId: ct[2].steamId, attackerName: ct[2].name, attackerTeam: 'CT', attackerX: -820, attackerY: -1620, victimSteamId: t[4].steamId, victimName: t[4].name, victimTeam: 'T', victimX: -480, victimY: -1980, weapon: 'USP-S', isHeadshot: true, isTrade: false, isFlashAssisted: false },
      ],
      blindEvents: [
        {
          victimSteamId: t[0].steamId,
          startTimeSeconds: 14.2,
          durationSeconds: 2.85,
          fullBlindDurationSeconds: 1.45,
          effectiveDurationSeconds: 2.25,
          isHalfFlash: false,
        },
        {
          victimSteamId: t[1].steamId,
          startTimeSeconds: 14.2,
          durationSeconds: 1.25,
          fullBlindDurationSeconds: 0,
          effectiveDurationSeconds: 0.75,
          isHalfFlash: true,
        },
        {
          victimSteamId: ct[1].steamId,
          startTimeSeconds: 17.5,
          durationSeconds: 2.3,
          fullBlindDurationSeconds: 0.9,
          effectiveDurationSeconds: 1.7,
          isHalfFlash: false,
        },
      ],
    },
    {
      roundNumber: 5,
      durationSeconds: 62,
      playerSide: 'CT',
      result: 'Win',
      winnerSide: 'CT',
      buyType: 'FullBuy',
      enemyBuyType: 'FullBuy',
      teamEquipmentValue: 26400,
      enemyEquipmentValue: 24800,
      bombState: {
        plantTimeSeconds: 36.5,
        plantX: -480,
        plantY: -1880,
        site: 'A',
        planterSteamId: t[2].steamId,
        planterName: t[2].name,
        explodeTimeSeconds: null,
        defusedTimeSeconds: 60.0,
        defuseAttempts: [
          {
            startTimeSeconds: 47.0,
            endTimeSeconds: 49.0,
            durationSeconds: 5.0,
            defuserSteamId: ct[0].steamId,
            defuserName: ct[0].name,
            hasKit: true,
            success: false,
          },
          {
            startTimeSeconds: 55.0,
            endTimeSeconds: 60.0,
            durationSeconds: 5.0,
            defuserSteamId: ct[0].steamId,
            defuserName: ct[0].name,
            hasKit: true,
            success: true,
          },
        ],
      },
      frames: generateFrames(62, r5Actors, {
        carrierSteamId: t[2].steamId,
        plantTimeSeconds: 36.5,
      }),
      grenades: [
        {
          id: 'r5-g1',
          type: 'Molotov',
          x: -110,
          y: -1460,
          throwTimeSeconds: 9.6,
          detonateTimeSeconds: 11.2,
          endTimeSeconds: 18.2,
          startSeconds: 11.2,
          endSeconds: 18.2,
          throwerSteamId: ct[0].steamId,
          throwerName: ct[0].name,
          throwerTeam: 'CT',
          isTargetPlayer: true,
          damage: 42,
          flashedEnemies: [],
          bounces: [{ x: -340, y: -1430 }],
          trajectory: [
            { timeSeconds: 9.6, x: -820, y: -1385 },
            { timeSeconds: 10.0, x: -655, y: -1400 },
            { timeSeconds: 10.4, x: -490, y: -1418 },
            { timeSeconds: 10.75, x: -340, y: -1430 },
            { timeSeconds: 11.2, x: -110, y: -1460 },
          ],
        },
        {
          id: 'r5-g2',
          type: 'HE',
          x: 60,
          y: -1440,
          throwTimeSeconds: 14.0,
          detonateTimeSeconds: 15.6,
          endTimeSeconds: 16.6,
          startSeconds: 15.6,
          endSeconds: 16.6,
          throwerSteamId: ct[0].steamId,
          throwerName: ct[0].name,
          throwerTeam: 'CT',
          isTargetPlayer: true,
          damage: 54,
          flashedEnemies: [],
          bounces: [{ x: -165, y: -1425 }],
          trajectory: [
            { timeSeconds: 14.0, x: -790, y: -1375 },
            { timeSeconds: 14.4, x: -570, y: -1390 },
            { timeSeconds: 14.8, x: -360, y: -1410 },
            { timeSeconds: 15.15, x: -165, y: -1425 },
            { timeSeconds: 15.6, x: 60, y: -1440 },
          ],
        },
        {
          id: 'r5-g3',
          type: 'Smoke',
          x: -740,
          y: -1480,
          throwTimeSeconds: 18.2,
          detonateTimeSeconds: 21.0,
          endTimeSeconds: 41.0,
          startSeconds: 21.0,
          endSeconds: 41.0,
          throwerSteamId: t[0].steamId,
          throwerName: t[0].name,
          throwerTeam: 'T',
          isTargetPlayer: false,
          damage: 0,
          flashedEnemies: [],
          bounces: [
            { x: -540, y: -1385 },
            { x: -670, y: -1455 },
          ],
          trajectory: [
            { timeSeconds: 18.2, x: 160, y: -920 },
            { timeSeconds: 18.8, x: -60, y: -1080 },
            { timeSeconds: 19.4, x: -300, y: -1240 },
            { timeSeconds: 20.0, x: -540, y: -1385 },
            { timeSeconds: 20.5, x: -670, y: -1455 },
            { timeSeconds: 21.0, x: -740, y: -1480 },
          ],
        },
        {
          id: 'r5-g4',
          type: 'Flash',
          x: -220,
          y: -1480,
          throwTimeSeconds: 25.4,
          detonateTimeSeconds: 26.8,
          endTimeSeconds: 28.3,
          startSeconds: 26.8,
          endSeconds: 28.3,
          throwerSteamId: ct[0].steamId,
          throwerName: ct[0].name,
          throwerTeam: 'CT',
          isTargetPlayer: true,
          damage: 0,
          flashedEnemies: [
            { steamId: t[3].steamId, name: t[3].name, duration: 2.8 },
            { steamId: t[2].steamId, name: t[2].name, duration: 1.45 },
          ],
          bounces: [{ x: -460, y: -1420 }],
          trajectory: [
            { timeSeconds: 25.4, x: -740, y: -1360 },
            { timeSeconds: 25.85, x: -595, y: -1392 },
            { timeSeconds: 26.2, x: -460, y: -1420 },
            { timeSeconds: 26.5, x: -335, y: -1455 },
            { timeSeconds: 26.8, x: -220, y: -1480 },
          ],
        },
      ],
      kills: [
        { timeSeconds: 28.4, attackerSteamId: ct[0].steamId, attackerName: ct[0].name, attackerTeam: 'CT', attackerX: -740, attackerY: -1360, victimSteamId: t[3].steamId, victimName: t[3].name, victimTeam: 'T', victimX: -150, victimY: -1480, weapon: 'M4A1-S', isHeadshot: true, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 36.2, attackerSteamId: t[0].steamId, attackerName: t[0].name, attackerTeam: 'T', attackerX: -390, attackerY: -1520, victimSteamId: ct[1].steamId, victimName: ct[1].name, victimTeam: 'CT', victimX: -860, victimY: -1960, weapon: 'AK-47', isHeadshot: true, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 39.4, attackerSteamId: ct[2].steamId, attackerName: ct[2].name, attackerTeam: 'CT', attackerX: -1060, attackerY: -1520, victimSteamId: t[0].steamId, victimName: t[0].name, victimTeam: 'T', victimX: -460, victimY: -1580, weapon: 'AWP', isHeadshot: false, isTrade: true, isFlashAssisted: false },
        { timeSeconds: 46.1, attackerSteamId: ct[2].steamId, attackerName: ct[2].name, attackerTeam: 'CT', attackerX: -1040, attackerY: -1620, victimSteamId: t[2].steamId, victimName: t[2].name, victimTeam: 'T', victimX: -480, victimY: -1880, weapon: 'AWP', isHeadshot: false, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 49.5, attackerSteamId: ct[3].steamId, attackerName: ct[3].name, attackerTeam: 'CT', attackerX: -720, attackerY: -1240, victimSteamId: t[4].steamId, victimName: t[4].name, victimTeam: 'T', victimX: -460, victimY: -1280, weapon: 'M4A1-S', isHeadshot: true, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 54.0, attackerSteamId: ct[0].steamId, attackerName: ct[0].name, attackerTeam: 'CT', attackerX: -540, attackerY: -1820, victimSteamId: t[1].steamId, victimName: t[1].name, victimTeam: 'T', victimX: -190, victimY: -2140, weapon: 'M4A1-S', isHeadshot: false, isTrade: false, isFlashAssisted: false },
      ],
      blindEvents: [
        {
          victimSteamId: t[3].steamId,
          startTimeSeconds: 26.8,
          durationSeconds: 3.1,
          fullBlindDurationSeconds: 1.7,
          effectiveDurationSeconds: 2.5,
          isHalfFlash: false,
        },
        {
          victimSteamId: t[2].steamId,
          startTimeSeconds: 26.8,
          durationSeconds: 1.4,
          fullBlindDurationSeconds: 0.05,
          effectiveDurationSeconds: 0.84,
          isHalfFlash: true,
        },
      ],
    },
    {
      roundNumber: 7,
      durationSeconds: 74,
      playerSide: 'CT',
      result: 'Win',
      winnerSide: 'CT',
      buyType: 'Force',
      enemyBuyType: 'FullBuy',
      teamEquipmentValue: 15800,
      enemyEquipmentValue: 23600,
      bombState: {
        plantTimeSeconds: 49.0,
        plantX: -520,
        plantY: -1860,
        site: 'A',
        planterSteamId: t[1].steamId,
        planterName: t[1].name,
        explodeTimeSeconds: null,
        defusedTimeSeconds: 72.0,
        defuseAttempts: [
          {
            startTimeSeconds: 67.0,
            endTimeSeconds: 72.0,
            durationSeconds: 5.0,
            defuserSteamId: ct[2].steamId,
            defuserName: ct[2].name,
            hasKit: true,
            success: true,
          },
        ],
      },
      frames: generateFrames(
        74,
        [
          { ...ct[0], deathTime: 67.5, track: [
            { t: 0, x: -1650, y: -1860, yaw: 18, hp: 100, weapon: 'M4A1-S' },
            { t: 24, x: -960, y: -1580, yaw: -12, hp: 100, weapon: 'M4A1-S' },
            { t: 45, x: -780, y: -1480, yaw: -22, hp: 82, weapon: 'M4A1-S' },
            { t: 62, x: -640, y: -1690, yaw: -14, hp: 54, weapon: 'M4A1-S' },
            { t: 67.5, x: -560, y: -1780, yaw: -30, hp: 16, weapon: 'M4A1-S' },
          ]},
          { ...ct[1], deathTime: 35.0, track: [
            { t: 0, x: -1580, y: -1760, yaw: 14, hp: 100, weapon: 'FAMAS' },
            { t: 20, x: -1180, y: -1420, yaw: 5, hp: 100, weapon: 'FAMAS' },
            { t: 35.0, x: -1020, y: -1220, yaw: -10, hp: 22, weapon: 'FAMAS' },
          ]},
          { ...ct[2], deathTime: null, track: [
            { t: 0, x: -1700, y: -1660, yaw: 55, hp: 100, weapon: 'MP9' },
            { t: 30, x: -1160, y: -820, yaw: 4, hp: 100, weapon: 'MP9' },
            { t: 58, x: -920, y: -1740, yaw: 12, hp: 100, weapon: 'MP9' },
            { t: 74, x: -520, y: -1860, yaw: 0, hp: 100, weapon: 'MP9' },
          ]},
          { ...ct[3], deathTime: 55.4, track: [
            { t: 0, x: -1760, y: -1520, yaw: 85, hp: 100, weapon: 'M4A4' },
            { t: 25, x: -1240, y: -160, yaw: 10, hp: 100, weapon: 'M4A4' },
            { t: 55.4, x: -960, y: -1480, yaw: -35, hp: 20, weapon: 'M4A4' },
          ]},
          { ...ct[4], deathTime: null, track: [
            { t: 0, x: -1820, y: -1400, yaw: 92, hp: 100, weapon: 'MP9' },
            { t: 32, x: -1980, y: 320, yaw: 15, hp: 100, weapon: 'MP9' },
            { t: 66, x: -1120, y: -1780, yaw: 6, hp: 100, weapon: 'MP9' },
            { t: 74, x: -780, y: -1840, yaw: 10, hp: 100, weapon: 'MP9' },
          ]},
          { ...t[0], deathTime: 41.2, track: [
            { t: 0, x: 1180, y: -320, yaw: -145, hp: 100, weapon: 'AK-47' },
            { t: 22, x: 260, y: -1380, yaw: -165, hp: 100, weapon: 'AK-47' },
            { t: 41.2, x: -240, y: -1520, yaw: -170, hp: 44, weapon: 'AK-47' },
          ]},
          { ...t[1], deathTime: 69.2, track: [
            { t: 0, x: 1140, y: -420, yaw: -140, hp: 100, weapon: 'AK-47' },
            { t: 30, x: 180, y: -1760, yaw: -172, hp: 100, weapon: 'AK-47' },
            { t: 49, x: -520, y: -1860, yaw: 175, hp: 78, weapon: 'AK-47' },
            { t: 69.2, x: -180, y: -2060, yaw: 162, hp: 32, weapon: 'AK-47' },
          ]},
          { ...t[2], deathTime: 45.8, track: [
            { t: 0, x: 1100, y: -260, yaw: -150, hp: 100, weapon: 'AK-47' },
            { t: 28, x: -120, y: -1240, yaw: -140, hp: 100, weapon: 'AK-47' },
            { t: 45.8, x: -460, y: -1560, yaw: -155, hp: 28, weapon: 'AK-47' },
          ]},
          { ...t[3], deathTime: 62.1, track: [
            { t: 0, x: 1220, y: -360, yaw: -140, hp: 100, weapon: 'AK-47' },
            { t: 35, x: 140, y: -1960, yaw: 176, hp: 100, weapon: 'AK-47' },
            { t: 62.1, x: -280, y: -1920, yaw: 168, hp: 36, weapon: 'AK-47' },
          ]},
          { ...t[4], deathTime: 58.6, track: [
            { t: 0, x: 1080, y: -220, yaw: -155, hp: 100, weapon: 'AWP' },
            { t: 34, x: -260, y: -920, yaw: -125, hp: 100, weapon: 'AWP' },
            { t: 58.6, x: -640, y: -1360, yaw: -130, hp: 40, weapon: 'AWP' },
          ]},
        ],
        {
          carrierSteamId: t[1].steamId,
          plantTimeSeconds: 49.0,
        }
      ),
      grenades: [],
      kills: [
        { timeSeconds: 35.0, attackerSteamId: t[4].steamId, attackerName: t[4].name, attackerTeam: 'T', attackerX: -260, attackerY: -920, victimSteamId: ct[1].steamId, victimName: ct[1].name, victimTeam: 'CT', victimX: -1020, victimY: -1220, weapon: 'AWP', isHeadshot: false, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 41.2, attackerSteamId: ct[0].steamId, attackerName: ct[0].name, attackerTeam: 'CT', attackerX: -820, attackerY: -1520, victimSteamId: t[0].steamId, victimName: t[0].name, victimTeam: 'T', victimX: -240, victimY: -1520, weapon: 'M4A1-S', isHeadshot: true, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 45.8, attackerSteamId: ct[0].steamId, attackerName: ct[0].name, attackerTeam: 'CT', attackerX: -780, attackerY: -1480, victimSteamId: t[2].steamId, victimName: t[2].name, victimTeam: 'T', victimX: -460, victimY: -1560, weapon: 'M4A1-S', isHeadshot: false, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 55.4, attackerSteamId: t[4].steamId, attackerName: t[4].name, attackerTeam: 'T', attackerX: -580, attackerY: -1320, victimSteamId: ct[3].steamId, victimName: ct[3].name, victimTeam: 'CT', victimX: -960, victimY: -1480, weapon: 'AWP', isHeadshot: false, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 58.6, attackerSteamId: ct[2].steamId, attackerName: ct[2].name, attackerTeam: 'CT', attackerX: -920, attackerY: -1740, victimSteamId: t[4].steamId, victimName: t[4].name, victimTeam: 'T', victimX: -640, victimY: -1360, weapon: 'MP9', isHeadshot: true, isTrade: true, isFlashAssisted: false },
        { timeSeconds: 62.1, attackerSteamId: ct[0].steamId, attackerName: ct[0].name, attackerTeam: 'CT', attackerX: -640, attackerY: -1690, victimSteamId: t[3].steamId, victimName: t[3].name, victimTeam: 'T', victimX: -280, victimY: -1920, weapon: 'M4A1-S', isHeadshot: true, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 67.5, attackerSteamId: t[1].steamId, attackerName: t[1].name, attackerTeam: 'T', attackerX: -180, attackerY: -2060, victimSteamId: ct[0].steamId, victimName: ct[0].name, victimTeam: 'CT', victimX: -560, victimY: -1780, weapon: 'AK-47', isHeadshot: false, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 69.2, attackerSteamId: ct[4].steamId, attackerName: ct[4].name, attackerTeam: 'CT', attackerX: -920, attackerY: -1810, victimSteamId: t[1].steamId, victimName: t[1].name, victimTeam: 'T', victimX: -180, victimY: -2060, weapon: 'MP9', isHeadshot: false, isTrade: true, isFlashAssisted: false },
      ],
      blindEvents: [],
    },
    {
      roundNumber: 15,
      durationSeconds: r15Duration,
      playerSide: 'T',
      result: 'Win',
      winnerSide: 'T',
      buyType: 'Force',
      enemyBuyType: 'FullBuy',
      teamEquipmentValue: 16800,
      enemyEquipmentValue: 25100,
      bombState: {
        plantTimeSeconds: 45.5,
        plantX: -540,
        plantY: -1880,
        site: 'A',
        planterSteamId: ct[4].steamId,
        planterName: ct[4].name,
        explodeTimeSeconds: null,
        defusedTimeSeconds: null,
        defuseAttempts: [
          {
            startTimeSeconds: 54.0,
            endTimeSeconds: 58.1,
            durationSeconds: 10.0,
            defuserSteamId: t[3].steamId,
            defuserName: t[3].name,
            hasKit: false,
            success: false,
          },
        ],
      },
      frames: generateFrames(r15Duration, r15Actors, {
        carrierSteamId: ct[4].steamId,
        plantTimeSeconds: 45.5,
      }),
      grenades: [
        {
          id: 'r15-g1',
          type: 'Smoke',
          x: -1080,
          y: -810,
          throwTimeSeconds: 6.8,
          detonateTimeSeconds: 9.8,
          endTimeSeconds: 29.8,
          startSeconds: 9.8,
          endSeconds: 29.8,
          throwerSteamId: ct[1].steamId,
          throwerName: ct[1].name,
          throwerTeam: 'T',
          isTargetPlayer: false,
          damage: 0,
          flashedEnemies: [],
          bounces: [
            { x: -640, y: -670 },
            { x: -990, y: -790 },
          ],
          trajectory: [
            { timeSeconds: 6.8, x: 960, y: -420 },
            { timeSeconds: 7.4, x: 420, y: -510 },
            { timeSeconds: 8.0, x: -120, y: -595 },
            { timeSeconds: 8.6, x: -640, y: -670 },
            { timeSeconds: 9.2, x: -990, y: -790 },
            { timeSeconds: 9.8, x: -1080, y: -810 },
          ],
        },
        {
          id: 'r15-g2',
          type: 'Flash',
          x: -940,
          y: -780,
          throwTimeSeconds: 16.9,
          detonateTimeSeconds: 18.4,
          endTimeSeconds: 19.9,
          startSeconds: 18.4,
          endSeconds: 19.9,
          throwerSteamId: ct[0].steamId,
          throwerName: ct[0].name,
          throwerTeam: 'T',
          isTargetPlayer: true,
          damage: 0,
          flashedEnemies: [{ steamId: t[4].steamId, name: t[4].name, duration: 2.65 }],
          bounces: [],
          trajectory: [
            { timeSeconds: 16.9, x: 240, y: -685 },
            { timeSeconds: 17.4, x: -155, y: -718 },
            { timeSeconds: 17.9, x: -550, y: -750 },
            { timeSeconds: 18.4, x: -940, y: -780 },
          ],
        },
        {
          id: 'r15-g3',
          type: 'Smoke',
          x: -960,
          y: -1540,
          throwTimeSeconds: 34.8,
          detonateTimeSeconds: 37.5,
          endTimeSeconds: 57.5,
          startSeconds: 37.5,
          endSeconds: 57.5,
          throwerSteamId: ct[0].steamId,
          throwerName: ct[0].name,
          throwerTeam: 'T',
          isTargetPlayer: true,
          damage: 0,
          flashedEnemies: [],
          bounces: [{ x: -790, y: -1480 }],
          trajectory: [
            { timeSeconds: 34.8, x: 350, y: -1560 },
            { timeSeconds: 35.4, x: -30, y: -1530 },
            { timeSeconds: 36.1, x: -420, y: -1505 },
            { timeSeconds: 36.8, x: -790, y: -1480 },
            { timeSeconds: 37.5, x: -960, y: -1540 },
          ],
        },
        {
          id: 'r15-g4',
          type: 'Molotov',
          x: -660,
          y: -1920,
          throwTimeSeconds: 41.3,
          detonateTimeSeconds: 43.0,
          endTimeSeconds: 50.0,
          startSeconds: 43.0,
          endSeconds: 50.0,
          throwerSteamId: ct[0].steamId,
          throwerName: ct[0].name,
          throwerTeam: 'T',
          isTargetPlayer: true,
          damage: 38,
          flashedEnemies: [],
          bounces: [{ x: -410, y: -1955 }],
          trajectory: [
            { timeSeconds: 41.3, x: 320, y: -1860 },
            { timeSeconds: 41.8, x: 60, y: -1895 },
            { timeSeconds: 42.3, x: -200, y: -1930 },
            { timeSeconds: 42.65, x: -410, y: -1955 },
            { timeSeconds: 43.0, x: -660, y: -1920 },
          ],
        },
      ],
      kills: [
        { timeSeconds: 20.5, attackerSteamId: ct[0].steamId, attackerName: ct[0].name, attackerTeam: 'T', attackerX: 210, attackerY: -690, victimSteamId: t[4].steamId, victimName: t[4].name, victimTeam: 'CT', victimX: -1120, victimY: -810, weapon: 'AK-47', isHeadshot: true, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 44.2, attackerSteamId: t[0].steamId, attackerName: t[0].name, attackerTeam: 'CT', attackerX: -1010, attackerY: -1680, victimSteamId: ct[1].steamId, victimName: ct[1].name, victimTeam: 'T', victimX: -840, victimY: -1480, weapon: 'M4A4', isHeadshot: false, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 47.0, attackerSteamId: ct[2].steamId, attackerName: ct[2].name, attackerTeam: 'T', attackerX: -280, attackerY: -1580, victimSteamId: t[0].steamId, victimName: t[0].name, victimTeam: 'CT', victimX: -1040, victimY: -1760, weapon: 'AWP', isHeadshot: false, isTrade: true, isFlashAssisted: false },
        { timeSeconds: 50.8, attackerSteamId: t[2].steamId, attackerName: t[2].name, attackerTeam: 'CT', attackerX: -1200, attackerY: -1820, victimSteamId: ct[4].steamId, victimName: ct[4].name, victimTeam: 'T', victimX: -540, victimY: -1820, weapon: 'M4A1-S', isHeadshot: true, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 52.4, attackerSteamId: ct[2].steamId, attackerName: ct[2].name, attackerTeam: 'T', attackerX: -340, attackerY: -1680, victimSteamId: t[2].steamId, victimName: t[2].name, victimTeam: 'CT', victimX: -1180, victimY: -1840, weapon: 'AWP', isHeadshot: false, isTrade: true, isFlashAssisted: false },
        { timeSeconds: 56.2, attackerSteamId: ct[0].steamId, attackerName: ct[0].name, attackerTeam: 'T', attackerX: 160, attackerY: -2060, victimSteamId: t[1].steamId, victimName: t[1].name, victimTeam: 'CT', victimX: -660, victimY: -1940, weapon: 'AK-47', isHeadshot: false, isTrade: false, isFlashAssisted: false },
        { timeSeconds: 58.1, attackerSteamId: ct[3].steamId, attackerName: ct[3].name, attackerTeam: 'T', attackerX: -860, attackerY: -1180, victimSteamId: t[3].steamId, victimName: t[3].name, victimTeam: 'CT', victimX: -1380, victimY: -1860, weapon: 'AK-47', isHeadshot: true, isTrade: false, isFlashAssisted: false },
      ],
      blindEvents: [
        {
          victimSteamId: t[4].steamId,
          startTimeSeconds: 18.4,
          durationSeconds: 2.95,
          fullBlindDurationSeconds: 1.55,
          effectiveDurationSeconds: 2.35,
          isHalfFlash: false,
        },
        {
          victimSteamId: t[2].steamId,
          startTimeSeconds: 18.4,
          durationSeconds: 1.15,
          fullBlindDurationSeconds: 0,
          effectiveDurationSeconds: 0.69,
          isHalfFlash: true,
        },
        {
          victimSteamId: t[1].steamId,
          startTimeSeconds: 53.6,
          durationSeconds: 2.4,
          fullBlindDurationSeconds: 1.0,
          effectiveDurationSeconds: 1.8,
          isHalfFlash: false,
        },
      ],
    },
  ];
}

// Hydrate round economy Buy-types & HeatmapPoints on MOCK_DEMO_ANALYSIS
const MOCK_ROUND_ECONOMY = {
  1: { buyType: 'Pistol', enemyBuyType: 'Pistol', teamEq: 4100, enemyEq: 4200 },
  2: { buyType: 'Force', enemyBuyType: 'Eco', teamEq: 17400, enemyEq: 6800 },
  3: { buyType: 'FullBuy', enemyBuyType: 'FullBuy', teamEq: 23900, enemyEq: 21500 },
  4: { buyType: 'Eco', enemyBuyType: 'FullBuy', teamEq: 7200, enemyEq: 24400 },
  5: { buyType: 'FullBuy', enemyBuyType: 'FullBuy', teamEq: 26400, enemyEq: 24800 },
  6: { buyType: 'FullBuy', enemyBuyType: 'Force', teamEq: 25200, enemyEq: 14600 },
  7: { buyType: 'Force', enemyBuyType: 'FullBuy', teamEq: 15800, enemyEq: 23600 },
  8: { buyType: 'FullBuy', enemyBuyType: 'FullBuy', teamEq: 24900, enemyEq: 22900 },
  9: { buyType: 'FullBuy', enemyBuyType: 'FullBuy', teamEq: 26100, enemyEq: 24200 },
  10: { buyType: 'Eco', enemyBuyType: 'FullBuy', teamEq: 6400, enemyEq: 25600 },
  11: { buyType: 'FullBuy', enemyBuyType: 'FullBuy', teamEq: 24500, enemyEq: 23800 },
  12: { buyType: 'FullBuy', enemyBuyType: 'Force', teamEq: 25800, enemyEq: 16200 },
  13: { buyType: 'Pistol', enemyBuyType: 'Pistol', teamEq: 4000, enemyEq: 4100 },
  14: { buyType: 'Force', enemyBuyType: 'Force', teamEq: 15400, enemyEq: 18200 },
  15: { buyType: 'Force', enemyBuyType: 'FullBuy', teamEq: 16800, enemyEq: 25100 },
  16: { buyType: 'FullBuy', enemyBuyType: 'Eco', teamEq: 24100, enemyEq: 8400 },
  17: { buyType: 'Eco', enemyBuyType: 'FullBuy', teamEq: 7600, enemyEq: 24900 },
  18: { buyType: 'FullBuy', enemyBuyType: 'FullBuy', teamEq: 24800, enemyEq: 25300 },
  19: { buyType: 'FullBuy', enemyBuyType: 'FullBuy', teamEq: 25600, enemyEq: 24700 },
  20: { buyType: 'Force', enemyBuyType: 'FullBuy', teamEq: 14900, enemyEq: 26100 },
  21: { buyType: 'FullBuy', enemyBuyType: 'FullBuy', teamEq: 23900, enemyEq: 25400 },
  22: { buyType: 'FullBuy', enemyBuyType: 'FullBuy', teamEq: 24700, enemyEq: 24600 },
  23: { buyType: 'FullBuy', enemyBuyType: 'Force', teamEq: 25400, enemyEq: 17100 },
};

MOCK_DEMO_ANALYSIS.rounds.forEach((r) => {
  const econ = MOCK_ROUND_ECONOMY[r.roundNumber] || {
    buyType: 'FullBuy',
    enemyBuyType: 'FullBuy',
    teamEq: 24000,
    enemyEq: 24000,
  };
  r.deaths = r.died ? 1 : 0;
  r.headshots = (r.events || []).filter((e) => e.type === 'Kill' && e.headshot).length;
  r.won = r.result === 'Win';
  r.buyType = econ.buyType;
  r.enemyBuyType = econ.enemyBuyType;
  r.teamEquipmentValue = econ.teamEq;
  r.enemyEquipmentValue = econ.enemyEq;
});

MOCK_DEMO_ANALYSIS.radarEvents.forEach((ev) => {
  if (ev.attackerX != null && ev.attackerZ == null) ev.attackerZ = -160;
  if (ev.victimX != null && ev.victimZ == null) ev.victimZ = -160;
});

function buildMockFireCells(x, y, z, detSec, endSec) {
  const offsets = [
    { dt: 0.0, dx: 0, dy: 0 },
    { dt: 0.16, dx: 34, dy: -16 },
    { dt: 0.30, dx: -32, dy: 18 },
    { dt: 0.46, dx: 18, dy: 38 },
    { dt: 0.62, dx: -26, dy: -36 },
    { dt: 0.78, dx: 54, dy: 14 },
    { dt: 0.96, dx: -52, dy: -8 },
    { dt: 1.14, dx: -8, dy: 52 },
    { dt: 1.32, dx: 40, dy: -42 },
  ];
  return offsets.map((o) => ({
    x: Math.round((x + o.dx) * 10) / 10,
    y: Math.round((y + o.dy) * 10) / 10,
    z: Math.round(z ?? -155),
    igniteTimeSeconds: Math.round((detSec + o.dt) * 100) / 100,
    extinguishTimeSeconds: Math.round(endSec * 100) / 100,
  }));
}

function classifyMockWeapon(name) {
  const w = (name || '').toLowerCase();
  if (w === 'c4') return 'c4';
  if (w === 'knife') return 'knife';
  if (w === 'smoke' || w === 'flash' || w === 'he' || w === 'molotov' || w === 'incendiary') return 'grenade';
  if (w === 'usp-s' || w === 'glock-18' || w === 'deagle' || w === 'p250' || w === 'p2000') return 'secondary';
  return 'primary';
}

MOCK_DEMO_ANALYSIS.roundReplays.forEach((rr) => {
  if (rr.bombState && rr.bombState.plantX != null && rr.bombState.plantZ == null) {
    rr.bombState.plantZ = -168;
  }
  (rr.grenades || []).forEach((g) => {
    if (g.z == null) g.z = -155;
    if (g.throwZ == null) g.throwZ = -140;
    if (g.endZ == null) g.endZ = -155;
    if (g.expireTimeSeconds == null) g.expireTimeSeconds = g.endTimeSeconds ?? g.endSeconds;
    if (g.extinguishedBySmoke == null) g.extinguishedBySmoke = false;
    if (g.type === 'Molotov' && (!g.fireCells || g.fireCells.length === 0)) {
      g.fireCells = buildMockFireCells(
        g.x,
        g.y,
        g.z,
        g.detonateTimeSeconds ?? g.startSeconds ?? 0,
        g.expireTimeSeconds ?? g.endTimeSeconds ?? 0
      );
    }
    (g.trajectory || []).forEach((tp) => {
      if (tp.z == null) tp.z = -120;
    });
  });
  (rr.kills || []).forEach((k) => {
    if (k.attackerX != null && k.attackerZ == null) k.attackerZ = -160;
    if (k.victimX != null && k.victimZ == null) k.victimZ = -160;
  });

  // Generate realistic multi-shot bullet tracers for every duel + suppression bursts
  const tracers = [];
  (rr.kills || []).forEach((k, idx) => {
    if (k.attackerX == null || k.victimX == null) return;
    const isSniper = k.weapon === 'AWP' || k.weapon === 'SSG 08';
    const dx = k.victimX - k.attackerX;
    const dy = k.victimY - k.attackerY;
    const len = Math.max(1, Math.hypot(dx, dy));
    const px = -dy / len;
    const py = dx / len;
    const burstCount = isSniper ? 1 : k.isHeadshot ? 3 : 4;

    for (let s = burstCount - 1; s >= 0; s--) {
      const shotT = Math.max(0.2, Math.round((k.timeSeconds - s * 0.14) * 100) / 100);
      const spread = s === 0 ? 0 : ((s % 2 === 0 ? 1 : -1) * (22 + ((idx * 17 + s * 13) % 34)));
      const overShoot = s === 0 ? 1.0 : 1.08;
      tracers.push({
        timeSeconds: shotT,
        shooterSteamId: k.attackerSteamId,
        team: k.attackerTeam,
        weapon: k.weapon,
        startX: Math.round(k.attackerX),
        startY: Math.round(k.attackerY),
        startZ: Math.round(k.attackerZ ?? -160),
        endX: Math.round(k.attackerX + dx * overShoot + px * spread),
        endY: Math.round(k.attackerY + dy * overShoot + py * spread),
        endZ: Math.round(k.victimZ ?? -160),
      });
    }

    // Victim return fire ~0.22s before dying (makes gunfights look alive!)
    if (!isSniper && idx % 2 === 0) {
      const retT = Math.max(0.2, Math.round((k.timeSeconds - 0.22) * 100) / 100);
      tracers.push({
        timeSeconds: retT,
        shooterSteamId: k.victimSteamId,
        team: k.victimTeam,
        weapon: k.victimTeam === 'T' ? 'AK-47' : 'M4A1-S',
        startX: Math.round(k.victimX),
        startY: Math.round(k.victimY),
        startZ: Math.round(k.victimZ ?? -160),
        endX: Math.round(k.attackerX + px * 48),
        endY: Math.round(k.attackerY + py * 48),
        endZ: Math.round(k.attackerZ ?? -160),
      });
    }
  });
  tracers.sort((a, b) => a.timeSeconds - b.timeSeconds);
  rr.bulletTracers = tracers;

  // Build synchronized LoadoutFrames (keyframes on change) + activeItemCategory on player frames
  const isPistol = rr.buyType === 'Pistol';
  const isForce = rr.buyType === 'Force';
  const frames = rr.frames || [];
  const firstFrame = frames[0];
  const baseRoster = (firstFrame?.players || []).map((p, idx) => {
    const isCT = p.team === 'CT';
    const defaultSec = isCT ? (p.activeWeapon === 'AWP' ? 'Deagle' : 'USP-S') : (p.activeWeapon === 'AWP' ? 'P250' : 'Glock-18');
    const isPistolPrimary = p.activeWeapon === 'USP-S' || p.activeWeapon === 'Glock-18';
    const primaryWeapon = isPistolPrimary ? '' : p.activeWeapon;
    const secondaryWeapon = isPistolPrimary ? p.activeWeapon : defaultSec;
    const baseMoney = isPistol
      ? [150, 150, 0, 150, 300][idx % 5]
      : isForce
        ? [450, 850, 1100, 300, 1650][idx % 5]
        : [3450, 2150, 4800, 1900, 5200][idx % 5];

    const startNades = isPistol
      ? idx === 0
        ? { smoke: 1, flash: 1, he: 0, molotov: 0 }
        : idx === 7
          ? { smoke: 0, flash: 1, he: 0, molotov: 0 }
          : { smoke: 0, flash: 0, he: 0, molotov: 0 }
      : {
          smoke: 1,
          flash: idx % 2 === 0 ? 2 : 1,
          he: idx % 3 === 0 ? 1 : 0,
          molotov: idx === 0 || idx === 5 ? 1 : 0,
        };

    // Ensure every player who actually throws a grenade in this mock round starts with at least enough in inventory
    for (const g of rr.grenades || []) {
      if (g.throwerSteamId !== p.steamId) continue;
      if (g.type === 'Smoke') startNades.smoke = Math.max(startNades.smoke, 1);
      if (g.type === 'Flash') startNades.flash = Math.max(startNades.flash, 1);
      if (g.type === 'HE') startNades.he = Math.max(startNades.he, 1);
      if (g.type === 'Molotov') startNades.molotov = Math.max(startNades.molotov, 1);
    }

    return {
      steamId: p.steamId,
      name: p.name,
      team: p.team,
      primaryWeapon,
      secondaryWeapon,
      armor: isPistol ? (idx % 2 === 0 ? 100 : 0) : 100,
      hasHelmet: !isPistol,
      hasDefuseKit: isCT && !isPistol && (idx === 0 || idx === 2 || idx === 3),
      money: baseMoney,
      startNades,
    };
  });

  const rosterMap = new Map(baseRoster.map((r) => [r.steamId, r]));
  const plantTime = rr.bombState?.plantTimeSeconds ?? null;
  const planterId = rr.bombState?.planterSteamId ?? null;
  const lastSig = new Map();
  const loadoutFrames = [];

  for (const frame of frames) {
    const t = frame.timeSeconds;
    const aliveById = new Map((frame.players || []).map((p) => [p.steamId, p]));

    for (const base of baseRoster) {
      const live = aliveById.get(base.steamId);
      const isAlive = Boolean(live);

      // Compute remaining grenades after throws up to time t
      const rem = { ...base.startNades };
      let holdingNade = null;
      for (const g of rr.grenades || []) {
        if (g.throwerSteamId !== base.steamId) continue;
        const throwT = g.throwTimeSeconds ?? (g.detonateTimeSeconds - 1.2);
        if (t >= throwT) {
          if (g.type === 'Smoke' && rem.smoke > 0) rem.smoke--;
          if (g.type === 'Flash' && rem.flash > 0) rem.flash--;
          if (g.type === 'HE' && rem.he > 0) rem.he--;
          if (g.type === 'Molotov' && rem.molotov > 0) rem.molotov--;
        } else if (t >= throwT - 1.35 && t < throwT) {
          holdingNade = g.type === 'Molotov' && base.team === 'CT' ? 'Incendiary' : g.type;
        }
      }

      let activeWeapon = '';
      let activeItemCategory = 'knife';
      let hasC4 = false;

      if (isAlive) {
        hasC4 = Boolean(live.hasBomb) && (plantTime == null || t < plantTime);
        if (hasC4 && planterId === base.steamId && plantTime != null && t >= plantTime - 3.2 && t < plantTime) {
          activeWeapon = 'C4';
          activeItemCategory = 'c4';
        } else if (holdingNade) {
          activeWeapon = holdingNade;
          activeItemCategory = 'grenade';
        } else if (t < 4.25) {
          activeWeapon = 'Knife';
          activeItemCategory = 'knife';
        } else {
          activeWeapon = base.primaryWeapon || base.secondaryWeapon || live.activeWeapon || 'Knife';
          activeItemCategory = classifyMockWeapon(activeWeapon);
        }

        // Sync frame player marker so canvas active-item icon matches HUD 1:1
        live.activeWeapon = activeWeapon;
        live.activeItemCategory = activeItemCategory;
      }

      const hp = isAlive ? live.hp : 0;
      const sig = `${isAlive ? 1 : 0}|${hp}|${hasC4 ? 1 : 0}|${activeWeapon}|${activeItemCategory}|${rem.smoke},${rem.flash},${rem.he},${rem.molotov}`;
      if (t === 0 || lastSig.get(base.steamId) !== sig) {
        lastSig.set(base.steamId, sig);
        loadoutFrames.push({
          timeSeconds: t,
          steamId: base.steamId,
          team: base.team,
          name: base.name,
          isAlive,
          health: hp,
          armor: isAlive ? base.armor : 0,
          hasHelmet: isAlive ? base.hasHelmet : false,
          hasDefuseKit: isAlive ? base.hasDefuseKit : false,
          hasC4,
          money: base.money,
          primaryWeapon: isAlive ? base.primaryWeapon : '',
          secondaryWeapon: isAlive ? base.secondaryWeapon : '',
          activeWeapon,
          activeItemCategory,
          grenades: isAlive ? rem : { smoke: 0, flash: 0, he: 0, molotov: 0 },
        });
      }
    }
  }

  rr.loadoutFrames = loadoutFrames;
});

MOCK_DEMO_ANALYSIS.heatmapPoints = MOCK_DEMO_ANALYSIS.radarEvents
  .map((ev) => {
    if (ev.isPlayerKill && ev.attackerX != null && ev.attackerY != null) {
      return {
        x: ev.attackerX,
        y: ev.attackerY,
        z: ev.attackerZ ?? -160,
        type: 'kill',
        side: ev.playerSide || 'CT',
        roundNumber: ev.roundNumber,
      };
    }
    if (!ev.isPlayerKill && ev.victimX != null && ev.victimY != null) {
      return {
        x: ev.victimX,
        y: ev.victimY,
        z: ev.victimZ ?? -160,
        type: 'death',
        side: ev.playerSide || 'CT',
        roundNumber: ev.roundNumber,
      };
    }
    return null;
  })
  .filter(Boolean);

// Realistic additive AdvancedAnalytics mock data for Page 2 sub-tabs
MOCK_DEMO_ANALYSIS.advancedAnalytics = {
  mechanicsBreakdown: {
    avgPreAimDegrees: 7.4,
    medianPreAimDegrees: 6.2,
    medianPreAimYawDegrees: 5.4,
    medianPreAimPitchDegrees: 2.3,
    preAimSamples: 29,
    weaponStats: [
      {
        weaponGroup: 'AK-47',
        kills: 11,
        deaths: 7,
        damage: 1190,
        hsPercent: 63.6,
        counterStrafePercent: 81.2,
        tapBurstKills: 7,
        sprayKills: 4,
      },
      {
        weaponGroup: 'M4A4 / M4A1-S',
        kills: 6,
        deaths: 5,
        damage: 685,
        hsPercent: 50.0,
        counterStrafePercent: 84.6,
        tapBurstKills: 4,
        sprayKills: 2,
      },
      {
        weaponGroup: 'Стартові пістолети',
        kills: 3,
        deaths: 2,
        damage: 312,
        hsPercent: 66.7,
        counterStrafePercent: 76.5,
        tapBurstKills: 3,
        sprayKills: 0,
      },
      {
        weaponGroup: 'Desert Eagle',
        kills: 2,
        deaths: 1,
        damage: 204,
        hsPercent: 50.0,
        counterStrafePercent: 71.4,
        tapBurstKills: 2,
        sprayKills: 0,
      },
      {
        weaponGroup: 'Інше',
        kills: 2,
        deaths: 1,
        damage: 245,
        hsPercent: 0.0,
        counterStrafePercent: 68.0,
        tapBurstKills: 0,
        sprayKills: 2,
      },
    ],
    duelDistances: {
      close: { label: 'Ближня (< 500u)', kills: 6, deaths: 5, winRatePercent: 54.5, hsPercent: 33.3 },
      mid: { label: 'Середня (500–1200u)', kills: 13, deaths: 7, winRatePercent: 65.0, hsPercent: 53.8 },
      long: { label: 'Дальня (> 1200u)', kills: 5, deaths: 4, winRatePercent: 55.6, hsPercent: 80.0 },
    },
  },
  gameSenseAnalytics: {
    sideComparison: {
      ct: {
        side: 'CT',
        roundsPlayed: 12,
        kills: 14,
        deaths: 8,
        kd: 1.75,
        adr: 96.8,
        hsPercent: 57.1,
        openDuelWinRate: 66.7,
        survivalRatePercent: 33.3,
        mistakesCount: 3,
      },
      t: {
        side: 'T',
        roundsPlayed: 11,
        kills: 10,
        deaths: 8,
        kd: 1.25,
        adr: 87.0,
        hsPercent: 50.0,
        openDuelWinRate: 50.0,
        survivalRatePercent: 27.3,
        mistakesCount: 5,
      },
      summary:
        'Сильніша сторона — CT (K/D 1.75, ADR 96.8 проти T K/D 1.25, ADR 87.0). За T варто підтягнути перші виходи та виживаність (27%).',
    },
    kastPercent: 78.3,
    kastRounds: 18,
    totalRounds: 23,
    teammateTradeEfficiency: 66.7,
    teammateTradeAttempts: 6,
    teammateTradesSuccess: 4,
    postPlantRetake: {
      postPlantRoundsAlive: 5,
      postPlantWins: 4,
      postPlantWinRatePercent: 80.0,
      unnecessaryPostPlantDeaths: 1,
      retakeAttempts: 4,
      retakeWins: 2,
      retakeWinRatePercent: 50.0,
      kitPurchaseRatePercent: 71.4,
      ctFullBuyRounds: 7,
      ctFullBuyWithKit: 5,
    },
  },
  economyHabits: {
    soloForceBuyCount: 1,
    noKitWithExcessMoneyCount: 1,
    failedDoomedRetakeCount: 1,
    economyMistakes: [
      {
        id: 'econ-nokit-r5',
        type: 'NoKitWithExcessMoney',
        roundNumber: 5,
        timeSeconds: 0.0,
        title: 'Без Defuse Kit із $1,450 на балансі',
        description:
          'У збройовому раунді за CT після закупу лишилось $1,450, а в команди було лише 2 кіти — варто було докупити кіт за $400.',
        severity: 'medium',
      },
      {
        id: 'econ-retake-r10',
        type: 'FailedDoomedRetake',
        roundNumber: 10,
        timeSeconds: 51.2,
        title: 'Злитий девайс (M4A1-S) у безнадійному 1v4',
        description:
          'Після пленту ти пішов у ретейк 1v4 і загинув із M4A1-S без жодного фрагу (залишалось 19.4с до вибуху) — краще було засейвити зброю на наступний раунд.',
        severity: 'high',
      },
      {
        id: 'econ-soloforce-r17',
        type: 'SoloForceBuy',
        roundNumber: 17,
        timeSeconds: 0.0,
        title: 'Одиночний форс-бай (~$3,350) на еко команди',
        description:
          'Ти витратив/мав спорядження на $3,350, коли 4 тіммейти грали повне еко (< $1,500), і раунд програно — це збиває спільну економіку.',
        severity: 'high',
      },
    ],
  },
};

// Full 10-player Scoreboard for Mock Demo Mode
export const MOCK_SCOREBOARD = [
  { steamId: '76561198084219504', name: 'PulseRifler', team: 'T', teamGroup: 0, kills: 24, deaths: 16, assists: 5, kdRatio: 1.5, adr: 97.0, hsPercent: 54.2, kastPercent: 78.3, rating: 1.38 },
  { steamId: '76561198043981207', name: 'sh4dow_awp', team: 'T', teamGroup: 0, kills: 21, deaths: 14, assists: 3, kdRatio: 1.5, adr: 84.6, hsPercent: 28.6, kastPercent: 73.9, rating: 1.24 },
  { steamId: '76561198195402389', name: 'LurkerUA', team: 'T', teamGroup: 0, kills: 17, deaths: 15, assists: 6, kdRatio: 1.13, adr: 76.2, hsPercent: 58.8, kastPercent: 73.9, rating: 1.09 },
  { steamId: '76561198112045611', name: 'm1rage_igl', team: 'T', teamGroup: 0, kills: 14, deaths: 17, assists: 9, kdRatio: 0.82, adr: 69.8, hsPercent: 42.9, kastPercent: 69.6, rating: 0.96 },
  { steamId: '76561198207841192', name: 'anchorB', team: 'T', teamGroup: 0, kills: 12, deaths: 16, assists: 4, kdRatio: 0.75, adr: 61.5, hsPercent: 50.0, kastPercent: 65.2, rating: 0.85 },

  { steamId: '76561198055190823', name: 'k0bra', team: 'CT', teamGroup: 1, kills: 22, deaths: 17, assists: 4, kdRatio: 1.29, adr: 91.4, hsPercent: 59.1, kastPercent: 73.9, rating: 1.23 },
  { steamId: '76561198099114560', name: 'savage', team: 'CT', teamGroup: 1, kills: 18, deaths: 16, assists: 3, kdRatio: 1.13, adr: 79.3, hsPercent: 33.3, kastPercent: 69.6, rating: 1.08 },
  { steamId: '76561198077823415', name: 'vortex', team: 'CT', teamGroup: 1, kills: 15, deaths: 18, assists: 5, kdRatio: 0.83, adr: 71.1, hsPercent: 46.7, kastPercent: 65.2, rating: 0.92 },
  { steamId: '76561198133472901', name: 'froz1k', team: 'CT', teamGroup: 1, kills: 13, deaths: 18, assists: 6, kdRatio: 0.72, adr: 65.4, hsPercent: 38.5, kastPercent: 60.9, rating: 0.84 },
  { steamId: '76561198164209118', name: 'n3xus', team: 'CT', teamGroup: 1, kills: 10, deaths: 19, assists: 4, kdRatio: 0.53, adr: 54.8, hsPercent: 40.0, kastPercent: 56.5, rating: 0.71 },
];

function buildSkillBreakdown({
  hsPct,
  csPct,
  adr,
  preAimDeg,
  survivalPct,
  dryEarly,
  overpeeks,
  nadeHand,
  utilDmg,
  flashed,
  unusedNades,
  selfFlash,
  openK,
  openD,
  multiKills,
  clutchesWon,
  clutchesAtt,
  kd,
  kastRounds,
  totalRounds,
  kastPct,
  survivedRounds,
  tradeKills,
}) {
  return {
    aim: [
      { label: 'HS%', value: `${hsPct.toFixed(1)}%`, tone: hsPct >= 50 ? 'good' : hsPct >= 35 ? 'warning' : 'danger' },
      { label: 'Counter-Strafe%', value: `${csPct.toFixed(1)}%`, tone: csPct >= 80 ? 'good' : csPct >= 65 ? 'warning' : 'danger' },
      { label: 'ADR', value: `${adr.toFixed(1)}`, tone: adr >= 85 ? 'good' : adr >= 68 ? 'warning' : 'danger' },
      { label: 'Pre-Aim° (мед.)', value: `${preAimDeg.toFixed(1)}°`, tone: preAimDeg < 6 ? 'good' : preAimDeg <= 11 ? 'warning' : 'danger' },
    ],
    positioning: [
      { label: 'Виживаність%', value: `${survivalPct.toFixed(1)}%`, tone: survivalPct >= 38 ? 'good' : survivalPct >= 26 ? 'warning' : 'danger' },
      { label: 'Соло ранні смерті', value: String(dryEarly), tone: dryEarly === 0 ? 'good' : dryEarly <= 2 ? 'warning' : 'danger' },
      { label: 'Перепіки', value: String(overpeeks), tone: overpeeks === 0 ? 'good' : overpeeks <= 2 ? 'warning' : 'danger' },
      { label: 'Смерті з гранатою', value: String(nadeHand), tone: nadeHand === 0 ? 'good' : nadeHand === 1 ? 'warning' : 'danger' },
    ],
    utility: [
      { label: 'Урон гранатами', value: `${utilDmg} HP`, tone: utilDmg >= 180 ? 'good' : utilDmg >= 80 ? 'warning' : 'danger' },
      { label: 'Засліплено ворогів', value: String(flashed), tone: flashed >= 8 ? 'good' : flashed >= 3 ? 'warning' : 'danger' },
      { label: 'Втрачено гранат', value: `${unusedNades} шт.`, tone: unusedNades <= 4 ? 'good' : unusedNades <= 8 ? 'warning' : 'danger' },
      { label: 'Самофлеші', value: String(selfFlash), tone: selfFlash === 0 ? 'good' : selfFlash <= 1 ? 'warning' : 'danger' },
    ],
    impact: [
      { label: 'Open Duels', value: `+${openK} / -${openD}`, tone: openK >= openD ? 'good' : 'danger' },
      { label: 'Мультікіли', value: String(multiKills), tone: multiKills >= 4 ? 'good' : multiKills >= 2 ? 'warning' : 'danger' },
      { label: 'Клатчі', value: `${clutchesWon}/${clutchesAtt}`, tone: clutchesWon > 0 ? 'good' : clutchesAtt === 0 ? 'neutral' : 'warning' },
      { label: 'K/D', value: kd.toFixed(2), tone: kd >= 1.15 ? 'good' : kd >= 0.95 ? 'warning' : 'danger' },
    ],
    kast: [
      { label: 'Раундів із K/A/S/T', value: `${kastRounds} / ${totalRounds}`, tone: kastPct >= 72 ? 'good' : kastPct >= 60 ? 'warning' : 'danger' },
      { label: 'KAST%', value: `${kastPct.toFixed(1)}%`, tone: kastPct >= 72 ? 'good' : kastPct >= 60 ? 'warning' : 'danger' },
      { label: 'Вижив у раундах', value: `${survivedRounds} / ${totalRounds}`, tone: survivalPct >= 35 ? 'good' : 'neutral' },
      { label: 'Розмінні фраги', value: String(tradeKills), tone: tradeKills >= 3 ? 'good' : 'neutral' },
    ],
  };
}

MOCK_DEMO_ANALYSIS.scoreboard = MOCK_SCOREBOARD;
MOCK_DEMO_ANALYSIS.personalAnalysis.skillProfile.breakdown = buildSkillBreakdown({
  hsPct: 54.2,
  csPct: 81.4,
  adr: 97.0,
  preAimDeg: 6.2,
  survivalPct: 30.4,
  dryEarly: 1,
  overpeeks: 2,
  nadeHand: 1,
  utilDmg: 312,
  flashed: 14,
  unusedNades: 6,
  selfFlash: 1,
  openK: 5,
  openD: 3,
  multiKills: 5,
  clutchesWon: 2,
  clutchesAtt: 3,
  kd: 1.5,
  kastRounds: 18,
  totalRounds: 23,
  kastPct: 78.3,
  survivedRounds: 7,
  tradeKills: 5,
});

// Switch active player seamlessly in Demo/Mock mode for all 10 scoreboard players
export function buildMockAnalysisForPlayer(steamId) {
  if (!steamId || steamId === MOCK_DEMO_ANALYSIS.steamId) {
    return MOCK_DEMO_ANALYSIS;
  }

  const row = MOCK_SCOREBOARD.find((p) => p.steamId === steamId);
  if (!row) return MOCK_DEMO_ANALYSIS;

  const isOppTeam = row.teamGroup === 1;
  const totalRounds = MOCK_DEMO_ANALYSIS.totalRounds;
  const teamScore = isOppTeam ? MOCK_DEMO_ANALYSIS.opponentScore : MOCK_DEMO_ANALYSIS.teamScore;
  const opponentScore = isOppTeam ? MOCK_DEMO_ANALYSIS.teamScore : MOCK_DEMO_ANALYSIS.opponentScore;
  const headshots = Math.round((row.kills * row.hsPercent) / 100);
  const totalDamage = Math.round(row.adr * totalRounds);
  const kastRounds = Math.round((row.kastPercent / 100) * totalRounds);
  const survivedRounds = Math.max(2, totalRounds - row.deaths);
  const survivalPct = (survivedRounds / totalRounds) * 100;

  const csPct = Math.max(62, Math.min(91, Math.round((66 + row.rating * 15) * 10) / 10));
  const preAimDeg = Math.max(4.8, Math.min(13.5, Math.round((13.4 - row.rating * 4.2) * 10) / 10));
  const medianPreAimDeg = Math.max(4.1, Math.round((preAimDeg * 0.84) * 10) / 10);
  const medianPreAimYaw = Math.max(3.2, Math.round((medianPreAimDeg * 0.85) * 10) / 10);
  const medianPreAimPitch = Math.max(1.4, Math.round((medianPreAimDeg * 0.36) * 10) / 10);
  const openK = Math.max(1, Math.round(row.kills / 5.5));
  const openD = Math.max(1, Math.round(row.deaths / 5.2));
  const openWr = Math.round((openK / Math.max(1, openK + openD)) * 1000) / 10;
  const utilDmg = Math.max(65, Math.round(120 + row.assists * 28));
  const flashed = Math.max(3, Math.round(row.assists * 2.1 + 3));
  const tradeKills = Math.max(1, Math.round(row.kills / 5));
  const multiKillsTotal = Math.max(1, Math.round((row.kills - 6) / 4));
  const clutchesAtt = Math.max(1, Math.round(row.rating * 2));
  const clutchesWon = Math.min(clutchesAtt, row.rating >= 1.1 ? 1 : 0);
  const dryEarly = row.rating >= 1.15 ? 1 : 2;
  const overpeeks = row.rating >= 1.1 ? 1 : 2;
  const nadeHand = row.rating >= 1.2 ? 0 : 1;
  const unusedNades = Math.max(3, Math.round(11 - row.rating * 4));
  const selfFlash = row.rating >= 1.1 ? 0 : 1;

  const aimScore = Math.max(32, Math.min(95, Math.round(22 + row.hsPercent * 0.4 + csPct * 0.38 + Math.min(row.kdRatio, 2) * 12)));
  const positioningScore = Math.max(34, Math.min(92, Math.round(52 + survivalPct * 0.65 - dryEarly * 5 - overpeeks * 4)));
  const utilityScore = Math.max(35, Math.min(94, Math.round(38 + (utilDmg / totalRounds) * 1.9 + (flashed / totalRounds) * 20)));
  const impactScore = Math.max(30, Math.min(96, Math.round(24 + row.adr * 0.5 + multiKillsTotal * 4 + clutchesWon * 7)));

  const nextScoreboard = MOCK_SCOREBOARD.map((p) => ({
    ...p,
    teamGroup: p.teamGroup === row.teamGroup ? 0 : 1,
  })).sort((a, b) => a.teamGroup - b.teamGroup || b.rating - a.rating);

  const playerIdx = Math.max(
    1,
    MOCK_SCOREBOARD.findIndex((p) => p.steamId === row.steamId)
  );
  const enemies = MOCK_SCOREBOARD.filter((p) => p.teamGroup !== row.teamGroup);
  const pickEnemyName = (seed) =>
    enemies.length > 0 ? enemies[seed % enemies.length].name : 'Opponent';

  const baseRounds = MOCK_DEMO_ANALYSIS.rounds || [];
  const roundCount = baseRounds.length;

  // Deterministic per-round distribution aligned to row.kills / deaths / assists / headshots / totalDamage
  const killsPerRound = new Array(roundCount).fill(0);
  const deathsPerRound = new Array(roundCount).fill(0);
  const assistsPerRound = new Array(roundCount).fill(0);
  const hsPerRound = new Array(roundCount).fill(0);

  const roundMeta = baseRounds.map((r, i) => {
    const won = isOppTeam ? !(r.won ?? r.result === 'Win') : Boolean(r.won ?? r.result === 'Win');
    const playerSide = isOppTeam
      ? r.playerSide === 'CT'
        ? 'T'
        : 'CT'
      : r.playerSide;
    return { base: r, idx: i, won, playerSide };
  });

  // Prioritize won rounds for kills and lost rounds for deaths
  const killOrder = [...roundMeta]
    .sort(
      (a, b) =>
        Number(b.won) - Number(a.won) ||
        ((a.idx * 7 + playerIdx * 3) % 23) - ((b.idx * 7 + playerIdx * 3) % 23)
    )
    .map((x) => x.idx);

  let remKills = row.kills;
  let pass = 0;
  while (remKills > 0 && roundCount > 0) {
    for (let k = 0; k < killOrder.length && remKills > 0; k++) {
      const rIdx = killOrder[k];
      const cap = pass === 0 ? 1 : pass === 1 ? 2 : 4;
      if (killsPerRound[rIdx] < cap) {
        killsPerRound[rIdx]++;
        remKills--;
      }
    }
    pass++;
  }

  const deathOrder = [...roundMeta]
    .sort(
      (a, b) =>
        Number(a.won) - Number(b.won) ||
        ((a.idx * 5 + playerIdx * 11) % 23) - ((b.idx * 5 + playerIdx * 11) % 23)
    )
    .map((x) => x.idx);

  for (let d = 0; d < Math.min(row.deaths, roundCount); d++) {
    deathsPerRound[deathOrder[d]] = 1;
  }

  for (let a = 0; a < row.assists && roundCount > 0; a++) {
    assistsPerRound[killOrder[(a * 3 + playerIdx) % roundCount]]++;
  }

  let remHs = Math.min(headshots, row.kills);
  for (let i = 0; i < killOrder.length && remHs > 0; i++) {
    const rIdx = killOrder[i];
    if (killsPerRound[rIdx] > hsPerRound[rIdx]) {
      const add = Math.min(killsPerRound[rIdx] - hsPerRound[rIdx], remHs);
      hsPerRound[rIdx] += add;
      remHs -= add;
    }
  }

  // Distribute totalDamage proportionally to kills + small chip damage
  const rawWeights = roundMeta.map((m, i) => killsPerRound[i] * 92 + assistsPerRound[i] * 32 + (m.won ? 18 : 12));
  const weightSum = rawWeights.reduce((s, w) => s + w, 0) || 1;
  const damagePerRound = rawWeights.map((w) => Math.max(0, Math.round((w / weightSum) * totalDamage)));
  const dmgDiff = totalDamage - damagePerRound.reduce((s, d) => s + d, 0);
  if (damagePerRound.length > 0) {
    const targetIdx = killOrder[0] ?? 0;
    damagePerRound[targetIdx] = Math.max(0, damagePerRound[targetIdx] + dmgDiff);
  }

  const primaryForSide = (side, buyType) => {
    if (buyType === 'Pistol') return side === 'CT' ? 'USP-S' : 'Glock-18';
    if (buyType === 'Eco') return 'Desert Eagle';
    if (buyType === 'Force') return side === 'CT' ? 'MP9' : 'Galil AR';
    if (row.name.toLowerCase().includes('awp')) return 'AWP';
    return side === 'CT' ? 'M4A1-S' : 'AK-47';
  };

  let openKillsLeft = openK;
  let openDeathsLeft = openD;
  let earlyDeathsLeft = dryEarly + 1;

  const remappedRounds = roundMeta.map(({ base, idx, won, playerSide }) => {
    const buyType = isOppTeam ? base.enemyBuyType || base.buyType : base.buyType;
    const enemyBuyType = isOppTeam ? base.buyType : base.enemyBuyType || base.buyType;
    const teamEquipmentValue = isOppTeam ? base.enemyEquipmentValue : base.teamEquipmentValue;
    const enemyEquipmentValue = isOppTeam ? base.teamEquipmentValue : base.enemyEquipmentValue;
    const rKills = killsPerRound[idx];
    const rDied = deathsPerRound[idx] > 0;
    const rHs = hsPerRound[idx];
    const weapon = primaryForSide(playerSide, buyType);
    const enemyWeapon = primaryForSide(playerSide === 'CT' ? 'T' : 'CT', enemyBuyType);

    const isOpenKill = rKills > 0 && openKillsLeft > 0 && (idx + playerIdx) % 3 === 0;
    if (isOpenKill) openKillsLeft--;
    const isOpenDeath = !isOpenKill && rDied && openDeathsLeft > 0 && !won;
    if (isOpenDeath) openDeathsLeft--;
    const isEarlyDeath = rDied && earlyDeathsLeft > 0 && (isOpenDeath || !won);
    if (isEarlyDeath) earlyDeathsLeft--;

    const events = [];
    let firstKillSec = null;
    for (let ki = 0; ki < rKills; ki++) {
      const sec = Math.round((16 + ((idx * 7 + ki * 13 + playerIdx * 4) % 58) + ki * 5.2) * 10) / 10;
      if (firstKillSec === null || sec < firstKillSec) firstKillSec = sec;
      events.push({
        type: 'Kill',
        seconds: sec,
        weapon,
        headshot: ki < rHs,
        isOpening: isOpenKill && ki === 0,
        opponent: pickEnemyName(idx + ki + playerIdx),
      });
    }

    let deathSeconds = null;
    if (rDied) {
      deathSeconds = isEarlyDeath
        ? Math.round((13.5 + ((idx * 3 + playerIdx * 2) % 10)) * 10) / 10
        : Math.round(((firstKillSec ?? 28) + 8.5 + ((idx * 5 + playerIdx) % 24)) * 10) / 10;
      events.push({
        type: 'Death',
        seconds: deathSeconds,
        weapon: enemyWeapon,
        headshot: (idx + playerIdx) % 2 === 0,
        isOpening: isOpenDeath,
        opponent: pickEnemyName(idx + playerIdx + 2),
      });
    }

    events.sort((a, b) => a.seconds - b.seconds);
    const firstEv = events[0] || null;

    return {
      ...base,
      playerSide,
      result: won ? 'Win' : 'Loss',
      won,
      buyType,
      enemyBuyType,
      teamEquipmentValue,
      enemyEquipmentValue,
      kills: rKills,
      deaths: rDied ? 1 : 0,
      died: rDied,
      assists: assistsPerRound[idx],
      headshots: rHs,
      damage: damagePerRound[idx],
      weapons: rKills > 0 ? [weapon] : [],
      firstActionSeconds: firstEv ? firstEv.seconds : null,
      firstActionType: firstEv ? firstEv.type : null,
      firstKillSeconds: firstKillSec,
      deathSeconds,
      isEarlyDeath,
      isOpenKill,
      isOpenDeath,
      events,
    };
  });

  const remappedRoundReplays = (MOCK_DEMO_ANALYSIS.roundReplays || []).map((rr) => {
    const flippedSide = isOppTeam
      ? rr.playerSide === 'CT'
        ? 'T'
        : 'CT'
      : rr.playerSide;
    const flippedResult = isOppTeam
      ? rr.result === 'Win'
        ? 'Loss'
        : rr.result === 'Loss'
          ? 'Win'
          : rr.result
      : rr.result;
    return {
      ...rr,
      playerSide: flippedSide,
      result: flippedResult,
      buyType: isOppTeam ? rr.enemyBuyType || rr.buyType : rr.buyType,
      enemyBuyType: isOppTeam ? rr.buyType : rr.enemyBuyType || rr.buyType,
      teamEquipmentValue: isOppTeam ? rr.enemyEquipmentValue : rr.teamEquipmentValue,
      enemyEquipmentValue: isOppTeam ? rr.teamEquipmentValue : rr.enemyEquipmentValue,
      grenades: (rr.grenades || []).map((g) => ({
        ...g,
        isTargetPlayer: g.throwerSteamId === row.steamId,
      })),
    };
  });

  return {
    ...MOCK_DEMO_ANALYSIS,
    steamId: row.steamId,
    playerName: row.name,
    teamScore,
    opponentScore,
    scoreboard: nextScoreboard,
    rounds: remappedRounds,
    roundReplays: remappedRoundReplays,
    summary: {
      ...MOCK_DEMO_ANALYSIS.summary,
      kills: row.kills,
      deaths: row.deaths,
      assists: row.assists,
      kdRatio: row.kdRatio,
      totalDamage,
      adr: row.adr,
      headshots,
      headshotPercentage: row.hsPercent,
      openKills: openK,
      openDeaths: openD,
      openDuelsWinrate: openWr,
      earlyDeathsCount: dryEarly + 1,
      enemiesFlashed: flashed,
      utilityDamage: utilDmg,
      tradeKills,
    },
    personalAnalysis: {
      ...MOCK_DEMO_ANALYSIS.personalAnalysis,
      counterStrafeAccuracyPercent: csPct,
      diedWithGrenadeInHand: nadeHand,
      diedWithUnusedUtilityCount: unusedNades,
      selfFlashCount: selfFlash,
      dryEarlyDeathCount: dryEarly,
      clutchesAttempted: clutchesAtt,
      clutchesWon,
      multiKillRounds: {
        twoKills: Math.max(1, multiKillsTotal - 1),
        threeKills: multiKillsTotal >= 3 ? 1 : 0,
        fourKills: 0,
        fiveKills: 0,
        total: multiKillsTotal,
      },
      skillProfile: {
        aimScore,
        positioningScore,
        utilityScore,
        impactScore,
        breakdown: buildSkillBreakdown({
          hsPct: row.hsPercent,
          csPct,
          adr: row.adr,
          preAimDeg: medianPreAimDeg,
          survivalPct,
          dryEarly,
          overpeeks,
          nadeHand,
          utilDmg,
          flashed,
          unusedNades,
          selfFlash,
          openK,
          openD,
          multiKills: multiKillsTotal,
          clutchesWon,
          clutchesAtt,
          kd: row.kdRatio,
          kastRounds,
          totalRounds,
          kastPct: row.kastPercent,
          survivedRounds,
          tradeKills,
        }),
      },
    },
    advancedAnalytics: {
      ...MOCK_DEMO_ANALYSIS.advancedAnalytics,
      mechanicsBreakdown: {
        ...MOCK_DEMO_ANALYSIS.advancedAnalytics.mechanicsBreakdown,
        avgPreAimDegrees: preAimDeg,
        medianPreAimDegrees: medianPreAimDeg,
        medianPreAimYawDegrees: medianPreAimYaw,
        medianPreAimPitchDegrees: medianPreAimPitch,
      },
      gameSenseAnalytics: {
        ...MOCK_DEMO_ANALYSIS.advancedAnalytics.gameSenseAnalytics,
        kastPercent: row.kastPercent,
        kastRounds,
      },
    },
  };
}

// Sample progress history dataset for Demo Mode on "Мій прогрес" tab
export const MOCK_MATCH_HISTORY = [
  {
    id: 'demo-h8',
    analyzedAtUtc: '2026-12-06T11:20:00Z',
    fileName: 'match730_de_mirage_premier.dem',
    steamId: '76561198084219504',
    playerName: 'PulseRifler',
    mapName: 'de_mirage',
    teamScore: 13,
    opponentScore: 10,
    result: 'Win',
    kills: 24,
    deaths: 16,
    assists: 5,
    kdRatio: 1.5,
    adr: 97.0,
    hsPercent: 54.2,
    kastPercent: 78.3,
    counterStrafePercent: 81.4,
    avgPreAimDegrees: 7.4,
    avgTimeToDamageMs: 326,
    aimScore: 84,
    positioningScore: 76,
    utilityScore: 79,
    impactScore: 88,
    mistakesCount: 6,
  },
  {
    id: 'demo-h7',
    analyzedAtUtc: '2026-12-05T20:45:00Z',
    fileName: 'faceit_de_ancient_ot.dem.zst',
    steamId: '76561198084219504',
    playerName: 'PulseRifler',
    mapName: 'de_ancient',
    teamScore: 16,
    opponentScore: 14,
    result: 'Win',
    kills: 27,
    deaths: 21,
    assists: 6,
    kdRatio: 1.29,
    adr: 91.2,
    hsPercent: 51.9,
    kastPercent: 76.7,
    counterStrafePercent: 80.1,
    avgPreAimDegrees: 7.9,
    avgTimeToDamageMs: 338,
    aimScore: 81,
    positioningScore: 74,
    utilityScore: 75,
    impactScore: 84,
    mistakesCount: 7,
  },
  {
    id: 'demo-h6',
    analyzedAtUtc: '2026-12-04T19:10:00Z',
    fileName: 'match730_de_inferno.dem.bz2',
    steamId: '76561198084219504',
    playerName: 'PulseRifler',
    mapName: 'de_inferno',
    teamScore: 10,
    opponentScore: 13,
    result: 'Loss',
    kills: 18,
    deaths: 17,
    assists: 4,
    kdRatio: 1.06,
    adr: 82.4,
    hsPercent: 48.0,
    kastPercent: 69.6,
    counterStrafePercent: 77.5,
    avgPreAimDegrees: 8.6,
    avgTimeToDamageMs: 362,
    aimScore: 75,
    positioningScore: 68,
    utilityScore: 72,
    impactScore: 74,
    mistakesCount: 9,
  },
  {
    id: 'demo-h5',
    analyzedAtUtc: '2026-12-03T22:05:00Z',
    fileName: 'faceit_de_mirage_02.dem.zst',
    steamId: '76561198084219504',
    playerName: 'PulseRifler',
    mapName: 'de_mirage',
    teamScore: 13,
    opponentScore: 7,
    result: 'Win',
    kills: 21,
    deaths: 12,
    assists: 5,
    kdRatio: 1.75,
    adr: 102.5,
    hsPercent: 57.1,
    kastPercent: 85.0,
    counterStrafePercent: 82.8,
    avgPreAimDegrees: 6.9,
    avgTimeToDamageMs: 318,
    aimScore: 87,
    positioningScore: 81,
    utilityScore: 76,
    impactScore: 91,
    mistakesCount: 4,
  },
  {
    id: 'demo-h4',
    analyzedAtUtc: '2026-12-02T18:30:00Z',
    fileName: 'match730_de_dust2.dem',
    steamId: '76561198084219504',
    playerName: 'PulseRifler',
    mapName: 'de_dust2',
    teamScore: 8,
    opponentScore: 13,
    result: 'Loss',
    kills: 15,
    deaths: 17,
    assists: 3,
    kdRatio: 0.88,
    adr: 74.1,
    hsPercent: 46.7,
    kastPercent: 66.7,
    counterStrafePercent: 74.2,
    avgPreAimDegrees: 9.2,
    avgTimeToDamageMs: 389,
    aimScore: 71,
    positioningScore: 62,
    utilityScore: 64,
    impactScore: 66,
    mistakesCount: 11,
  },
  {
    id: 'demo-h3',
    analyzedAtUtc: '2026-12-01T21:15:00Z',
    fileName: 'faceit_de_anubis.dem.zst',
    steamId: '76561198084219504',
    playerName: 'PulseRifler',
    mapName: 'de_anubis',
    teamScore: 13,
    opponentScore: 9,
    result: 'Win',
    kills: 19,
    deaths: 15,
    assists: 6,
    kdRatio: 1.27,
    adr: 86.3,
    hsPercent: 52.6,
    kastPercent: 72.7,
    counterStrafePercent: 76.0,
    avgPreAimDegrees: 8.8,
    avgTimeToDamageMs: 374,
    aimScore: 76,
    positioningScore: 70,
    utilityScore: 71,
    impactScore: 79,
    mistakesCount: 8,
  },
  {
    id: 'demo-h2',
    analyzedAtUtc: '2026-11-30T17:40:00Z',
    fileName: 'match730_de_inferno_01.dem.bz2',
    steamId: '76561198084219504',
    playerName: 'PulseRifler',
    mapName: 'de_inferno',
    teamScore: 13,
    opponentScore: 11,
    result: 'Win',
    kills: 17,
    deaths: 17,
    assists: 5,
    kdRatio: 1.0,
    adr: 77.8,
    hsPercent: 47.1,
    kastPercent: 70.8,
    counterStrafePercent: 71.8,
    avgPreAimDegrees: 9.8,
    avgTimeToDamageMs: 405,
    aimScore: 69,
    positioningScore: 65,
    utilityScore: 67,
    impactScore: 72,
    mistakesCount: 10,
  },
  {
    id: 'demo-h1',
    analyzedAtUtc: '2026-11-29T19:00:00Z',
    fileName: 'match730_de_mirage_00.dem',
    steamId: '76561198084219504',
    playerName: 'PulseRifler',
    mapName: 'de_mirage',
    teamScore: 9,
    opponentScore: 13,
    result: 'Loss',
    kills: 14,
    deaths: 18,
    assists: 2,
    kdRatio: 0.78,
    adr: 68.5,
    hsPercent: 42.9,
    kastPercent: 63.6,
    counterStrafePercent: 68.4,
    avgPreAimDegrees: 10.6,
    avgTimeToDamageMs: 424,
    aimScore: 64,
    positioningScore: 59,
    utilityScore: 58,
    impactScore: 61,
    mistakesCount: 13,
  },
];
