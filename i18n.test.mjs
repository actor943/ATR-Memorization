import test from 'node:test';
import assert from 'node:assert/strict';
import { currentLanguage, initLanguage, plural, setLanguage, t } from './i18n.js';

test('defaults to English', () => {
  initLanguage('en');
  assert.equal(currentLanguage(), 'en');
  assert.equal(t('Review {count}', { count: 3 }), 'Review 3');
});

test('Chinese mode translates strings and variables', () => {
  initLanguage('zh-CN');
  assert.equal(t('Review {count}', { count: 3 }), '复习 3');
  assert.equal(t('Restored {words} and {records}.', { words: '2 个单词', records: '5 条复习记录' }), '已恢复 2 个单词和 5 条复习记录。');
});

test('plural uses Chinese nouns without English plural endings', () => {
  initLanguage('zh-CN');
  assert.equal(plural(1, 'word'), '1 个单词');
  assert.equal(plural(6, 'review record'), '6 条复习记录');

  initLanguage('en');
  assert.equal(plural(1, 'word'), '1 word');
  assert.equal(plural(6, 'word'), '6 words');
});

test('language setter normalizes Chinese aliases', () => {
  assert.equal(setLanguage('zh'), 'zh-CN');
  assert.equal(currentLanguage(), 'zh-CN');
  assert.equal(setLanguage('en'), 'en');
});
