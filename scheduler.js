const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEKDAY_LABELS_ZH = ['日', '一', '二', '三', '四', '五', '六'];

function weekdayLabel(day, language) {
  return language === 'zh-CN' ? WEEKDAY_LABELS_ZH[day] : WEEKDAY_LABELS[day];
}

export const GRADES = ['again', 'hard', 'good', 'easy'];

export const STATUS_LABELS = {
  new: 'New',
  learning: 'Learning',
  familiar: 'Familiar',
  mastered: 'Mastered'
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

function makeId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `w-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function toDate(value) {
  if (value instanceof Date) return value;
  const timestamp = Number(value);
  return Number.isFinite(timestamp) ? new Date(timestamp) : new Date();
}

function startOfDay(value) {
  const date = toDate(value);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function shiftDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function dayKey(value) {
  const date = toDate(value);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function toTimestamp(value, fallback = null) {
  if (value === null || value === undefined || value === '') return fallback;
  const timestamp = Number(value);
  return Number.isFinite(timestamp) ? timestamp : fallback;
}

function toStringValue(value, fallback = '') {
  return value === null || value === undefined ? fallback : String(value);
}

export function normalizeWord(input, now = Date.now()) {
  if (!input || typeof input !== 'object') return null;

  const term = toStringValue(input.term ?? input.word).trim();
  if (!term) return null;

  const rawTags = Array.isArray(input.tags)
    ? input.tags
    : toStringValue(input.tags).split(',');
  const tags = rawTags
    .map((tag) => toStringValue(tag).trim())
    .filter(Boolean)
    .slice(0, 8);

  return {
    id: toStringValue(input.id, makeId()),
    term,
    meaning: toStringValue(input.meaning ?? input.definition).trim(),
    example: toStringValue(input.example).trim(),
    note: toStringValue(input.note).trim(),
    tags,
    createdAt: toTimestamp(input.createdAt, now),
    updatedAt: toTimestamp(input.updatedAt, now),
    repetitions: clamp(Math.trunc(Number(input.repetitions) || 0), 0, 9999),
    interval: clamp(Math.trunc(Number(input.interval) || 0), 0, 3650),
    ease: clamp(Number(input.ease) || 2.5, 1.3, 3.2),
    dueAt: toTimestamp(input.dueAt, now),
    lastReviewedAt: toTimestamp(input.lastReviewedAt),
    lapses: clamp(Math.trunc(Number(input.lapses) || 0), 0, 9999)
  };
}

export function createWord(data, now = Date.now()) {
  return normalizeWord(
    {
      id: makeId(),
      dueAt: now,
      repetitions: 0,
      interval: 0,
      ease: 2.5,
      lapses: 0,
      lastReviewedAt: null,
      createdAt: now,
      updatedAt: now,
      ...data
    },
    now
  );
}

export function isDue(word, now = Date.now()) {
  return Number(word?.dueAt) <= now;
}

export function getStatus(word) {
  const repetitions = Number(word?.repetitions) || 0;
  if (repetitions === 0) return 'new';
  if (repetitions < 3) return 'learning';
  if (repetitions < 5) return 'familiar';
  return 'mastered';
}

export function masteryScore(word) {
  return clamp(Math.round(((Number(word?.repetitions) || 0) / 5) * 100), 0, 100);
}

export function scheduleReview(word, grade, now = Date.now()) {
  const current = normalizeWord(word, now);
  if (!current) return null;

  const rating = GRADES.includes(grade) ? grade : 'good';
  let repetitions = current.repetitions;
  let interval = current.interval;
  let ease = current.ease;
  let lapses = current.lapses;

  if (rating === 'again') {
    repetitions = 0;
    interval = 0;
    lapses += 1;
    ease = clamp(ease - 0.25, 1.3, 3.2);
    return {
      ...current,
      repetitions,
      interval,
      ease: round2(ease),
      lapses,
      dueAt: now + 10 * 60 * 1000,
      lastReviewedAt: now,
      updatedAt: now
    };
  }

  if (rating === 'hard') {
    ease = clamp(ease - 0.15, 1.3, 3.2);
    interval = interval <= 0 ? 1 : Math.max(1, Math.round(interval * 1.2));
  } else if (rating === 'good') {
    if (repetitions === 0) interval = 1;
    else if (repetitions === 1) interval = 6;
    else interval = Math.max(1, Math.round(interval * ease));
    repetitions += 1;
  } else {
    if (repetitions === 0) interval = 4;
    else if (repetitions === 1) interval = 10;
    else interval = Math.max(1, Math.round(interval * ease * 1.3));
    repetitions += 1;
    ease = clamp(ease + 0.15, 1.3, 3.2);
  }

  interval = clamp(interval, 1, 365);

  return {
    ...current,
    repetitions,
    interval,
    ease: round2(ease),
    lapses,
    dueAt: now + interval * DAY_MS,
    lastReviewedAt: now,
    updatedAt: now
  };
}

export function dueCount(words, now = Date.now()) {
  return words.filter((word) => isDue(word, now)).length;
}

export function streakFromLog(log, now = Date.now()) {
  const days = new Set(
    (Array.isArray(log) ? log : [])
      .map((entry) => dayKey(entry?.at ?? entry?.date))
      .filter(Boolean)
  );

  let cursor = startOfDay(now);
  if (!days.has(dayKey(cursor))) cursor = shiftDays(cursor, -1);

  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor = shiftDays(cursor, -1);
  }
  return streak;
}

export function last7Days(log, now = Date.now(), language = 'en') {
  const counts = new Map();
  for (const entry of Array.isArray(log) ? log : []) {
    const key = dayKey(entry?.at ?? entry?.date);
    if (key) counts.set(key, (counts.get(key) || 0) + 1);
  }

  const today = startOfDay(now);
  return Array.from({ length: 7 }, (_, index) => {
    const date = shiftDays(today, index - 6);
    const key = dayKey(date);
    return {
      key,
      label: weekdayLabel(date.getDay(), language),
      count: counts.get(key) || 0
    };
  });
}

export function formatDueLabel(word, now = Date.now(), language = 'en') {
  const chinese = language === 'zh-CN';
  const due = Number(word?.dueAt);
  if (!Number.isFinite(due)) return chinese ? '未知' : 'Unknown';
  if (due <= now) return chinese ? '立即复习' : 'Due now';

  const dueDate = new Date(due);
  const today = startOfDay(now);
  const target = startOfDay(dueDate);
  const diff = Math.round(
    (Date.UTC(target.getFullYear(), target.getMonth(), target.getDate()) -
      Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) /
      DAY_MS
  );

  if (diff === 0) return chinese ? '今天' : 'Today';
  if (diff === 1) return chinese ? '明天' : 'Tomorrow';
  if (diff < 7) return chinese ? `${diff} 天后` : `In ${diff} days`;
  return new Intl.DateTimeFormat(chinese ? 'zh-CN' : 'en', { month: 'short', day: 'numeric' }).format(dueDate);
}

export function sampleWords(now = Date.now(), language = 'en') {
  const chinese = language === 'zh-CN';
  const samples = [
    {
      term: 'ubiquitous',
      meaning: chinese ? '无处不在的；随处可见的。' : 'Present, appearing, or found everywhere.',
      example: 'Smartphones have become ubiquitous in daily life.',
      note: chinese ? '常用来形容某事物非常普遍。' : '',
      tags: chinese ? ['常见', '描述'] : ['common', 'describing']
    },
    {
      term: 'resilient',
      meaning: chinese ? '有韧性的；能从困难中迅速恢复的。' : 'Able to recover quickly after difficulty or change.',
      example: 'She stayed resilient through months of uncertainty.',
      note: chinese ? '多用于形容人或组织面对挫折时的恢复力。' : '',
      tags: chinese ? ['性格'] : ['personality']
    },
    {
      term: 'nuance',
      meaning: chinese ? '细微差别；细腻之处。' : 'A subtle difference in meaning, expression, or sound.',
      example: 'The translation missed the nuance of the original phrase.',
      note: chinese ? '常用于讨论语言、语气或艺术表达。' : '',
      tags: chinese ? ['写作'] : ['writing']
    },
    {
      term: 'meticulous',
      meaning: chinese ? '一丝不苟的；非常细致精确的。' : 'Showing great attention to detail; very careful and precise.',
      example: 'He kept meticulous notes during the experiment.',
      note: chinese ? '强调对细节的高度重视。' : '',
      tags: chinese ? ['性格', '工作'] : ['personality', 'work']
    },
    {
      term: 'ambiguous',
      meaning: chinese ? '模棱两可的；有多种解释的。' : 'Open to more than one interpretation; unclear.',
      example: 'The contract was ambiguous about payment terms.',
      note: chinese ? '描述表达或条款不够清楚。' : '',
      tags: chinese ? ['常见'] : ['common']
    },
    {
      term: 'serendipity',
      meaning: chinese ? '机缘巧合；意外发现美好事物的运气。' : 'The occurrence of happy or useful discoveries by chance.',
      example: 'Finding that bookstore was pure serendipity.',
      note: chinese ? '带有文学色彩，强调美好的偶然。' : '',
      tags: chinese ? ['文学'] : ['literary']
    }
  ];

  return samples.map((sample) => createWord(sample, now));
}
