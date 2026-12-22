# AI Internship Aggregator

A Go worker reads [career pages](scrapper/config/sites.txt) every six hours.
Ollama extracts internship listings from the page text. The worker sends them
to Kafka as [Protobuf messages](proto/vacancy.proto). A Spring Boot service
stores them in PostgreSQL and serves the React dashboard.

## Run locally

Requires Docker Compose and [Task](https://taskfile.dev/).

```sh
cp .env.example .env
task up-with-model
```

The first run downloads `qwen2.5:3b`. To try the pipeline without waiting
for a scrape, add a listing in the [admin panel](http://localhost:2228)
and check the [dashboard](http://localhost:8081).

- [Kafka UI](http://localhost:8088) shows messages on the `internships` topic.
- `task test` runs the Go tests for the scraper and admin panel.
- `task down` stops the stack and keeps the volumes.
