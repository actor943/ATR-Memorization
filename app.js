import {
  GRADES,
  STATUS_LABELS,
  createWord,
  dueCount,
  formatDueLabel,
  getStatus,
  isDue,
  last7Days,
  masteryScore,
  normalizeWord,
  sampleWords,
  scheduleReview,
  streakFromLog
} from './scheduler.js';
import {
  MAX_REVIEW_LOG,
  backupFilename,
  normalizeReviewLog,
  parseBackupDocument,
  serializeBackup
} from './backup.js';
import {
  applyStaticTranslations,
  currentLanguage,
  initLanguage,
  isChinese,
  plural as pluralize,
  setLanguage,
  t
} from './i18n.js';

const STORAGE_KEY = 'atr-memorization.v1';
const LEGACY_STORAGE_KEY = 'wordkeeper.v1';
const $ = (id) => document.getElementById(id);

const state = {
  words: [],
  reviewLog: [],
  settings: {},
  view: 'dashboard',
  filter: 'all',
  query: '',
  queue: [],
  currentIndex: 0,
  revealed: false,
  sessionReviewed: 0,
  lastSessionCount: 0
};

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state.words = (Array.isArray(parsed.words) ? parsed.words : [])
        .map((word) => normalizeWord(word))
        .filter(Boolean);
      state.reviewLog = normalizeReviewLog(parsed.reviewLog);
      state.settings =
        parsed.settings && typeof parsed.settings === 'object' && !Array.isArray(parsed.settings)
          ? parsed.settings
          : {};
    }
  } catch (error) {
    console.warn('Could not load saved words:', error);
  }

  initLanguage(state.settings.language);
}

function saveData() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        savedAt: Date.now(),
        words: state.words,
        reviewLog: state.reviewLog.slice(-MAX_REVIEW_LOG),
        settings: state.settings
      })
    );
  } catch (error) {
    console.warn('Could not save words:', error);
    toast(t('Your browser could not save the data. Check available storage.'));
  }
}

function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== '' && text !== null && text !== undefined) node.textContent = text;
  return node;
}

function toast(message) {
  const region = $('toastRegion');
  const item = el('div', 'toast', message);
  region.append(item);
  requestAnimationFrame(() => item.classList.add('show'));
  window.setTimeout(() => {
    item.classList.remove('show');
    window.setTimeout(() => item.remove(), 250);
  }, 2800);
}

function formatDateShort(timestamp) {
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return t('Recently');
  return new Intl.DateTimeFormat(isChinese() ? 'zh-CN' : 'en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

function plural(count, singular, pluralForm) {
  return pluralize(count, singular, pluralForm);
}

function setView(view) {
  state.view = view;
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function startReview(ids) {
  const dueIds = state.words
    .filter((word) => isDue(word))
    .sort((a, b) => a.dueAt - b.dueAt)
    .map((word) => word.id);

  const requested = Array.isArray(ids) && ids.length ? ids : dueIds;
  state.queue = [...new Set(requested)].filter((id) => state.words.some((word) => word.id === id));
  state.currentIndex = 0;
  state.revealed = false;
  state.sessionReviewed = 0;
  state.lastSessionCount = 0;
  state.view = 'review';
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderAll() {
  document.querySelectorAll('[data-view]').forEach((button) => {
    button.classList.toggle('active', button.dataset.view === state.view);
  });

  ['dashboard', 'library', 'review'].forEach((view) => {
    $(`${view}View`).classList.toggle('active', state.view === view);
  });

  renderDashboard();
  renderLibrary();
  renderReview();
  applyStaticTranslations();
}

function renderCompactList(container, words, action, emptyText, now) {
  container.replaceChildren();

  if (!words.length) {
    container.append(el('p', 'muted empty-note', emptyText));
    return;
  }

  for (const word of words) {
    const button = el('button', 'compact-item');
    button.type = 'button';
    button.dataset.action = action;
    button.dataset.id = word.id;

    const main = el('span', 'compact-main');
    main.append(el('strong', '', word.term), el('span', 'compact-meaning', word.meaning || t('No meaning yet')));
    const meta = el(
      'span',
      'compact-meta',
      action === 'review-word'
        ? formatDueLabel(word, now, currentLanguage())
        : formatDateShort(word.createdAt)
    );
    button.append(main, meta);
    container.append(button);
  }
}

function renderActivity(now) {
  const chart = $('activityChart');
  chart.replaceChildren();

  const days = last7Days(state.reviewLog, now, currentLanguage());
  const max = Math.max(1, ...days.map((day) => day.count));

  for (const day of days) {
    const wrapper = el('div', 'activity-day');
    wrapper.title = `${plural(day.count, 'review')}`;

    const bar = el('div', 'activity-bar');
    const fill = el('div', 'bar-fill');
    fill.style.height = `${day.count ? Math.max(14, (day.count / max) * 100) : 3}%`;
    bar.append(fill);

    wrapper.append(bar, el('span', 'bar-count', day.count ? String(day.count) : ''), el('small', '', day.label));
    chart.append(wrapper);
  }
}

function renderDashboard() {
  const now = Date.now();
  const dueWords = state.words.filter((word) => isDue(word, now));
  const mastered = state.words.filter((word) => getStatus(word) === 'mastered').length;
  const streak = streakFromLog(state.reviewLog, now);

  $('statTotal').textContent = String(state.words.length);
  $('statDue').textContent = String(dueWords.length);
  $('statMastered').textContent = String(mastered);
  $('statStreak').textContent = plural(streak, 'day');
  $('dueRingNumber').textContent = String(dueWords.length);
  $('startReviewBtn').textContent = dueWords.length
    ? t('Review {count}', { count: plural(dueWords.length, 'word') })
    : t("Start today's review");

  $('heroMessage').textContent = dueWords.length
    ? t('{count} ready for a quick review.', { count: plural(dueWords.length, 'word') })
    : state.words.length
      ? t('Your review queue is clear. Come back tomorrow or add a new word.')
      : t('Your review queue is clear. Add a word to begin.');

  renderCompactList($('dueList'), dueWords.slice(0, 4), 'review-word', t('Nothing due right now.'), now);

  const recent = [...state.words]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 4);
  renderCompactList($('recentList'), recent, 'edit-word', t('No words yet. Add one to get started.'), now);

  renderActivity(now);
}

function getFilteredWords(now = Date.now()) {
  const query = state.query.trim().toLowerCase();

  const matches = state.words.filter((word) => {
    const matchesFilter =
      state.filter === 'all' ||
      (state.filter === 'due' && isDue(word, now)) ||
      (state.filter !== 'all' && state.filter !== 'due' && getStatus(word) === state.filter);

    const haystack = [word.term, word.meaning, word.example, word.note, ...word.tags]
      .join(' ')
      .toLowerCase();

    return matchesFilter && (!query || haystack.includes(query));
  });

  return matches.sort((a, b) => {
    const aDue = isDue(a, now) ? 0 : 1;
    const bDue = isDue(b, now) ? 0 : 1;
    if (aDue !== bDue) return aDue - bDue;
    if (aDue === 0) return a.dueAt - b.dueAt;
    return a.term.localeCompare(b.term);
  });
}

function tableButton(label, action, id, extraClass = '') {
  const button = el('button', `text-btn ${extraClass}`.trim(), label);
  button.type = 'button';
  button.dataset.action = action;
  button.dataset.id = id;
  return button;
}

function renderLibrary() {
  const now = Date.now();
  const matches = getFilteredWords(now);
  const body = $('wordTableBody');
  const tableWrap = document.querySelector('.table-wrap');
  const empty = $('libraryEmpty');

  $('librarySummary').textContent = t('{summary}', {
    summary: `${plural(state.words.length, 'word')} · ${plural(dueCount(state.words, now), 'word')} ${t('Due')} · ${plural(state.words.filter((word) => getStatus(word) === 'mastered').length, 'word')} ${t('Mastered')}`
  });

  body.replaceChildren();

  if (!matches.length) {
    tableWrap.classList.add('hidden');
    empty.classList.remove('hidden');
    $('libraryEmptyText').textContent = state.words.length
      ? t('No words match this search or filter.')
      : t('Add your first word or try a sample set.');
    $('loadSamplesBtn').hidden = state.words.length > 0;
    return;
  }

  tableWrap.classList.remove('hidden');
  empty.classList.add('hidden');

  for (const word of matches) {
    const row = document.createElement('tr');

    const termCell = el('td');
    termCell.append(el('strong', 'word-term', word.term), el('small', '', formatDateShort(word.createdAt)));

    const meaningCell = el('td', 'meaning-cell', word.meaning || t('No meaning yet'));

    const tagsCell = el('td');
    if (word.tags.length) {
      for (const tag of word.tags) tagsCell.append(el('span', 'tag', tag));
    } else {
      tagsCell.append(el('span', 'muted', '—'));
    }

    const status = getStatus(word);
    const progressCell = el('td');
    const progress = el('div', 'progress-cell');
    progress.append(el('span', `status status-${status}`, t(STATUS_LABELS[status])));
    const track = el('div', 'mini-track');
    const fill = el('div', 'mini-fill');
    fill.style.width = `${masteryScore(word)}%`;
    track.append(fill);
    progress.append(track);
    progressCell.append(progress);

    const dueCell = el('td');
    dueCell.append(
      el('span', `due-badge ${isDue(word, now) ? 'is-due' : ''}`, formatDueLabel(word, now, currentLanguage()))
    );

    const actionsCell = el('td', 'row-actions');
    actionsCell.append(
      tableButton(t('Review'), 'review-word', word.id),
      tableButton(t('Edit'), 'edit-word', word.id),
      tableButton(t('Delete'), 'delete-word', word.id, 'danger')
    );

    row.append(termCell, meaningCell, tagsCell, progressCell, dueCell, actionsCell);
    body.append(row);
  }
}

function renderReview() {
  const empty = $('reviewEmpty');
  const area = $('reviewCardArea');
  const progressBar = $('reviewProgressBar');

  if (!state.queue.length) {
    empty.classList.remove('hidden');
    area.classList.add('hidden');
    $('reviewProgressText').textContent = t('0 of 0');
    progressBar.style.width = state.lastSessionCount ? '100%' : '0%';

    const title = empty.querySelector('h2');
    const description = empty.querySelector('p');
    title.textContent = state.lastSessionCount ? t('Session complete') : t("You're all caught up");
    description.textContent = state.lastSessionCount
      ? t('Nice work — you reviewed {count}.', { count: plural(state.lastSessionCount, 'word') })
      : t('There are no words due right now. Add a new word or come back later.');
    return;
  }

  const word = state.words.find((item) => item.id === state.queue[state.currentIndex]);
  if (!word) {
    state.currentIndex += 1;
    if (state.currentIndex >= state.queue.length) {
      state.queue = [];
      state.currentIndex = 0;
    }
    renderReview();
    return;
  }

  empty.classList.add('hidden');
  area.classList.remove('hidden');
  $('reviewProgressText').textContent = t('{current} of {total} · {count} reviewed', {
    current: state.currentIndex + 1,
    total: state.queue.length,
    count: plural(state.sessionReviewed, 'review')
  });
  progressBar.style.width = `${(state.currentIndex / state.queue.length) * 100}%`;

  $('cardStage').textContent = t(STATUS_LABELS[getStatus(word)]);
  $('cardTerm').textContent = word.term;
  $('cardMeaning').textContent = word.meaning || t('No meaning added yet.');
  $('cardExample').textContent = word.example ? `“${word.example}”` : '';
  $('cardNote').textContent = word.note ? t('Note: {note}', { note: word.note }) : '';
  $('cardExample').hidden = !word.example;
  $('cardNote').hidden = !word.note;

  $('cardBack').classList.toggle('hidden', !state.revealed);
  $('revealBtn').classList.toggle('hidden', state.revealed);
  $('reviewActions').classList.toggle('hidden', !state.revealed);
  $('flashcard').classList.toggle('is-flipped', state.revealed);
}

function revealAnswer() {
  if (!state.revealed && state.queue.length) {
    state.revealed = true;
    renderReview();
  }
}

function rateCurrent(grade) {
  if (!state.revealed || !state.queue.length || !GRADES.includes(grade)) return;

  const word = state.words.find((item) => item.id === state.queue[state.currentIndex]);
  if (!word) return;

  const now = Date.now();
  const updated = scheduleReview(word, grade, now);
  const index = state.words.findIndex((item) => item.id === word.id);
  if (index >= 0) state.words[index] = updated;

  state.reviewLog.push({ at: now, wordId: word.id, grade });
  if (state.reviewLog.length > MAX_REVIEW_LOG) state.reviewLog = state.reviewLog.slice(-MAX_REVIEW_LOG);
  saveData();

  state.currentIndex += 1;
  state.revealed = false;
  state.sessionReviewed += 1;

  if (state.currentIndex >= state.queue.length) {
    state.lastSessionCount = state.sessionReviewed;
    state.queue = [];
    state.currentIndex = 0;
    toast(t('Session complete — {count} reviewed.', { count: plural(state.sessionReviewed, 'word') }));
  }

  renderAll();
}

function openWordDialog(word = null) {
  const dialog = $('wordDialog');
  $('wordForm').reset();
  $('wordId').value = word?.id || '';
  $('wordTerm').value = word?.term || '';
  $('wordMeaning').value = word?.meaning || '';
  $('wordExample').value = word?.example || '';
  $('wordNote').value = word?.note || '';
  $('wordTags').value = word?.tags?.join(', ') || '';
  $('dialogTitle').textContent = word ? t('Edit word') : t('Add a word');
  $('saveWord').textContent = word ? t('Save changes') : t('Save word');
  $('formError').textContent = '';
  dialog.showModal();
  window.setTimeout(() => $('wordTerm').focus(), 0);
}

function deleteWord(id) {
  const word = state.words.find((item) => item.id === id);
  if (!word) return;
  if (!window.confirm(t('Delete “{term}” from your library?', { term: word.term }))) return;

  state.words = state.words.filter((item) => item.id !== id);
  state.queue = state.queue.filter((queueId) => queueId !== id);
  saveData();
  renderAll();
  toast(t('Deleted “{term}”.', { term: word.term }));
}

function handleAction(action, id) {
  switch (action) {
    case 'add-word':
      openWordDialog();
      break;
    case 'open-library':
      setView('library');
      break;
    case 'open-dashboard':
      setView('dashboard');
      break;
    case 'review-word':
      startReview([id]);
      break;
    case 'edit-word': {
      const word = state.words.find((item) => item.id === id);
      if (word) openWordDialog(word);
      break;
    }
    case 'delete-word':
      deleteWord(id);
      break;
    default:
      break;
  }
}

function loadSamples() {
  const existing = new Set(state.words.map((word) => word.term.toLowerCase()));
  const additions = sampleWords(Date.now(), currentLanguage()).filter(
    (word) => !existing.has(word.term.toLowerCase())
  );

  if (!additions.length) {
    toast(t('The sample words are already in your library.'));
    return;
  }

  state.words.unshift(...additions);
  saveData();
  renderAll();
  toast(t('Added {count}.', { count: plural(additions.length, 'sample word') }));
}

function csvEscape(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (char === '"') {
      if (quoted && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === ',' && !quoted) {
      row.push(field);
      field = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[index + 1] === '\n') index += 1;
      row.push(field);
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  row.push(field);
  if (row.some((cell) => cell.trim())) rows.push(row);
  return rows;
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = el('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function exportJson() {
  downloadFile(
    JSON.stringify({ version: 1, exportedAt: Date.now(), words: state.words, reviewLog: state.reviewLog }, null, 2),
    `atr-memorization-${new Date().toISOString().slice(0, 10)}.json`,
    'application/json'
  );
  toast(t('Exported your library as JSON.'));
}

function exportCsv() {
  const headers = ['term', 'meaning', 'example', 'note', 'tags'];
  const lines = [headers.join(',')];
  for (const word of state.words) {
    lines.push(
      [word.term, word.meaning, word.example, word.note, word.tags.join(',')]
        .map(csvEscape)
        .join(',')
    );
  }
  downloadFile(lines.join('\r\n'), `atr-memorization-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
  toast(t('Exported your library as CSV.'));
}

async function nativeApis() {
  if (!window.__TAURI_INTERNALS__) return null;
  const [{ invoke }, { open, save }] = await Promise.all([
    import('@tauri-apps/api/core'),
    import('@tauri-apps/plugin-dialog')
  ]);
  return { invoke, open, save };
}

async function applyBackupText(text) {
  let backup;
  try {
    backup = parseBackupDocument(text);
  } catch (error) {
    toast(t('Could not restore: {error}', { error: error.message }));
    return;
  }

  const confirmed = window.confirm(
    t('Restore {words} and {records}? Your current library will be replaced.', {
      words: plural(backup.words.length, 'word'),
      records: plural(backup.reviewLog.length, 'review record')
    })
  );
  if (!confirmed) return;

  state.words = backup.words;
  state.reviewLog = backup.reviewLog;
  state.settings = backup.settings;
  initLanguage(state.settings.language);
  $('languageSelect').value = currentLanguage();
  state.queue = [];
  state.currentIndex = 0;
  state.revealed = false;
  state.sessionReviewed = 0;
  state.lastSessionCount = 0;

  saveData();
  renderAll();
  toast(
    t('Restored {words} and {records}.', {
      words: plural(backup.words.length, 'word'),
      records: plural(backup.reviewLog.length, 'review record')
    })
  );
}

async function saveBackup() {
  const now = Date.now();
  const filename = backupFilename(now);
  const contents = serializeBackup(state, now);
  const native = await nativeApis();

  if (!native) {
    downloadFile(contents, filename, 'application/json');
    toast(t('Saved a full backup with review history.'));
    return;
  }

  try {
    const path = await native.save({
      title: t('Save ATR Memorization backup'),
      defaultPath: filename,
      filters: [{ name: t('ATR Memorization Backup'), extensions: ['wordkeeper'] }]
    });
    if (!path) return;
    await native.invoke('write_backup_file', { path, contents });
    toast(t('Saved a full backup with review history.'));
  } catch (error) {
    toast(t('Could not save backup: {error}', { error: error?.message || error }));
  }
}

async function restoreBackup() {
  const native = await nativeApis();

  if (!native) {
    $('backupInput').click();
    return;
  }

  try {
    const path = await native.open({
      title: t('Restore ATR Memorization backup'),
      multiple: false,
      directory: false,
      filters: [{ name: t('ATR Memorization Backup'), extensions: ['wordkeeper', 'json'] }]
    });
    if (!path) return;
    const text = await native.invoke('read_backup_file', { path });
    await applyBackupText(text);
  } catch (error) {
    toast(t('Could not restore backup: {error}', { error: error?.message || error }));
  }
}

async function handleImport(file) {
  if (!file) return;

  try {
    const text = await file.text();

    if (file.name.toLowerCase().endsWith('.wordkeeper')) {
      await applyBackupText(text);
      return;
    }

    let rawWords = [];
    let importedLog = [];

    if (file.name.toLowerCase().endsWith('.csv')) {
      const rows = parseCsv(text);
      if (rows.length < 2) throw new Error('The CSV file has no word rows.');

      const headers = rows[0].map((header) => header.trim().toLowerCase().replace(/\s+/g, '_'));
      const column = (...names) => headers.findIndex((header) => names.includes(header));
      const termIndex = column('term', 'word');
      const meaningIndex = column('meaning', 'definition');
      if (termIndex < 0 || meaningIndex < 0) throw new Error('The CSV needs term and meaning columns.');

      const exampleIndex = column('example', 'sentence');
      const noteIndex = column('note', 'notes');
      const tagsIndex = column('tags', 'tag');

      rawWords = rows.slice(1).map((row) => ({
        term: row[termIndex] || '',
        meaning: row[meaningIndex] || '',
        example: exampleIndex >= 0 ? row[exampleIndex] : '',
        note: noteIndex >= 0 ? row[noteIndex] : '',
        tags: tagsIndex >= 0 ? row[tagsIndex] : ''
      }));
    } else {
      const parsed = JSON.parse(text);
      rawWords = Array.isArray(parsed) ? parsed : parsed.words;
      if (!Array.isArray(rawWords)) throw new Error('No word list found in the JSON file.');
      importedLog = Array.isArray(parsed.reviewLog) ? parsed.reviewLog : [];
    }

    const existing = new Set(state.words.map((word) => word.term.toLowerCase()));
    let added = 0;
    let skipped = 0;

    for (const raw of rawWords) {
      const word = normalizeWord(raw);
      const key = word?.term.toLowerCase();
      if (!word || existing.has(key)) {
        skipped += 1;
        continue;
      }
      existing.add(key);
      state.words.unshift(word);
      added += 1;
    }

    for (const entry of importedLog) {
      const at = Number(entry?.at ?? entry?.date);
      if (Number.isFinite(at)) {
        state.reviewLog.push({ at, wordId: String(entry?.wordId || ''), grade: String(entry?.grade || '') });
      }
    }
    state.reviewLog.sort((a, b) => a.at - b.at);
    state.reviewLog = state.reviewLog.slice(-MAX_REVIEW_LOG);

    saveData();
    renderAll();
    toast(
      t('Imported {words}, skipped {skipped}.', {
        words: plural(added, 'word'),
        skipped
      })
    );
  } catch (error) {
    toast(t('Could not import: {error}', { error: error.message }));
  }
}

document.addEventListener('click', (event) => {
  const gradeButton = event.target.closest('[data-grade]');
  if (gradeButton) {
    rateCurrent(gradeButton.dataset.grade);
    return;
  }

  const filterButton = event.target.closest('[data-filter]');
  if (filterButton) {
    state.filter = filterButton.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach((button) => {
      button.classList.toggle('active', button === filterButton);
    });
    renderLibrary();
    return;
  }

  const viewButton = event.target.closest('[data-view]');
  if (viewButton) {
    if (viewButton.dataset.view === 'review') startReview();
    else setView(viewButton.dataset.view);
    return;
  }

  const actionButton = event.target.closest('[data-action]');
  if (actionButton) handleAction(actionButton.dataset.action, actionButton.dataset.id);
});

document.addEventListener('keydown', (event) => {
  if (state.view !== 'review' || !state.queue.length || $('wordDialog').open) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;

  if (event.code === 'Space') {
    event.preventDefault();
    revealAnswer();
    return;
  }

  if (state.revealed) {
    const grade = { 1: 'again', 2: 'hard', 3: 'good', 4: 'easy' }[event.key];
    if (grade) {
      event.preventDefault();
      rateCurrent(grade);
    }
  }
});

$('wordForm').addEventListener('submit', (event) => {
  event.preventDefault();

  const term = $('wordTerm').value.trim();
  const meaning = $('wordMeaning').value.trim();
  if (!term || !meaning) {
    $('formError').textContent = t('Add both a word and its meaning.');
    return;
  }

  const id = $('wordId').value;
  const details = {
    term,
    meaning,
    example: $('wordExample').value.trim(),
    note: $('wordNote').value.trim(),
    tags: $('wordTags').value.split(',').map((tag) => tag.trim()).filter(Boolean),
    updatedAt: Date.now()
  };

  if (id) {
    const index = state.words.findIndex((word) => word.id === id);
    if (index >= 0) state.words[index] = { ...state.words[index], ...details };
  } else {
    state.words.unshift(createWord(details));
  }

  saveData();
  $('wordDialog').close();
  renderAll();
  toast(id ? t('Updated “{term}”.', { term }) : t('Added “{term}”.', { term }));
});

$('startReviewBtn').addEventListener('click', () => startReview());
$('revealBtn').addEventListener('click', revealAnswer);
$('flashcard').addEventListener('click', revealAnswer);
$('closeDialog').addEventListener('click', () => $('wordDialog').close());
$('cancelWord').addEventListener('click', () => $('wordDialog').close());
$('loadSamplesBtn').addEventListener('click', loadSamples);
$('importBtn').addEventListener('click', () => $('importInput').click());
$('exportJsonBtn').addEventListener('click', exportJson);
$('exportCsvBtn').addEventListener('click', exportCsv);
$('backupBtn').addEventListener('click', saveBackup);
$('restoreBtn').addEventListener('click', restoreBackup);

$('importInput').addEventListener('change', (event) => {
  const file = event.target.files?.[0];
  event.target.value = '';
  handleImport(file);
});

$('backupInput').addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  event.target.value = '';
  if (!file) return;
  await applyBackupText(await file.text());
});

$('searchInput').addEventListener('input', (event) => {
  state.query = event.target.value;
  renderLibrary();
});

$('languageSelect').addEventListener('change', (event) => {
  state.settings.language = setLanguage(event.target.value);
  saveData();
  renderAll();
  toast(t(state.settings.language === 'zh-CN' ? 'Language set to Chinese.' : 'Language set to English.'));
});

$('wordDialog').addEventListener('click', (event) => {
  const dialog = event.currentTarget;
  const rect = dialog.getBoundingClientRect();
  const outside =
    event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
  if (outside) dialog.close();
});

loadData();
$('languageSelect').value = currentLanguage();
renderAll();
