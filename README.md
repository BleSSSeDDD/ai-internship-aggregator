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

`k6 run tests/load.js` writes listings. Local p95 vs `57917c5` (15 VUs, 16k listings) · `/tech` 28.7→8.0ms, form-to-search 184→111ms.
[Worker](scrapper/cmd/worker/load_test.go) · 30 pages/30s, mock Ollama.

- [Kafka UI](http://localhost:8088) shows messages on the `internships` topic.
- `task test` runs the Go tests for the scraper and admin panel.
- `task down` stops the stack and keeps the volumes.
