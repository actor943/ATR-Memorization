import { normalizeWord } from './scheduler.js';

export const BACKUP_FORMAT = 'wordkeeper-backup';
export const BACKUP_VERSION = 2;
export const BACKUP_EXTENSION = 'wordkeeper';
export const MAX_REVIEW_LOG = 10000;

function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;

  const keys = Object.keys(value).sort();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
}

function checksum(text) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function normalizeReviewLog(log) {
  return (Array.isArray(log) ? log : [])
    .map((entry) => {
      const at = Number(entry?.at ?? entry?.date);
      if (!Number.isFinite(at)) return null;

      const normalized = {
        at,
        wordId: String(entry?.wordId ?? ''),
        grade: String(entry?.grade ?? '')
      };
      const duration = Number(entry?.durationMs);
      if (Number.isFinite(duration) && duration >= 0) normalized.durationMs = duration;
      return normalized;
    })
    .filter(Boolean)
    .sort((a, b) => a.at - b.at)
    .slice(-MAX_REVIEW_LOG);
}

function dateStamp(timestamp) {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function backupFilename(now = Date.now()) {
  return `atr-memorization-backup-${dateStamp(now)}.${BACKUP_EXTENSION}`;
}

export function createBackupDocument(state, now = Date.now(), appVersion = '1.2.0') {
  const payload = {
    words: (Array.isArray(state?.words) ? state.words : []).map((word) => normalizeWord(word)).filter(Boolean),
    reviewLog: normalizeReviewLog(state?.reviewLog),
    settings:
      state?.settings && typeof state.settings === 'object' && !Array.isArray(state.settings)
        ? state.settings
        : {}
  };

  return {
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_VERSION,
    appVersion,
    exportedAt: now,
    checksum: checksum(stableStringify(payload)),
    payload
  };
}

export function serializeBackup(state, now = Date.now(), appVersion = '1.2.0') {
  return `${JSON.stringify(createBackupDocument(state, now, appVersion), null, 2)}\n`;
}

export function parseBackupDocument(text) {
  const parsed = JSON.parse(text);

  if (parsed?.format === BACKUP_FORMAT) {
    const version = Number(parsed.schemaVersion);
    if (!Number.isInteger(version) || version < 1 || version > BACKUP_VERSION) {
      throw new Error(`Unsupported backup version: ${parsed.schemaVersion}`);
    }

    const payload = parsed.payload;
    if (!payload || !Array.isArray(payload.words)) {
      throw new Error('The backup has no word list.');
    }

    if (version >= 2) {
      const expected = String(parsed.checksum || '').toLowerCase();
      const actual = checksum(stableStringify(payload));
      if (expected !== actual) {
        throw new Error('Backup checksum does not match; the file may be damaged.');
      }
    }

    return {
      words: payload.words.map((word) => normalizeWord(word)).filter(Boolean),
      reviewLog: normalizeReviewLog(payload.reviewLog),
      settings:
        payload.settings && typeof payload.settings === 'object' && !Array.isArray(payload.settings)
          ? payload.settings
          : {},
      meta: {
        schemaVersion: version,
        appVersion: String(parsed.appVersion || ''),
        exportedAt: Number(parsed.exportedAt) || null
      }
    };
  }

  if (Array.isArray(parsed?.words)) {
    return {
      words: parsed.words.map((word) => normalizeWord(word)).filter(Boolean),
      reviewLog: normalizeReviewLog(parsed.reviewLog),
      settings: {},
      meta: { schemaVersion: 1, appVersion: '1.0.0', exportedAt: Number(parsed.exportedAt) || null }
    };
  }

  throw new Error('This is not an ATR Memorization backup.');
}
