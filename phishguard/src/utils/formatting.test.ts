import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCsvContent,
  escapeCsvCell,
  extractEmailDomain,
  formatPercent,
} from './formatting';

test('formatPercent formats decimals consistently', () => {
  assert.equal(formatPercent(42), '42.0%');
  assert.equal(formatPercent(33.34), '33.3%');
  assert.equal(formatPercent(Number.NaN), '0.0%');
});

test('escapeCsvCell escapes commas, quotes, and newlines', () => {
  assert.equal(escapeCsvCell('plain'), 'plain');
  assert.equal(escapeCsvCell('hello, world'), '"hello, world"');
  assert.equal(escapeCsvCell('say "hi"'), '"say ""hi"""');
  assert.equal(escapeCsvCell(null), '');
});

test('buildCsvContent produces valid CSV lines', () => {
  const csv = buildCsvContent(
    ['Name', 'Department', 'Score'],
    [
      ['Aarav Sharma', 'CSE', 85],
      ['Doe, Jane', 'Law', 90],
    ]
  );
  assert.equal(csv, 'Name,Department,Score\nAarav Sharma,CSE,85\n"Doe, Jane",Law,90');
});

test('extractEmailDomain returns lowercase domain', () => {
  assert.equal(extractEmailDomain('support@University-IT-Support.Example'), 'university-it-support.example');
});
