import * as G from './game.js';
import { BUILTIN_CATEGORIES, FAMILIES } from './words.js';
import { load, save, uid } from './storage.js';
import { sfx, setSoundEnabled, unlockAudio } from './sound.js';

// ======================================================================
// État
// ======================================================================

const S = {
  players: load('players', []),
  recent: load('recentPlayers', []),
  settings: { uc: 1, mw: 0, rolesManual: false, excluded: [], sound: true, ...load('settings', {}) },
  customCategories: load('customCategories', []),
  customPairs: load('customPairs', []),
  hidden: load('hiddenPairs', []),
  played: load('playedPairs', []),
  game: load('currentGame', null),
};

const STORE_KEYS = {
  players: 'players', recent: 'recentPlayers', settings: 'settings',
  customCategories: 'customCategories', customPairs: 'customPairs',
  hidden: 'hiddenPairs', played: 'playedPairs', game: 'currentGame',
};
function persist(...keys) { keys.forEach((k) => save(STORE_KEYS[k], S[k])); }

let screen = S.game && S.game.phase !== 'end' ? 'game' : 'home';
let ui = {}; // état d'affichage temporaire (non sauvegardé)

setSoundEnabled(S.settings.sound);

const app = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const toastEl = document.getElementById('toast');

// ======================================================================
// Utilitaires
// ======================================================================

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
const ROLE_LABEL = { civil: 'Civil', undercover: 'Undercover', mrwhite: 'Mr. White' };
const ROLE_EMOJI = { civil: '🙂', undercover: '🕵️', mrwhite: '🎩' };

let toastTimer;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function saveGame() { persist('game'); }

// ======================================================================
// Catégories & paires
// ======================================================================

function allCategories() {
  return [
    ...BUILTIN_CATEGORIES,
    ...S.customCategories.map((c) => ({ ...c, emoji: '⭐', builtin: false, pairs: [] })),
  ];
}

function categoryById(id) { return allCategories().find((c) => c.id === id); }

/** Paires jouables d'une catégorie : fournies (non masquées) + perso. */
function pairsOf(cat) {
  const hidden = new Set(S.hidden);
  const builtin = cat.pairs
    .map(([a, b]) => ({ id: G.pairKey(a, b), a, b, categoryId: cat.id }))
    .filter((p) => !hidden.has(p.id));
  const custom = S.customPairs.filter((p) => p.categoryId === cat.id).map((p) => ({ ...p }));
  return [...builtin, ...custom];
}

function isIncluded(catId) { return !S.settings.excluded.includes(catId); }

function selectedPool() {
  return allCategories().filter((c) => isIncluded(c.id)).flatMap(pairsOf);
}

function categoriesLabel() {
  const cats = allCategories();
  const inc = cats.filter((c) => isIncluded(c.id));
  if (inc.length === cats.length) return 'Toutes les catégories';
  if (inc.length === 0) return 'Aucune catégorie';
  for (const fam of Object.keys(FAMILIES)) {
    const famCats = cats.filter((c) => c.family === fam);
    if (inc.length === famCats.length && inc.every((c) => c.family === fam)) return FAMILIES[fam];
  }
  if (inc.length === 1) return `${inc[0].emoji} ${inc[0].name}`;
  return plural(inc.length, 'catégorie', 'catégories');
}

// ======================================================================
// Joueurs & rôles
// ======================================================================

function syncRoles() {
  const n = S.players.length;
  const r = S.settings.rolesManual
    ? G.clampRoles(n, S.settings.uc, S.settings.mw)
    : G.suggestRoles(n);
  S.settings.uc = r.uc;
  S.settings.mw = r.mw;
  persist('settings');
}

function addPlayer(name) {
  name = name.trim().replace(/\s+/g, ' ');
  if (!name) return false;
  if (S.players.some((p) => p.toLowerCase() === name.toLowerCase())) {
    toast(`${name} est déjà dans la partie`);
    return false;
  }
  S.players.push(name);
  S.recent = [name, ...S.recent.filter((r) => r.toLowerCase() !== name.toLowerCase())].slice(0, 40);
  persist('players', 'recent');
  syncRoles();
  return true;
}

function removePlayer(i) {
  S.players.splice(i, 1);
  persist('players');
  syncRoles();
}

function roleSummary(n, uc, mw) {
  const civ = n - uc - mw;
  const parts = [plural(Math.max(civ, 0), 'civil', 'civils'), `${uc} Undercover`];
  if (mw > 0) parts.push(`${mw} Mr. White`);
  return parts.join(' · ');
}

// ======================================================================
// Démarrage d'une partie
// ======================================================================

function startGame(names, uc, mw) {
  const pool = selectedPool();
  if (!pool.length) { toast('Aucune paire de mots dans les catégories choisies'); return; }
  const { pair, reset } = G.pickPair(pool, S.played);
  if (reset) {
    const ids = new Set(pool.map((p) => p.id));
    S.played = S.played.filter((id) => !ids.has(id));
    toast('Toutes les paires de ces catégories ont été jouées : on recommence !');
  }
  S.played.push(pair.id);
  persist('played');
  S.game = G.createGame(names, uc, mw, pair);
  saveGame();
  ui = {};
  screen = 'game';
  sfx.flip();
  render();
}

function aliveCount() { return S.game.players.filter((p) => p.alive).length; }

function finishGame(camp, mrWhiteIndex = null) {
  const g = S.game;
  g.result = { camp, winners: G.winnersOf(g.players, camp, mrWhiteIndex) };
  g.phase = 'end';
  saveGame();
  sfx.victory();
  render();
}

function nextRoundOrFinish() {
  const g = S.game;
  g.guess = null;
  const winner = G.checkWinner(g.players);
  if (winner) { finishGame(winner); return; }
  g.round += 1;
  g.order = G.speakingOrder(g.players);
  g.phase = 'round';
  saveGame();
  render();
}

// ======================================================================
// Écrans
// ======================================================================

const screens = {};

screens.home = () => {
  const n = S.players.length;
  const { uc, mw } = S.settings;
  const max = G.maxInfiltrators(n);
  const pool = selectedPool();
  const played = new Set(S.played);
  const fresh = pool.filter((p) => !played.has(p.id)).length;
  const chips = S.recent.filter((r) => !S.players.some((p) => p.toLowerCase() === r.toLowerCase()));
  const canStart = n >= G.MIN_PLAYERS && pool.length > 0 && G.rolesAreValid(n, uc, mw);
  const g = S.game;
  const inProgress = g && g.phase !== 'end';

  return `
  <section class="screen">
    <div class="topbar">
      <h1 class="logo">Under<span>cover</span></h1>
      <button class="icon-btn" data-action="toggle-sound" aria-label="Son">${S.settings.sound ? '🔊' : '🔇'}</button>
    </div>

    ${inProgress ? `
    <div class="banner">
      <div><b>Partie en cours</b> <span class="muted">· ${g.phase === 'distribute' ? 'distribution des mots' : `tour ${g.round}`} · ${plural(aliveCount(), 'joueur', 'joueurs')} en jeu</span></div>
      <div class="btn-row">
        <button class="btn primary" data-action="resume">Reprendre</button>
        <button class="btn danger" data-action="abandon">Abandonner</button>
      </div>
    </div>` : ''}

    <div class="card">
      <h3>Joueurs <small>${n}</small></h3>
      <form class="add-row" data-form="add-player" autocomplete="off">
        <input id="player-input" class="input" name="name" placeholder="Prénom du joueur" maxlength="20" autocomplete="off" autocorrect="off" enterkeyhint="done">
        <button class="btn primary" type="submit">Ajouter</button>
      </form>
      ${n ? `<ul class="player-list">${S.players.map((p, i) => `
        <li><span class="num">${i + 1}</span><span class="name">${esc(p)}</span>
          <button class="mini-btn" data-action="move-player" data-idx="${i}" aria-label="Monter" ${i === 0 ? 'disabled style="opacity:.2"' : ''}>↑</button>
          <button class="mini-btn" data-action="remove-player" data-idx="${i}" aria-label="Retirer">✕</button>
        </li>`).join('')}</ul>` : ''}
      ${chips.length ? `
        <div class="summary-line"><span>Joueurs récents</span><button class="link-btn small" data-action="clear-recent">Effacer</button></div>
        <div class="chips" style="margin-top:4px">${chips.map((c) => `<button class="chip" data-action="add-recent" data-name="${esc(c)}">+ ${esc(c)}</button>`).join('')}</div>` : ''}
      ${n > 0 && n < G.MIN_PLAYERS ? `<p class="muted small" style="margin:10px 0 0">Il faut au moins ${G.MIN_PLAYERS} joueurs.</p>` : ''}
    </div>

    <div class="card">
      <h3>Rôles</h3>
      <div class="role-row">
        <span class="label"><span class="dot undercover"></span>Undercover</span>
        <div class="stepper">
          <button data-action="role" data-role="uc" data-delta="-1" ${uc <= 0 || uc + mw <= 1 ? 'disabled' : ''}>−</button>
          <output>${uc}</output>
          <button data-action="role" data-role="uc" data-delta="1" ${uc + mw >= max ? 'disabled' : ''}>+</button>
        </div>
      </div>
      <div class="role-row">
        <span class="label"><span class="dot mrwhite"></span>Mr. White</span>
        <div class="stepper">
          <button data-action="role" data-role="mw" data-delta="-1" ${mw <= 0 || uc + mw <= 1 ? 'disabled' : ''}>−</button>
          <output>${mw}</output>
          <button data-action="role" data-role="mw" data-delta="1" ${uc + mw >= max ? 'disabled' : ''}>+</button>
        </div>
      </div>
      <div class="summary-line">
        <span>${n >= G.MIN_PLAYERS ? roleSummary(n, uc, mw) : 'Ajoute des joueurs'}</span>
        ${S.settings.rolesManual ? '<button class="link-btn small" data-action="roles-auto">Suggestion</button>' : '<span class="small">Suggestion auto</span>'}
      </div>
    </div>

    <div class="card">
      <h3>Mots</h3>
      <button class="btn cat-btn" data-action="go" data-to="categories">
        <span>${esc(categoriesLabel())}<br><span class="muted small">${plural(pool.length, 'paire', 'paires')} · ${fresh} jamais jouée${fresh > 1 ? 's' : ''}</span></span>
        <span class="chev">›</span>
      </button>
    </div>

    <button class="btn primary big" data-action="start" ${canStart ? '' : 'disabled'}>Lancer la partie</button>
    ${n >= G.MIN_PLAYERS && !pool.length ? '<p class="muted small center" style="margin:-6px 0 0">Aucun mot disponible : coche au moins une catégorie.</p>' : ''}

    <div class="footer-links">
      <button class="link-btn" data-action="go" data-to="words">📝 Mes mots</button>
      <button class="link-btn" data-action="go" data-to="rules">📖 Règles</button>
    </div>
  </section>`;
};

screens.categories = () => {
  const cats = allCategories();
  const incCount = cats.filter((c) => isIncluded(c.id)).length;
  const allState = incCount === cats.length ? 'checked' : incCount === 0 ? '' : 'indeterminate';
  const pool = selectedPool();

  const sw = (toggle, state) => `
    <label class="switch"><input type="checkbox" data-toggle="${toggle}" ${state === 'checked' ? 'checked' : ''} ${state === 'indeterminate' ? 'data-indeterminate="1"' : ''}><span></span></label>`;

  const famBlock = (fam) => {
    const list = cats.filter((c) => c.family === fam);
    const inc = list.filter((c) => isIncluded(c.id)).length;
    const st = inc === list.length ? 'checked' : inc === 0 ? '' : 'indeterminate';
    return `
    <div class="card">
      <div class="toggle-row">
        <div class="grow"><b style="font-size:18px">${FAMILIES[fam]}</b><span class="muted small">${plural(list.reduce((s, c) => s + pairsOf(c).length, 0), 'paire', 'paires')}</span></div>
        ${sw('family:' + fam, st)}
      </div>
      ${list.map((c) => `
      <div class="toggle-row">
        <span class="emoji">${c.emoji}</span>
        <div class="grow"><b>${esc(c.name)}${c.builtin ? '' : '<span class="tag">perso</span>'}</b><span class="muted small">${plural(pairsOf(c).length, 'paire', 'paires')}</span></div>
        ${sw('cat:' + c.id, isIncluded(c.id) ? 'checked' : '')}
      </div>`).join('')}
    </div>`;
  };

  return `
  <section class="screen">
    <div class="topbar">
      <button class="icon-btn" data-action="go" data-to="home" aria-label="Retour">‹</button>
      <h2>Catégories</h2>
    </div>
    <div class="card">
      <div class="toggle-row">
        <span class="emoji">🎲</span>
        <div class="grow"><b>Tout</b><span class="muted small">Toutes les catégories mélangées</span></div>
        ${sw('all', allState)}
      </div>
    </div>
    ${famBlock('commun')}
    ${famBlock('propre')}
    <button class="btn primary big" data-action="go" data-to="home">Valider · ${plural(pool.length, 'paire', 'paires')}</button>
  </section>`;
};

function categoryOptions(selectedId) {
  const cats = allCategories();
  return Object.keys(FAMILIES).map((fam) => `
    <optgroup label="${FAMILIES[fam]}">
      ${cats.filter((c) => c.family === fam).map((c) => `<option value="${esc(c.id)}" ${c.id === selectedId ? 'selected' : ''}>${c.emoji} ${esc(c.name)}</option>`).join('')}
    </optgroup>`).join('') + '<option value="__new">➕ Nouvelle catégorie…</option>';
}

function builtinListHtml() {
  const q = G.normalizeWord(ui.search || '');
  const hidden = new Set(S.hidden);
  return BUILTIN_CATEGORIES.map((c) => {
    let pairs = c.pairs.map(([a, b]) => ({ a, b, id: G.pairKey(a, b) }));
    if (q) pairs = pairs.filter((p) => G.normalizeWord(p.a).includes(q) || G.normalizeWord(p.b).includes(q));
    if (q && !pairs.length) return '';
    const visible = pairs.filter((p) => !hidden.has(p.id)).length;
    return `
    <details class="cat" ${q ? 'open' : ''}>
      <summary><span>${c.emoji}</span>${esc(c.name)}<span class="count">${visible}/${pairs.length}</span></summary>
      <div class="body">${pairs.map((p) => `
        <div class="pair-row ${hidden.has(p.id) ? 'hidden' : ''}" data-pair-row="${esc(p.id)}">
          <span class="txt">${esc(p.a)}<i>/</i>${esc(p.b)}</span>
          <button class="mini-btn" data-action="toggle-hide" data-id="${esc(p.id)}" aria-label="Masquer ou afficher">${hidden.has(p.id) ? '🚫' : '👁'}</button>
        </div>`).join('')}
      </div>
    </details>`;
  }).join('') || '<p class="empty">Aucun résultat.</p>';
}

screens.words = () => {
  const editing = ui.editPairId ? S.customPairs.find((p) => p.id === ui.editPairId) : null;
  const defaultCat = editing ? editing.categoryId : (ui.lastCat || S.customCategories[0]?.id || 'objets');
  const cats = allCategories();
  const byCat = cats
    .map((c) => ({ c, pairs: S.customPairs.filter((p) => p.categoryId === c.id) }))
    .filter((x) => x.pairs.length);

  return `
  <section class="screen">
    <div class="topbar">
      <button class="icon-btn" data-action="go" data-to="home" aria-label="Retour">‹</button>
      <h2>Mes mots</h2>
    </div>

    <div class="card">
      <h3>${editing ? 'Modifier la paire' : 'Ajouter une paire'}</h3>
      <form class="form-grid" data-form="pair" autocomplete="off">
        <div class="add-row">
          <input class="input" name="a" placeholder="Mot 1" maxlength="40" value="${esc(editing?.a || '')}" autocomplete="off">
          <input class="input" name="b" placeholder="Mot 2" maxlength="40" value="${esc(editing?.b || '')}" autocomplete="off">
        </div>
        <select class="input" name="cat" data-change="cat-select">${categoryOptions(defaultCat)}</select>
        <div class="form-grid" id="new-cat-fields" hidden>
          <input class="input" name="newCatName" placeholder="Nom de la nouvelle catégorie" maxlength="30">
          <select class="input" name="newCatFamily">
            <option value="commun">Noms communs</option>
            <option value="propre">Noms propres</option>
          </select>
        </div>
        <p class="muted small" style="margin:0">Choisis deux mots proches (ex. Chat / Tigre) : l'un ira aux civils, l'autre aux Undercover, tiré au hasard.</p>
        <div class="btn-row">
          ${editing ? '<button class="btn" type="button" data-action="cancel-edit">Annuler</button>' : ''}
          <button class="btn primary" type="submit">${editing ? 'Enregistrer' : 'Ajouter'}</button>
        </div>
      </form>
    </div>

    <div class="card">
      <h3>Mes paires <small>${S.customPairs.length}</small></h3>
      ${byCat.length ? byCat.map(({ c, pairs }) => `
        <p class="muted small" style="margin:10px 0 6px">${c.emoji} ${esc(c.name)}</p>
        ${pairs.map((p) => `
        <div class="pair-row">
          <span class="txt">${esc(p.a)}<i>/</i>${esc(p.b)}</span>
          <button class="mini-btn" data-action="edit-pair" data-id="${p.id}" aria-label="Modifier">✏️</button>
          <button class="mini-btn" data-action="delete-pair" data-id="${p.id}" aria-label="Supprimer">🗑</button>
        </div>`).join('')}`).join('') : '<p class="empty">Aucune paire perso pour l\'instant.</p>'}
    </div>

    ${S.customCategories.length ? `
    <div class="card">
      <h3>Mes catégories</h3>
      ${S.customCategories.map((c) => `
        <div class="pair-row">
          <span class="txt">⭐ ${esc(c.name)} <span class="muted small">· ${FAMILIES[c.family]} · ${S.customPairs.filter((p) => p.categoryId === c.id).length}</span></span>
          <button class="mini-btn" data-action="rename-cat" data-id="${c.id}" aria-label="Renommer">✏️</button>
          <button class="mini-btn" data-action="delete-cat" data-id="${c.id}" aria-label="Supprimer">🗑</button>
        </div>`).join('')}
    </div>` : ''}

    <div class="card">
      <h3>Mots fournis <small>${S.hidden.length ? `${S.hidden.length} masquée${S.hidden.length > 1 ? 's' : ''}` : ''}</small></h3>
      <p class="muted small" style="margin:0 0 10px">Touche 👁 pour masquer une paire que tu n'aimes pas.</p>
      <input class="input" style="width:100%;margin-bottom:6px" data-input="search" placeholder="🔍 Rechercher un mot" value="${esc(ui.search || '')}" autocomplete="off">
      <div id="builtin-list">${builtinListHtml()}</div>
    </div>
  </section>`;
};

screens.rules = () => `
  <section class="screen rules">
    <div class="topbar">
      <button class="icon-btn" data-action="go" data-to="home" aria-label="Retour">‹</button>
      <h2>Règles</h2>
    </div>
    <div class="card">
      <h3>Les rôles</h3>
      <ul>
        <li><span class="dot civil"></span> <b>Civils</b> : ils ont tous le même mot.</li>
        <li><span class="dot undercover"></span> <b>Undercover</b> : ils ont un mot proche, mais différent. Ils ne savent pas qu'ils sont Undercover !</li>
        <li><span class="dot mrwhite"></span> <b>Mr. White</b> : il n'a aucun mot et doit bluffer.</li>
      </ul>
    </div>
    <div class="card">
      <h3>Déroulement</h3>
      <ul>
        <li>On se passe le téléphone : chacun découvre son mot en secret.</li>
        <li>À chaque tour, l'app donne un ordre de passage. Chacun dit <b>un mot</b> (ou une courte phrase) en rapport avec son mot, sans le dire.</li>
        <li>Mr. White ne commence jamais.</li>
        <li>On débat, puis on vote à voix haute. Le joueur éliminé révèle son rôle (pas son mot).</li>
        <li>Un joueur a oublié son mot ? « Revoir mon mot » pendant le tour.</li>
      </ul>
    </div>
    <div class="card">
      <h3>Victoire</h3>
      <ul>
        <li><b>Civils</b> : tous les Undercover et Mr. White sont éliminés.</li>
        <li><b>Infiltrés</b> (Undercover + Mr. White encore en jeu) : il ne reste plus qu'un seul civil.</li>
        <li><b>Mr. White</b> : s'il est éliminé, il a une chance de deviner le mot des civils. S'il trouve, il gagne seul !</li>
      </ul>
    </div>
    <button class="btn primary big" data-action="go" data-to="home">Compris !</button>
  </section>`;

// ---------- Écrans de partie ----------

const gameTopbar = (title) => `
  <div class="topbar">
    <button class="icon-btn" data-action="go" data-to="home" aria-label="Accueil">⌂</button>
    <h2>${title}</h2>
  </div>`;

function wordCardHtml(p) {
  if (p.role === 'mrwhite') {
    return `
    <div class="word-card mrwhite">
      <div class="label">Ton rôle</div>
      <div class="word">🎩 Mr. White</div>
      <div class="hint">Tu n'as pas de mot. Écoute bien les autres et bluffe !</div>
    </div>`;
  }
  return `
  <div class="word-card">
    <div class="label">Ton mot</div>
    <div class="word">${esc(p.word)}</div>
    <div class="hint">Ne le dis à personne !</div>
  </div>`;
}

screens.game_distribute = () => {
  const g = S.game;
  const p = g.players[g.distributeIndex];
  const step = `<div class="step-indicator">Distribution · ${g.distributeIndex + 1} / ${g.players.length}</div>`;
  if (!ui.cardShown) {
    return `
    <section class="screen">
      ${gameTopbar('')}
      ${step}
      <div class="pass-screen">
        <div class="phone">📱</div>
        <div class="muted">Passe le téléphone à</div>
        <div class="big-name">${esc(p.name)}</div>
        <div class="muted small">Les autres, ne regardez pas !</div>
      </div>
      <button class="btn primary big" data-action="reveal-card">C'est moi, voir mon mot</button>
    </section>`;
  }
  return `
  <section class="screen">
    ${gameTopbar('')}
    ${step}
    <div class="pass-screen">
      <div class="big-name" style="font-size:28px">${esc(p.name)}</div>
      ${wordCardHtml(p)}
    </div>
    <button class="btn primary big" data-action="hide-card">J'ai retenu, cacher</button>
  </section>`;
};

screens.game_round = () => {
  const g = S.game;
  const out = g.players.filter((p) => !p.alive);
  return `
  <section class="screen">
    ${gameTopbar(`Tour ${g.round}`)}
    <div class="card">
      <h3>Ordre de passage <small>${plural(aliveCount(), 'joueur', 'joueurs')}</small></h3>
      <p class="muted small" style="margin:-4px 0 12px">Chacun donne un indice sur son mot, à tour de rôle.</p>
      <ol class="order-list">
        ${g.order.map((i, k) => `<li><span class="pos">${k + 1}</span>${esc(g.players[i].name)}</li>`).join('')}
      </ol>
    </div>
    ${out.length ? `
    <div class="card">
      <h3>Éliminés</h3>
      <div class="out-list">${out.map((p) => `<span class="out-pill"><span class="dot ${p.role}"></span>${esc(p.name)} · ${ROLE_LABEL[p.role]}</span>`).join('')}</div>
    </div>` : ''}
    <div class="spacer"></div>
    <button class="btn" data-action="recheck">👀 Revoir mon mot</button>
    <button class="btn primary big" data-action="go-vote">Passer au vote</button>
  </section>`;
};

screens.game_vote = () => {
  const g = S.game;
  const sel = ui.voteSelected;
  const alive = g.players.map((p, i) => i).filter((i) => g.players[i].alive);
  return `
  <section class="screen">
    <div class="topbar">
      <button class="icon-btn" data-action="back-round" aria-label="Retour">‹</button>
      <h2>Vote · tour ${g.round}</h2>
    </div>
    <p class="muted" style="margin:0">Votez à voix haute, puis touchez le joueur éliminé.</p>
    <div class="vote-grid">
      ${alive.map((i) => `<button class="${sel === i ? 'selected' : ''}" data-action="select-vote" data-idx="${i}">${esc(g.players[i].name)}</button>`).join('')}
    </div>
    <div class="spacer"></div>
    <button class="btn danger big" data-action="confirm-vote" ${sel == null ? 'disabled' : ''}>
      ${sel == null ? 'Choisis un joueur' : `Éliminer ${esc(g.players[sel].name)}`}
    </button>
  </section>`;
};

screens.game_reveal = () => {
  const g = S.game;
  const p = g.players[g.lastEliminated];
  const suspense = ui.revealStage === 'suspense';
  const winner = G.checkWinner(g.players);
  const flavor = {
    civil: 'Aïe, un civil de moins…',
    undercover: 'Bien joué, un Undercover démasqué !',
    mrwhite: 'Mr. White est démasqué… mais il a une dernière chance !',
  }[p.role];
  let action = '';
  if (!suspense) {
    if (p.role === 'mrwhite') action = '<button class="btn primary big" data-action="go-guess">Mr. White tente de deviner</button>';
    else if (winner) action = '<button class="btn primary big" data-action="finish">Voir le résultat</button>';
    else action = '<button class="btn primary big" data-action="next-round">Tour suivant</button>';
  }
  return `
  <section class="screen">
    ${gameTopbar('Élimination')}
    <div class="reveal">
      <div class="who">${esc(p.name)}</div>
      <div class="was">était…</div>
      ${suspense
        ? '<div class="suspense" style="margin-top:30px">🥁 🥁 🥁</div>'
        : `<div class="emoji-big">${ROLE_EMOJI[p.role]}</div>
           <div class="role-big role-${p.role}">${ROLE_LABEL[p.role].toUpperCase()}</div>
           <p class="muted">${flavor}</p>
           ${p.role !== 'mrwhite' && !winner ? `<p class="muted small">Encore ${plural(aliveCount(), 'joueur', 'joueurs')} en jeu</p>` : ''}`}
    </div>
    ${action}
  </section>`;
};

screens.game_guess = () => {
  const g = S.game;
  const p = g.players[g.lastEliminated];
  const guess = g.guess;
  let body;
  if (!guess) {
    body = `
      <form class="form-grid" data-form="guess" autocomplete="off">
        <input class="input" id="guess-input" name="guess" placeholder="Le mot des civils" maxlength="40" autocomplete="off" autocorrect="off" autocapitalize="off" enterkeyhint="done">
        <button class="btn primary big" type="submit">Valider</button>
      </form>`;
  } else if (guess.ok) {
    body = `
      <div class="card center">
        <div style="font-size:22px;font-weight:700">« ${esc(guess.text)} »</div>
        <div style="color:var(--success);font-weight:700;margin-top:6px">✅ Réponse acceptée</div>
        <p class="muted small" style="margin:8px 0 0">Les civils, confirmez que c'est bien votre mot.</p>
      </div>
      <button class="btn primary big" data-action="guess-confirm">Oui, Mr. White gagne !</button>
      <button class="btn ghost" data-action="guess-refuse">Non, ce n'est pas le mot</button>`;
  } else {
    body = `
      <div class="card center">
        <div style="font-size:22px;font-weight:700">« ${esc(guess.text)} »</div>
        <div style="color:var(--danger);font-weight:700;margin-top:6px">❌ Raté !</div>
      </div>
      <button class="btn primary big" data-action="guess-continue">Continuer</button>
      <button class="btn ghost small" data-action="guess-confirm">En fait c'était bon, valider quand même</button>`;
  }
  return `
  <section class="screen">
    ${gameTopbar('Dernière chance')}
    <div class="pass-screen" style="flex:none;padding:20px 0">
      <div class="phone">🎩</div>
      <div class="big-name" style="font-size:30px">${esc(p.name)}</div>
      <div class="muted">Trouve le mot des civils et tu gagnes seul la partie !</div>
    </div>
    ${body}
  </section>`;
};

screens.game_end = () => {
  const g = S.game;
  const { camp, winners } = g.result;
  const win = new Set(winners);
  const head = {
    civils: ['🎉', 'Victoire des civils !', 'Tous les infiltrés ont été démasqués.'],
    infiltres: ['🕵️', 'Victoire des infiltrés !', 'Il ne reste plus qu\'un civil en jeu.'],
    mrwhite: ['🎩', 'Mr. White a gagné !', 'Il a deviné le mot des civils.'],
  }[camp];
  return `
  <section class="screen">
    <div class="result-head">
      <div class="emoji-big">${head[0]}</div>
      <h2>${head[1]}</h2>
      <p class="muted" style="margin:4px 0 0">${head[2]}</p>
    </div>
    <div class="words-recap">
      <div><span class="muted small"><span class="dot civil"></span> Mot des civils</span><b>${esc(g.civilWord)}</b></div>
      <div><span class="muted small"><span class="dot undercover"></span> Mot des Undercover</span><b>${esc(g.undercoverWord)}</b></div>
    </div>
    <div class="card">
      <h3>Joueurs</h3>
      <ul class="final-list">
        ${g.players.map((p, i) => `
        <li class="${win.has(i) ? 'winner' : ''}">
          <span class="dot ${p.role}"></span>
          <div class="name">${esc(p.name)}<div class="sub">${ROLE_LABEL[p.role]} · ${p.alive ? 'en jeu' : `éliminé au tour ${p.eliminatedRound}`}</div></div>
          <span class="muted small">${p.word ? esc(p.word) : '—'}</span>
          <span>${win.has(i) ? '👑' : ''}</span>
        </li>`).join('')}
      </ul>
    </div>
    <button class="btn primary big" data-action="replay">Rejouer (mêmes joueurs)</button>
    <button class="btn" data-action="end-home">Accueil</button>
  </section>`;
};

// ======================================================================
// Rendu
// ======================================================================

let lastRenderKey = null;
function render() {
  if (screen === 'game' && !S.game) screen = 'home';
  const name = screen === 'game' ? `game_${S.game.phase}` : screen;
  const key = screen === 'game' ? `${name}|${S.game.distributeIndex}|${!!ui.cardShown}|${S.game.round}` : name;
  app.innerHTML = (screens[name] || screens.home)();
  if (key !== lastRenderKey) app.firstElementChild?.classList.add('enter');
  lastRenderKey = key;
  app.querySelectorAll('[data-indeterminate]').forEach((el) => { el.indeterminate = true; });
  renderRecheck();
}

function go(to) {
  screen = to;
  if (to !== 'words') ui.editPairId = null;
  render();
  window.scrollTo(0, 0);
}

// ---------- Modales ----------

let modalResolve = null;

function dialog({ title, text = '', ok = 'Confirmer', cancel = 'Annuler', danger = false, input = null }) {
  modalRoot.innerHTML = `
    <div class="modal-backdrop" data-action="modal-bg">
      <div class="modal" role="dialog" aria-modal="true">
        <h3>${esc(title)}</h3>
        ${text ? `<p>${esc(text)}</p>` : ''}
        ${input !== null ? `<input class="input" id="modal-input" maxlength="30" value="${esc(input)}" autocomplete="off">` : ''}
        <div class="btn-row">
          ${cancel ? `<button class="btn" data-action="modal-cancel">${esc(cancel)}</button>` : ''}
          <button class="btn ${danger ? 'danger' : 'primary'}" data-action="modal-ok">${esc(ok)}</button>
        </div>
      </div>
    </div>`;
  const inp = document.getElementById('modal-input');
  if (inp) { inp.focus(); inp.select(); }
  return new Promise((resolve) => { modalResolve = resolve; });
}

function closeDialog(value) {
  modalRoot.innerHTML = '';
  const r = modalResolve;
  modalResolve = null;
  if (r) r(value);
}

/** Modale « Revoir mon mot » : choisir son nom → confirmer → voir le mot. */
function renderRecheck() {
  const rc = ui.recheck;
  if (!rc) { if (!modalResolve) modalRoot.innerHTML = ''; return; }
  const g = S.game;
  let html;
  if (rc.step === 'pick') {
    html = `
      <h3>Qui veut revoir son mot ?</h3>
      <div class="vote-grid">
        ${g.players.map((p, i) => (p.alive ? `<button data-action="recheck-pick" data-idx="${i}">${esc(p.name)}</button>` : '')).join('')}
      </div>
      <button class="btn" data-action="recheck-close">Annuler</button>`;
  } else if (rc.step === 'confirm') {
    html = `
      <h3>Tu es bien ${esc(g.players[rc.idx].name)} ?</h3>
      <p>Les autres, détournez le regard !</p>
      <div class="btn-row">
        <button class="btn" data-action="recheck-close">Annuler</button>
        <button class="btn primary" data-action="recheck-show">Oui, montrer</button>
      </div>`;
  } else {
    html = `${wordCardHtml(g.players[rc.idx])}
      <button class="btn primary big" data-action="recheck-close">Cacher</button>`;
  }
  modalRoot.innerHTML = `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
}

// ======================================================================
// Actions
// ======================================================================

const actions = {
  go: (el) => go(el.dataset.to),

  'toggle-sound': () => {
    S.settings.sound = !S.settings.sound;
    setSoundEnabled(S.settings.sound);
    persist('settings');
    if (S.settings.sound) sfx.tap();
    render();
  },

  // --- Accueil ---
  'remove-player': (el) => { removePlayer(+el.dataset.idx); render(); },
  'move-player': (el) => {
    const i = +el.dataset.idx;
    if (i > 0) [S.players[i - 1], S.players[i]] = [S.players[i], S.players[i - 1]];
    persist('players');
    render();
  },
  'add-recent': (el) => { addPlayer(el.dataset.name); sfx.tap(); render(); },
  'clear-recent': async () => {
    if (await dialog({ title: 'Effacer les joueurs récents ?', ok: 'Effacer', danger: true })) {
      S.recent = S.recent.filter((r) => S.players.some((p) => p.toLowerCase() === r.toLowerCase()));
      persist('recent');
      render();
    }
  },
  role: (el) => {
    const key = el.dataset.role;
    S.settings[key] += +el.dataset.delta;
    S.settings.rolesManual = true;
    const n = S.players.length;
    const r = G.clampRoles(n, S.settings.uc, S.settings.mw);
    S.settings.uc = r.uc;
    S.settings.mw = r.mw;
    persist('settings');
    sfx.tap();
    render();
  },
  'roles-auto': () => { S.settings.rolesManual = false; syncRoles(); render(); },
  start: async () => {
    if (S.game && S.game.phase !== 'end') {
      const ok = await dialog({ title: 'Abandonner la partie en cours ?', text: 'Une nouvelle partie va commencer.', ok: 'Nouvelle partie', danger: true });
      if (!ok) return;
    }
    startGame(S.players.slice(), S.settings.uc, S.settings.mw);
  },
  resume: () => { ui = {}; go('game'); },
  abandon: async () => {
    if (await dialog({ title: 'Abandonner la partie ?', text: 'Les mots et les rôles seront perdus.', ok: 'Abandonner', danger: true })) {
      S.game = null;
      saveGame();
      render();
    }
  },

  // --- Distribution ---
  'reveal-card': () => { ui.cardShown = true; sfx.flip(); render(); },
  'hide-card': () => {
    const g = S.game;
    ui.cardShown = false;
    g.distributeIndex += 1;
    if (g.distributeIndex >= g.players.length) {
      g.phase = 'round';
      sfx.start();
    } else {
      sfx.tap();
    }
    saveGame();
    render();
  },

  // --- Tour ---
  recheck: () => { ui.recheck = { step: 'pick' }; renderRecheck(); },
  'recheck-pick': (el) => { ui.recheck = { step: 'confirm', idx: +el.dataset.idx }; renderRecheck(); },
  'recheck-show': () => { ui.recheck.step = 'show'; sfx.flip(); renderRecheck(); },
  'recheck-close': () => { ui.recheck = null; renderRecheck(); },
  'go-vote': () => { ui.voteSelected = null; S.game.phase = 'vote'; saveGame(); render(); },

  // --- Vote ---
  'back-round': () => { S.game.phase = 'round'; saveGame(); render(); },
  'select-vote': (el) => { ui.voteSelected = +el.dataset.idx; sfx.tap(); render(); },
  'confirm-vote': () => {
    const g = S.game;
    const idx = ui.voteSelected;
    if (idx == null || !g.players[idx].alive) return;
    const p = g.players[idx];
    p.alive = false;
    p.eliminatedRound = g.round;
    g.lastEliminated = idx;
    g.guess = null;
    g.phase = 'reveal';
    saveGame();
    ui.voteSelected = null;
    ui.revealStage = 'suspense';
    render();
    sfx.drumroll();
    setTimeout(() => {
      ui.revealStage = 'done';
      if (screen === 'game' && S.game?.phase === 'reveal') render();
      sfx[p.role]();
    }, 1300);
  },

  // --- Révélation / devinette ---
  'go-guess': () => { S.game.phase = 'guess'; S.game.guess = null; saveGame(); render(); },
  'next-round': () => nextRoundOrFinish(),
  finish: () => nextRoundOrFinish(),
  'guess-confirm': () => finishGame('mrwhite', S.game.lastEliminated),
  'guess-refuse': () => nextRoundOrFinish(),
  'guess-continue': () => nextRoundOrFinish(),

  // --- Fin ---
  replay: () => {
    const g = S.game;
    const uc = g.players.filter((p) => p.role === 'undercover').length;
    const mw = g.players.filter((p) => p.role === 'mrwhite').length;
    startGame(g.players.map((p) => p.name), uc, mw);
  },
  'end-home': () => { S.game = null; saveGame(); go('home'); },

  // --- Mes mots ---
  'edit-pair': (el) => { ui.editPairId = el.dataset.id; render(); window.scrollTo(0, 0); },
  'cancel-edit': () => { ui.editPairId = null; render(); },
  'delete-pair': async (el) => {
    const p = S.customPairs.find((x) => x.id === el.dataset.id);
    if (!p) return;
    if (await dialog({ title: 'Supprimer cette paire ?', text: `${p.a} / ${p.b}`, ok: 'Supprimer', danger: true })) {
      S.customPairs = S.customPairs.filter((x) => x.id !== p.id);
      if (ui.editPairId === p.id) ui.editPairId = null;
      persist('customPairs');
      render();
    }
  },
  'rename-cat': async (el) => {
    const c = S.customCategories.find((x) => x.id === el.dataset.id);
    if (!c) return;
    const name = await dialog({ title: 'Renommer la catégorie', ok: 'Enregistrer', input: c.name });
    if (typeof name === 'string' && name.trim()) {
      c.name = name.trim();
      persist('customCategories');
      render();
    }
  },
  'delete-cat': async (el) => {
    const c = S.customCategories.find((x) => x.id === el.dataset.id);
    if (!c) return;
    const n = S.customPairs.filter((p) => p.categoryId === c.id).length;
    const ok = await dialog({
      title: `Supprimer « ${c.name} » ?`,
      text: n ? `Ses ${plural(n, 'paire', 'paires')} seront aussi supprimées.` : '',
      ok: 'Supprimer', danger: true,
    });
    if (!ok) return;
    S.customCategories = S.customCategories.filter((x) => x.id !== c.id);
    S.customPairs = S.customPairs.filter((p) => p.categoryId !== c.id);
    S.settings.excluded = S.settings.excluded.filter((id) => id !== c.id);
    // Plus aucune catégorie cochée : on revient à « Tout ».
    if (!allCategories().some((x) => isIncluded(x.id))) S.settings.excluded = [];
    persist('customCategories', 'customPairs', 'settings');
    render();
  },
  'toggle-hide': (el) => {
    const id = el.dataset.id;
    const isHidden = S.hidden.includes(id);
    S.hidden = isHidden ? S.hidden.filter((x) => x !== id) : [...S.hidden, id];
    persist('hidden');
    // mise à jour locale pour ne pas perdre le formulaire en cours
    const row = el.closest('.pair-row');
    row.classList.toggle('hidden', !isHidden);
    el.textContent = isHidden ? '👁' : '🚫';
  },

  // --- Modales ---
  'modal-ok': () => {
    const inp = document.getElementById('modal-input');
    closeDialog(inp ? inp.value : true);
  },
  'modal-cancel': () => closeDialog(false),
  'modal-bg': (el, e) => { if (e.target === el) closeDialog(false); },
};

// ======================================================================
// Formulaires
// ======================================================================

const forms = {
  'add-player': (form) => {
    const input = form.elements.name;
    if (addPlayer(input.value)) sfx.tap();
    render();
    document.getElementById('player-input')?.focus();
  },

  guess: (form) => {
    const text = form.elements.guess.value.trim();
    if (!text) return;
    const ok = G.isCloseGuess(text, S.game.civilWord);
    S.game.guess = { text, ok };
    saveGame();
    ok ? sfx.success() : sfx.fail();
    render();
  },

  pair: (form) => {
    const a = form.elements.a.value.trim().replace(/\s+/g, ' ');
    const b = form.elements.b.value.trim().replace(/\s+/g, ' ');
    let catId = form.elements.cat.value;
    if (!a || !b) { toast('Remplis les deux mots'); return; }
    if (G.normalizeWord(a) === G.normalizeWord(b)) { toast('Les deux mots doivent être différents'); return; }

    const key = G.pairKey(a, b);
    const editingId = ui.editPairId;
    const existsBuiltin = BUILTIN_CATEGORIES.some((c) => c.pairs.some(([x, y]) => G.pairKey(x, y) === key));
    const existsCustom = S.customPairs.some((p) => p.id !== editingId && G.pairKey(p.a, p.b) === key);
    if (existsBuiltin || existsCustom) { toast('Cette paire existe déjà'); return; }

    if (catId === '__new') {
      const name = form.elements.newCatName.value.trim();
      if (!name) { toast('Donne un nom à la nouvelle catégorie'); return; }
      const existing = S.customCategories.find((c) => c.name.toLowerCase() === name.toLowerCase());
      if (existing) {
        catId = existing.id;
      } else {
        catId = 'cc-' + uid();
        S.customCategories.push({ id: catId, name, family: form.elements.newCatFamily.value });
        persist('customCategories');
      }
    }

    if (editingId) {
      const p = S.customPairs.find((x) => x.id === editingId);
      if (p) Object.assign(p, { a, b, categoryId: catId });
      ui.editPairId = null;
      toast('Paire modifiée');
    } else {
      S.customPairs.push({ id: 'c-' + uid(), a, b, categoryId: catId });
      toast(`Ajouté : ${a} / ${b}`);
    }
    ui.lastCat = catId;
    persist('customPairs');
    sfx.tap();
    render();
    app.querySelector('[name=a]')?.focus();
  },
};

// ======================================================================
// Écouteurs
// ======================================================================

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  unlockAudio();
  const fn = actions[el.dataset.action];
  if (fn) fn(el, e);
});

document.addEventListener('submit', (e) => {
  e.preventDefault();
  unlockAudio();
  const fn = forms[e.target.dataset.form];
  if (fn) fn(e.target);
});

document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.toggle) {
    const [kind, value] = t.dataset.toggle.split(':');
    const cats = allCategories();
    let ids;
    if (kind === 'all') ids = cats.map((c) => c.id);
    else if (kind === 'family') ids = cats.filter((c) => c.family === value).map((c) => c.id);
    else ids = [value];
    const excluded = new Set(S.settings.excluded);
    ids.forEach((id) => (t.checked ? excluded.delete(id) : excluded.add(id)));
    S.settings.excluded = [...excluded];
    persist('settings');
    sfx.tap();
    const y = window.scrollY;
    render();
    window.scrollTo(0, y);
  } else if (t.dataset.change === 'cat-select') {
    document.getElementById('new-cat-fields').hidden = t.value !== '__new';
    if (t.value === '__new') t.form.elements.newCatName.focus();
  }
});

document.addEventListener('input', (e) => {
  if (e.target.dataset.input === 'search') {
    ui.search = e.target.value;
    document.getElementById('builtin-list').innerHTML = builtinListHtml();
  }
});

// Démarrage
syncRoles();
render();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
