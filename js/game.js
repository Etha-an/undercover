// Logique pure du jeu Undercover (aucun accès au DOM ni au stockage).

export const ROLES = {
  civil: { label: 'Civil', plural: 'Civils' },
  undercover: { label: 'Undercover', plural: 'Undercover' },
  mrwhite: { label: 'Mr. White', plural: 'Mr. White' },
};

export const MIN_PLAYERS = 3;

/** Nombre maximal d'infiltrés : il faut toujours au moins 1 civil de plus qu'eux. */
export function maxInfiltrators(n) {
  return Math.max(0, Math.floor((n - 1) / 2));
}

/** Répartition suggérée selon le nombre de joueurs. */
export function suggestRoles(n) {
  if (n < MIN_PLAYERS) return { uc: 1, mw: 0 };
  let uc, mw;
  if (n <= 4) { uc = 1; mw = 0; }
  else if (n <= 6) { uc = 1; mw = 1; }
  else if (n <= 8) { uc = 2; mw = 1; }
  else if (n <= 11) { uc = 3; mw = 1; }
  else { uc = Math.round(n * 0.25); mw = n >= 15 ? 2 : 1; }
  return clampRoles(n, uc, mw);
}

/** Ramène une répartition dans les limites autorisées. */
export function clampRoles(n, uc, mw) {
  const max = maxInfiltrators(n);
  uc = Math.max(0, uc | 0);
  mw = Math.max(0, mw | 0);
  while (uc + mw > max) {
    if (mw > 0 && mw >= uc) mw--; else uc--;
  }
  if (n >= MIN_PLAYERS && uc + mw === 0) uc = 1;
  return { uc, mw };
}

export function rolesAreValid(n, uc, mw) {
  return n >= MIN_PLAYERS && uc >= 0 && mw >= 0 && uc + mw >= 1 && uc + mw <= maxInfiltrators(n);
}

export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Crée une partie.
 * @param {string[]} names joueurs, dans l'ordre de distribution du téléphone
 * @param {{a:string,b:string,id:string,categoryId:string}} pair
 */
export function createGame(names, uc, mw, pair, rng = Math.random) {
  const n = names.length;
  if (!rolesAreValid(n, uc, mw)) throw new Error('Répartition des rôles invalide');
  const roles = shuffle(
    [...Array(uc).fill('undercover'), ...Array(mw).fill('mrwhite'), ...Array(n - uc - mw).fill('civil')],
    rng,
  );
  const swap = rng() < 0.5;
  const civilWord = swap ? pair.b : pair.a;
  const undercoverWord = swap ? pair.a : pair.b;
  const players = names.map((name, i) => ({
    name,
    role: roles[i],
    word: roles[i] === 'civil' ? civilWord : roles[i] === 'undercover' ? undercoverWord : null,
    alive: true,
    eliminatedRound: null,
  }));
  return {
    players,
    civilWord,
    undercoverWord,
    pairId: pair.id,
    categoryId: pair.categoryId,
    phase: 'distribute',
    distributeIndex: 0,
    round: 1,
    order: speakingOrder(players, rng),
    lastEliminated: null,
    result: null,
  };
}

/** Ordre de passage aléatoire des joueurs en vie ; Mr. White n'est jamais premier. */
export function speakingOrder(players, rng = Math.random) {
  const alive = players.map((p, i) => i).filter((i) => players[i].alive);
  const order = shuffle(alive, rng);
  if (order.length && players[order[0]].role === 'mrwhite') {
    const k = order.findIndex((i) => players[i].role !== 'mrwhite');
    if (k > 0) [order[0], order[k]] = [order[k], order[0]];
  }
  return order;
}

/** Retourne null si la partie continue, sinon le camp gagnant : 'civils' ou 'infiltres'. */
export function checkWinner(players) {
  const alive = players.filter((p) => p.alive);
  const civils = alive.filter((p) => p.role === 'civil').length;
  const infiltres = alive.length - civils;
  if (infiltres === 0) return 'civils';
  if (civils <= 1) return 'infiltres';
  return null;
}

/** Indices des joueurs gagnants pour un camp donné. */
export function winnersOf(players, camp, mrWhiteIndex = null) {
  if (camp === 'mrwhite') return [mrWhiteIndex];
  return players
    .map((p, i) => i)
    .filter((i) => {
      const p = players[i];
      if (camp === 'civils') return p.role === 'civil';
      return p.role === 'undercover' || (p.role === 'mrwhite' && p.alive);
    });
}

// ---------- Comparaison des mots ----------

const ARTICLES = /^(le|la|les|l|un|une|des|du|de la|de l|de|d|the|a|an)\s+/;

export function normalizeWord(s) {
  let t = String(s || '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’'`]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  let prev;
  do { prev = t; t = t.replace(ARTICLES, ''); } while (t !== prev);
  return t.replace(/\s/g, '');
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** Vrai si la proposition de Mr. White correspond au mot des civils (avec tolérance). */
export function isCloseGuess(guess, target) {
  const g = normalizeWord(guess);
  const t = normalizeWord(target);
  if (!g || !t) return false;
  if (g === t) return true;
  const tolerance = t.length <= 3 ? 0 : t.length <= 5 ? 1 : 2;
  return levenshtein(g, t) <= tolerance;
}

/** Identifiant stable d'une paire, indépendant de l'ordre des deux mots. */
export function pairKey(a, b) {
  return [normalizeWord(a), normalizeWord(b)].sort().join('|');
}

/**
 * Choisit une paire au hasard dans le pool en évitant les paires déjà jouées.
 * @returns {{pair: object|null, reset: boolean}} reset = vrai si toutes avaient déjà été jouées
 */
export function pickPair(pool, playedIds, rng = Math.random) {
  if (!pool.length) return { pair: null, reset: false };
  const played = new Set(playedIds);
  const fresh = pool.filter((p) => !played.has(p.id));
  const reset = fresh.length === 0;
  // Après remise à zéro, on évite de retomber sur la dernière paire jouée.
  const last = playedIds[playedIds.length - 1];
  const from = !reset ? fresh : pool.length > 1 ? pool.filter((p) => p.id !== last) : pool;
  return { pair: from[Math.floor(rng() * from.length)], reset };
}
