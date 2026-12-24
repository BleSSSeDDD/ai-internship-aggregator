# AI Internship Aggregator

A Go worker reads [career pages](scrapper/config/sites.txt) every six hours.
Ollama extracts internship listings from the page text. The worker sends them
to Kafka as [Protobuf messages](proto/vacancy.proto). A Spring Boot service
stores them in PostgreSQL and serves the React dashboard.

## Run locally

Requires Docker Compose and [Task](https://taskfile.dev/).

Older PostgreSQL 18 setups used an anonymous volume. Dump the database before recreating the container, then restore it.

```sh
cp .env.example .env
task up-with-model
```

The first run downloads `qwen2.5:3b`. To try the pipeline without waiting
for a scrape, add a listing in the [admin panel](http://localhost:2228)
and check the [dashboard](http://localhost:8081).

`k6 run tests/load.js` writes test listings. Local 10 VUs/30s, 643 req/s, HTTP p95 9.6ms, form-to-search p95 174ms, 0 errors.
[Worker](scrapper/cmd/worker/load_test.go) · 30 pages/30s, mock Ollama.

- [Kafka UI](http://localhost:8088) shows messages on the `internships` topic.
- `task test` runs the Go tests for the scraper and admin panel.
- `task down` stops the stack and keeps the volumes.
