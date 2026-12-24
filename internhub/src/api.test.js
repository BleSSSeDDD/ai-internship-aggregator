import assert from 'node:assert/strict';
import test from 'node:test';
import { searchInternships } from './api.js';

test('only web links can be opened from a listing', async (t) => {
  globalThis.window = { location: { origin: 'https://example.test' } };
  t.after(() => { delete globalThis.window; });
  const urls = ['https://example.test/jobs/1', 'invalid', 'file:///local', null];
  t.mock.method(globalThis, 'fetch', async () => Response.json(urls.map((sourceUrl, id) => ({ id, sourceUrl }))));
  const jobs = await searchInternships();
  assert.deepEqual(jobs.map((job) => job.sourceUrl), [urls[0], '', '', '']);
});

test('filtered results request each page once and keep all filters', async (t) => {
  globalThis.window = { location: { origin: 'https://example.test' } };
  t.after(() => { delete globalThis.window; });

  const pages = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    const { searchParams } = new URL(url);
    const page = Number(searchParams.get('page'));
    pages.push(page);
    assert.deepEqual(searchParams.getAll('tech'), ['Go', 'C++']);
    assert.equal(searchParams.get('location'), 'Санкт-Петербург');
    return Response.json({ content: [{ id: page }], totalPages: 3 });
  });

  const jobs = await searchInternships({ tech: ['Go', 'C++'], location: 'Санкт-Петербург' });
  assert.deepEqual(pages, [0, 1, 2]);
  assert.deepEqual(jobs.map((job) => job.id), [0, 1, 2]);
});
