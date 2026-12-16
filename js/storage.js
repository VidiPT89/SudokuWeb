/* localStorage persistence: in-progress game, menu difficulty and the classic leaderboard.
   Every read is validated and every access survives storage being unavailable. */

const SAVE_KEY = 'sudokuweb-save';
const DIFFICULTY_KEY = 'sudokuweb-difficulty';
const LEADERBOARD_KEY = 'sudokuweb-leaderboard';

function getStoredDifficulty() {
  try {
    const stored = localStorage.getItem(DIFFICULTY_KEY);
    if (stored && Object.prototype.hasOwnProperty.call(DIFFICULTIES, stored)) return stored;
  } catch (e) { /* localStorage unavailable */ }
  return 'easy';
}
function setStoredDifficulty(difficulty) {
  try { localStorage.setItem(DIFFICULTY_KEY, difficulty); } catch (e) { /* ignore */ }
}

function loadLeaderboard() {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    const data = raw ? JSON.parse(raw) : null;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    const valid = {};
    for (const key of Object.keys(DIFFICULTIES)) {
      const entry = data[key];
      if (!entry || typeof entry !== 'object') continue;
      valid[key] = {
        bestTime: Number.isFinite(entry.bestTime) && entry.bestTime >= 0 ? entry.bestTime : null,
        bestHints: Number.isInteger(entry.bestHints) && entry.bestHints >= 0 ? entry.bestHints : null,
      };
    }
    return valid;
  } catch (e) { return {}; }
}
function saveLeaderboard(data) {
  try { localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(data)); } catch (e) { /* ignore */ }
}
function getLeaderboardEntry(difficulty) {
  const entry = loadLeaderboard()[difficulty] || {};
  return { bestTime: entry.bestTime ?? null, bestHints: entry.bestHints ?? null };
}
function recordCompletion(difficulty, elapsedSeconds, hintsUsed) {
  const data = loadLeaderboard();
  const entry = data[difficulty] || { bestTime: null, bestHints: null };
  let isNewBestTime = false;
  let isNewBestHints = false;
  if (entry.bestTime === null || elapsedSeconds < entry.bestTime) { entry.bestTime = elapsedSeconds; isNewBestTime = true; }
  if (entry.bestHints === null || hintsUsed < entry.bestHints) { entry.bestHints = hintsUsed; isNewBestHints = true; }
  data[difficulty] = entry;
  saveLeaderboard(data);
  return { isNewBestTime, isNewBestHints };
}

/* One saved game per mode, so a challenge never replaces the game behind "Continue". The
   classic key predates the split: older versions also kept challenges there. */
const saveKey = challenge => (challenge ? `${SAVE_KEY}-challenge` : SAVE_KEY);

function saveGame() {
  if (!game || game.isWon) return;
  try { localStorage.setItem(saveKey(game.isChallenge), JSON.stringify(game.toSnapshot())); } catch (e) { /* storage unavailable: skip autosave */ }
}
function hasSavedGame(challenge = false) {
  return loadGame(challenge) !== null;
}
function clearSavedGame(challenge = false) {
  try { localStorage.removeItem(saveKey(challenge)); } catch (e) { /* ignore */ }
}
function loadGame(challenge = false) {
  try {
    const raw = localStorage.getItem(saveKey(challenge));
    const snap = raw ? JSON.parse(raw) : null;
    if (SudokuGame.isValidSnapshot(snap) && (snap.challengeLevel != null) === challenge
      && snap.values.some((v, i) => v !== snap.solution[i])) return snap;
    clearSavedGame(challenge);
    return null;
  } catch (e) {
    clearSavedGame(challenge);
    return null;
  }
}
/* Moves a challenge saved by an older version out of the classic slot. */
function migrateSavedGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw || JSON.parse(raw)?.challengeLevel == null) return;
    if (!hasSavedGame(true)) localStorage.setItem(saveKey(true), raw);
    localStorage.removeItem(SAVE_KEY);
  } catch (e) { /* unreadable save: loadGame discards it */ }
}
