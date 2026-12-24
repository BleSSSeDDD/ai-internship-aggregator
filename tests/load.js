import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';

const base = __ENV.BASE_URL || 'http://localhost:8081';
const admin = __ENV.ADMIN_URL || 'http://localhost:2228';
const api = base + '/api/internship';

const publish = new Trend('submit_form', true);
const visible = new Trend('submit_to_visible', true);
const dashboard = new Trend('dashboard_html', true);
const list = new Trend('list_page', true);
const search = new Trend('search', true);
const tech = new Trend('technologies', true);

export const options = {
  vus: Number(__ENV.VUS || 10),
  duration: __ENV.DURATION || '30s',
  summaryTrendStats: ['med', 'p(95)', 'p(99)', 'max'],
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
  },
};

function get(url, metric, name) {
  const res = http.get(url, { tags: { name } });
  metric.add(res.timings.duration);
  return res;
}

export default function () {
  const id = `load-${Date.now()}-${__VU}-${__ITER}`;
  const source = `https://example.test/${id}`;
  const start = Date.now();
  const res = http.post(admin + '/submit', {
    company_name: id, position_name: 'Go intern', tech_stack: 'Go, Kafka',
    location: 'Moscow', min_salary: '80000', source_url: source,
  });
  publish.add(res.timings.duration);
  if (!check(res, { 'published': (r) => r.status === 200 && r.body.includes('alert-success') })) return;

  // A successful POST only confirms the Kafka write.
  let found = false;
  while (Date.now() - start < 10000) {
    const page = get(`${api}?companyName=${id}&tech=Go`, search, 'GET /search');
    if (page.status !== 200) break;
    const jobs = page.json('content');
    if (jobs.some((job) => job.sourceUrl === source && job.positionName === 'Go intern')) {
      visible.add(Date.now() - start);
      found = Date.now() - start <= 10000;
      break;
    }
    sleep(0.05);
  }
  check(found, { 'visible in search within 10s': (ok) => ok });

  const home = get(base + '/', dashboard, 'GET /');
  check(home, { 'dashboard': (r) => r.status === 200 && r.body.includes('<title>InternHub</title>') });

  const page = get(api + '/all?size=20', list, 'GET /all');
  check(page, { 'nonempty page': (r) => r.status === 200 && r.json('content').length > 0 });
  const stack = get(api + '/tech', tech, 'GET /tech');
  check(stack, { 'tech filter': (r) => r.status === 200 && r.json().some((t) => t.technology === 'Go') });
}
