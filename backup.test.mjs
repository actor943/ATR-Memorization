import test from 'node:test';
import assert from 'node:assert/strict';
import { backupFilename, parseBackupDocument, serializeBackup } from './backup.js';

const NOW = new Date(2026, 0, 15, 9, 0, 0).getTime();

const state = {
  words: [
    {
      id: 'word-1',
      term: 'lucid',
      meaning: 'Clear and easy to understand',
      example: 'A lucid explanation.',
      note: '',
      tags: ['writing'],
      repetitions: 3,
      interval: 12,
      ease: 2.45,
      dueAt: NOW + 86400000,
      lastReviewedAt: NOW,
      lapses: 1,
      createdAt: NOW - 500000,
      updatedAt: NOW
    }
  ],
  reviewLog: [
    { at: NOW - 1000, wordId: 'word-1', grade: 'good', durationMs: 4200 },
    { at: NOW, wordId: 'word-1', grade: 'easy' }
  ],
  settings: { theme: 'light' }
};

test('backup round trip preserves words, scheduling, history, and settings', () => {
  const restored = parseBackupDocument(serializeBackup(state, NOW));

  assert.equal(restored.words.length, 1);
  assert.equal(restored.words[0].term, 'lucid');
  assert.equal(restored.words[0].interval, 12);
  assert.equal(restored.words[0].ease, 2.45);
  assert.equal(restored.words[0].lapses, 1);
  assert.equal(restored.reviewLog.length, 2);
  assert.equal(restored.reviewLog[0].durationMs, 4200);
  assert.deepEqual(restored.settings, { theme: 'light' });
  assert.equal(restored.meta.schemaVersion, 2);
});

test('backup detects payload corruption through its checksum', () => {
  const text = serializeBackup(state, NOW).replace('Clear and easy to understand', 'Damaged meaning');

  assert.throws(() => parseBackupDocument(text), /checksum does not match/);
});

test('legacy JSON exports can still be restored', () => {
  const legacy = JSON.stringify({
    version: 1,
    words: [{ term: 'resilient', meaning: 'Able to recover' }],
    reviewLog: [{ at: NOW, wordId: 'old', grade: 'good' }]
  });

  const restored = parseBackupDocument(legacy);

  assert.equal(restored.words[0].term, 'resilient');
  assert.equal(restored.reviewLog.length, 1);
  assert.equal(restored.meta.schemaVersion, 1);
});

test('unsupported future backup versions are rejected', () => {
  const text = JSON.stringify({ format: 'wordkeeper-backup', schemaVersion: 99, payload: { words: [] } });

  assert.throws(() => parseBackupDocument(text), /Unsupported backup version/);
});

test('backup filenames use the local calendar date', () => {
  assert.equal(backupFilename(NOW), 'atr-memorization-backup-2026-01-15.wordkeeper');
});
