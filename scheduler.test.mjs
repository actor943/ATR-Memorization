import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createWord,
  formatDueLabel,
  getStatus,
  isDue,
  last7Days,
  scheduleReview,
  streakFromLog
} from './scheduler.js';

const NOW = new Date(2026, 0, 15, 9, 0, 0).getTime();
const DAY = 24 * 60 * 60 * 1000;

test('a new word reviewed as Good is due after one day', () => {
  const word = createWord({ term: 'lucid', meaning: 'Clear and easy to understand' }, NOW);
  const reviewed = scheduleReview(word, 'good', NOW);

  assert.equal(reviewed.repetitions, 1);
  assert.equal(reviewed.interval, 1);
  assert.equal(reviewed.dueAt, NOW + DAY);
  assert.equal(isDue(reviewed, NOW), false);
  assert.equal(isDue(reviewed, NOW + DAY + 1), true);
});

test('Easy schedules a longer interval than Good', () => {
  const word = createWord({ term: 'lucid', meaning: 'Clear' }, NOW);
  const good = scheduleReview(word, 'good', NOW);
  const easy = scheduleReview(word, 'easy', NOW);

  assert.equal(easy.interval, 4);
  assert.ok(easy.interval > good.interval);
  assert.ok(easy.ease > good.ease);
});

test('Again resets progress and schedules a ten-minute retry', () => {
  const word = {
    ...createWord({ term: 'lucid', meaning: 'Clear' }, NOW),
    repetitions: 4,
    interval: 30,
    ease: 2.5
  };
  const reviewed = scheduleReview(word, 'again', NOW);

  assert.equal(reviewed.repetitions, 0);
  assert.equal(reviewed.interval, 0);
  assert.equal(reviewed.lapses, 1);
  assert.equal(reviewed.dueAt, NOW + 10 * 60 * 1000);
});

test('repeated Good reviews eventually mark a word as mastered', () => {
  let word = createWord({ term: 'lucid', meaning: 'Clear' }, NOW);
  for (let i = 0; i < 5; i += 1) {
    word = scheduleReview(word, 'good', NOW + i * DAY);
  }

  assert.equal(getStatus(word), 'mastered');
  assert.ok(word.interval > 1);
});

test('streak counts consecutive days ending today or yesterday', () => {
  const log = [
    { at: NOW - 2 * DAY },
    { at: NOW - DAY },
    { at: NOW - DAY + 1000 },
    { at: NOW }
  ];

  assert.equal(streakFromLog(log, NOW), 3);
  assert.equal(streakFromLog(log.slice(1), NOW), 2);
  assert.equal(streakFromLog(log.slice(0, 2), NOW), 2);
  assert.equal(streakFromLog([{ at: NOW - 2 * DAY }], NOW), 0);
});

test('the activity chart always returns seven days ending today', () => {
  const days = last7Days([{ at: NOW }, { at: NOW - DAY }], NOW);

  assert.equal(days.length, 7);
  assert.deepEqual(days.at(-1), { key: '2026-01-15', label: 'T', count: 1 });
  assert.deepEqual(days.at(-2), { key: '2026-01-14', label: 'W', count: 1 });
});

test('due labels describe relative dates', () => {
  const word = createWord({ term: 'lucid', meaning: 'Clear' }, NOW);

  assert.equal(formatDueLabel(word, NOW), 'Due now');
  assert.equal(formatDueLabel({ ...word, dueAt: NOW + DAY }, NOW), 'Tomorrow');
  assert.equal(formatDueLabel({ ...word, dueAt: NOW + 3 * DAY }, NOW), 'In 3 days');
});
