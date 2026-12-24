import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

test('the service worker leaves listings and external requests to the browser', () => {
  const handlers = {};
  const self = {
    location: new URL('https://example.test/'),
    addEventListener: (name, handler) => { handlers[name] = handler; }
  };
  runInNewContext(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'), { self, URL });

  for (const path of ['/api/internship/all?page=0', '/api/internship/?tech=Go', 'https://other.test/']) {
    handlers.fetch({
      request: new Request(new URL(path, self.location)),
      respondWith: () => assert.fail('unexpected cache lookup for ' + path)
    });
  }
});
