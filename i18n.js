const LANGUAGE_KEY = 'atr-memorization.language';

const STATIC_TEXT = {
  'Dashboard': '仪表盘',
  'Library': '词库',
  'Review': '复习',
  '+ Add word': '+ 添加单词',
  'Daily vocabulary practice': '每日词汇练习',
  'Turn unknown words into words you own.': '把生词变成你真正掌握的单词。',
  'Small, focused reviews at the right time. Add a word once, then let the schedule keep it fresh.':
    '在合适的时间做简短而专注的复习。添加一次单词，之后由复习计划帮你保持记忆。',
  "Start today's review": '开始今日复习',
  'Browse library': '浏览词库',
  'due now': '待复习',
  'Your review queue is clear. Add a word to begin.': '复习队列已清空。添加一个单词开始吧。',
  'Total words': '单词总数',
  'in your collection': '词条总数',
  'Due now': '当前待复习',
  'ready to review': '可以复习',
  'Mastered': '已掌握',
  '5+ correct reviews': '正确复习 5 次以上',
  'Streak': '连续天数',
  'consecutive practice': '连续学习',
  'Due today': '今日待复习',
  'Start here to keep your memory sharp.': '从这里开始，让记忆保持敏锐。',
  'See all': '查看全部',
  'This week': '本周',
  'Reviews completed each day.': '每日完成的复习次数。',
  'Recently added': '最近添加',
  'Your newest vocabulary.': '最近收录的词汇。',
  'View library': '查看词库',
  'Your collection': '你的词库',
  'Word library': '单词库',
  'Search words': '搜索单词',
  'Search words or meanings': '搜索单词或释义',
  'Filter words': '筛选单词',
  'All': '全部',
  'Due': '待复习',
  'New': '新词',
  'Learning': '学习中',
  'Familiar': '熟悉',
  'Import': '导入',
  'Export format': '导出格式',
  'Backup and restore': '备份与恢复',
  'Save backup': '保存备份',
  'Restore': '恢复',
  'Word': '单词',
  'Meaning': '释义',
  'Tags': '标签',
  'Progress': '进度',
  'Next review': '下次复习',
  'Actions': '操作',
  'No words found': '未找到单词',
  'Add a word': '添加单词',
  'Load sample words': '加载示例单词',
  '← Dashboard': '← 仪表盘',
  "You're all caught up": '全部复习完成',
  'Open library': '打开词库',
  'What does this word mean?': '这个单词是什么意思？',
  'Flashcard': '记忆卡片',
  'New word': '新词',
  'Click the card or press Space to reveal': '点击卡片或按空格键显示答案',
  'Reveal meaning': '显示释义',
  'Again': '重来',
  'Hard': '困难',
  'Good': '良好',
  'Easy': '简单',
  '10 min · 1': '10 分钟 · 1',
  'Short · 2': '较短 · 2',
  'Steady · 3': '适中 · 3',
  'Long · 4': '较长 · 4',
  'Space to reveal · 1 Again · 2 Hard · 3 Good · 4 Easy':
    '空格显示 · 1 重来 · 2 困难 · 3 良好 · 4 简单',
  'Vocabulary': '词汇',
  'Add a word': '添加单词',
  'Close dialog': '关闭对话框',
  'Example sentence': '例句',
  'Personal note': '个人笔记',
  'Tags': '标签',
  'Separate multiple tags with commas.': '多个标签请用逗号分隔。',
  'Cancel': '取消',
  'Save word': '保存单词',
  'Language': '语言',
  'ATR Memorization — Memorize unfamiliar English words': 'ATR Memorization — 记住陌生英语单词'
};

const ATTRIBUTE_TEXT = {
  placeholder: {
    'Search words or meanings': '搜索单词或释义',
    'e.g. resilient': '例如 resilient',
    'Able to recover after difficulty': '能够从困难中恢复',
    'She remained resilient after the setback.': '她在挫折之后依然坚韧。',
    'A useful word for describing people': '描述人物时很有用的词',
    'personality, writing': '性格, 写作'
  },
  'aria-label': {
    'Wordkeeper home': 'ATR Memorization 首页',
    'ATR Memorization home': 'ATR Memorization 首页',
    'Main navigation': '主导航',
    'Filter words': '筛选单词',
    'Export format': '导出格式',
    'Backup and restore': '备份与恢复',
    'Flashcard': '记忆卡片',
    'Close dialog': '关闭对话框',
    'Search words': '搜索单词',
    'Language': '语言'
  },
  title: {}
};

const DYNAMIC_TEXT = {
  'Your browser could not save the data. Check available storage.': '浏览器无法保存数据，请检查可用存储空间。',
  'Recently': '最近',
  'No meaning yet': '暂无释义',
  "Start today's review": '开始今日复习',
  'Due': '待复习',
  'Mastered': '已掌握',
  'New': '新词',
  'Learning': '学习中',
  'Familiar': '熟悉',
  'Review {count}': '复习 {count}',
  'Start today’s review': '开始今日复习',
  '{count} ready for a quick review.': '有 {count} 可以复习。',
  'Your review queue is clear. Come back tomorrow or add a new word.': '复习队列已清空。明天再来，或添加一个新单词。',
  'Your review queue is clear. Add a word to begin.': '复习队列已清空。添加一个单词开始吧。',
  'Nothing due right now.': '当前没有待复习内容。',
  'No words yet. Add one to get started.': '还没有单词，添加一个开始吧。',
  '{summary}': '{summary}',
  'No words match this search or filter.': '没有符合搜索或筛选条件的单词。',
  'Add your first word or try a sample set.': '添加第一个单词，或试试示例词库。',
  'Review': '复习',
  'Edit': '编辑',
  'Delete': '删除',
  '0 of 0': '0 / 0',
  'Session complete': '复习完成',
  "You're all caught up": '全部复习完成',
  'Nice work — you reviewed {count}.': '做得很好 — 你复习了 {count}。',
  'There are no words due right now. Add a new word or come back later.': '当前没有待复习单词。添加新单词或稍后再来。',
  '{current} of {total} · {count} reviewed': '第 {current} / {total} 个 · 已复习 {count}',
  'No meaning added yet.': '尚未添加释义。',
  'Note: {note}': '笔记：{note}',
  'Session complete — {count} reviewed.': '复习完成 — 已复习 {count}。',
  'Edit word': '编辑单词',
  'Add a word': '添加单词',
  'Save changes': '保存修改',
  'Save word': '保存单词',
  'Delete “{term}” from your library?': '要从词库中删除“{term}”吗？',
  'Deleted “{term}”.': '已删除“{term}”。',
  'The sample words are already in your library.': '示例单词已在你的词库中。',
  'Added {count}.': '已添加 {count}。',
  'Add both a word and its meaning.': '请填写单词和释义。',
  'Updated “{term}”.': '已更新“{term}”。',
  'Added “{term}”.': '已添加“{term}”。',
  'Exported your library as JSON.': '已将词库导出为 JSON。',
  'Exported your library as CSV.': '已将词库导出为 CSV。',
  'Could not restore: {error}': '无法恢复：{error}',
  'Restore {words} and {records}? Your current library will be replaced.':
    '要恢复 {words} 和 {records} 吗？当前词库将被替换。',
  'Restored {words} and {records}.': '已恢复 {words}和 {records}。',
  'Saved a full backup with review history.': '已保存包含完整复习记录的备份。',
  'Save ATR Memorization backup': '保存 ATR Memorization 备份',
  'ATR Memorization Backup': 'ATR Memorization 备份',
  'Restore ATR Memorization backup': '恢复 ATR Memorization 备份',
  'Could not save backup: {error}': '无法保存备份：{error}',
  'Could not restore backup: {error}': '无法恢复备份：{error}',
  'The CSV file has no word rows.': 'CSV 文件中没有单词行。',
  'The CSV needs term and meaning columns.': 'CSV 文件需要 term 和 meaning 两列。',
  'No word list found in the JSON file.': 'JSON 文件中未找到单词列表。',
  'Imported {words}, skipped {skipped}.': '已导入 {words}，跳过 {skipped}。',
  'Could not import: {error}': '无法导入：{error}',
  'Unsupported backup version: {version}': '不支持的备份版本：{version}',
  'The backup has no word list.': '备份中没有单词列表。',
  'Backup checksum does not match; the file may be damaged.': '备份校验和不匹配，文件可能已损坏。',
  'This is not an ATR Memorization backup.': '这不是 ATR Memorization 备份文件。',
  'Language set to Chinese.': '语言已设置为中文。',
  'Language set to English.': '语言已设置为英语。'
};

const NOUNS_ZH = {
  word: '个单词',
  words: '个单词',
  day: '天',
  days: '天',
  review: '次复习',
  reviews: '次复习',
  'review record': '条复习记录',
  'review records': '条复习记录',
  'sample word': '个示例单词',
  'sample words': '个示例单词'
};

let language = 'en';

function normalize(value) {
  return value === 'zh-CN' || value === 'zh' || value === 'chinese' ? 'zh-CN' : 'en';
}

function storageGet() {
  try {
    return globalThis.localStorage?.getItem(LANGUAGE_KEY) || null;
  } catch {
    return null;
  }
}

function storageSet(value) {
  try {
    globalThis.localStorage?.setItem(LANGUAGE_KEY, value);
  } catch {
    // Storage may be unavailable in tests or private browsing.
  }
}

export function initLanguage(value) {
  language = normalize(value || storageGet() || 'en');
  return language;
}

export function currentLanguage() {
  return language;
}

export function isChinese() {
  return language === 'zh-CN';
}

export function setLanguage(value) {
  language = normalize(value);
  storageSet(language);
  return language;
}

export function t(source, variables = {}) {
  const key = String(source ?? '');
  const table = language === 'zh-CN' ? DYNAMIC_TEXT : null;
  let result = table?.[key] ?? key;

  for (const [name, value] of Object.entries(variables)) {
    result = result.replaceAll(`{${name}}`, String(value));
  }
  return result;
}

export function plural(count, singular, pluralForm = `${singular}s`) {
  if (language === 'zh-CN') {
    return `${count} ${NOUNS_ZH[singular] || NOUNS_ZH[pluralForm] || singular}`;
  }
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

function buildReverseMap(map) {
  return Object.fromEntries(Object.entries(map).map(([english, chinese]) => [chinese, english]));
}

const REVERSE_STATIC_TEXT = buildReverseMap(STATIC_TEXT);
const REVERSE_ATTRIBUTE_TEXT = Object.fromEntries(
  Object.entries(ATTRIBUTE_TEXT).map(([attribute, map]) => [attribute, buildReverseMap(map)])
);

function translateValue(attribute, value) {
  if (language === 'zh-CN') return ATTRIBUTE_TEXT[attribute]?.[value] ?? value;
  return REVERSE_ATTRIBUTE_TEXT[attribute]?.[value] ?? value;
}

export function applyStaticTranslations(root = globalThis.document) {
  if (!root) return;

  if (root === globalThis.document) {
    root.documentElement.lang = language === 'zh-CN' ? 'zh-CN' : 'en';
    root.title = t('ATR Memorization — Memorize unfamiliar English words');
  }

  for (const element of root.querySelectorAll('*')) {
    for (const node of element.childNodes) {
      if (node.nodeType !== 3) continue;
      const raw = node.nodeValue;
      const trimmed = raw.trim();
      if (!trimmed) continue;

      const translated = language === 'zh-CN' ? STATIC_TEXT[trimmed] : REVERSE_STATIC_TEXT[trimmed];
      if (translated) node.nodeValue = raw.replace(trimmed, translated);
    }

    for (const attribute of Object.keys(ATTRIBUTE_TEXT)) {
      if (!element.hasAttribute(attribute)) continue;
      element.setAttribute(attribute, translateValue(attribute, element.getAttribute(attribute)));
    }
  }
}
