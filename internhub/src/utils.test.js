import assert from 'node:assert/strict';
import test from 'node:test';
import { parseDeadline, formatSalary, getSalaryStats } from './utils.js';

test('unspecified salaries are excluded from the average', () => {
  const { avg } = getSalaryStats([{ minSalary: 0 }, {}, { minSalary: 60000 }]);
  assert.equal(avg, 60000);
  assert.equal(formatSalary(0), 'Не указана');
  assert.equal(formatSalary(60000), `${avg.toLocaleString('ru-RU')} ₽`);
});

test('Russian and ISO calendar dates refer to the same local day', () => {
  const expected = new Date(2027, 1, 3);
  for (const raw of ['03.02.2027', '3/2/27', '03-02-2027', '2027-02-03']) {
    assert.deepEqual(parseDeadline(raw), expected, raw);
  }
});

test('rejects invalid deadlines instead of moving them into next month', () => {
  assert.equal(parseDeadline('31.04.2027'), null);
  assert.equal(parseDeadline('2027-02-29'), null);
  assert.deepEqual(parseDeadline('29.02.2028'), new Date(2028, 1, 29));
});
