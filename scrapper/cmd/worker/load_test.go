package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"
	"time"

	"github.com/BleSSSeDDD/ai-internship-aggregator/scrapper/gen/go/vacancy"
	"github.com/BleSSSeDDD/ai-internship-aggregator/scrapper/internal/infrastructure/aiprocessor"
	"github.com/BleSSSeDDD/ai-internship-aggregator/scrapper/internal/infrastructure/httpclient"
	"github.com/BleSSSeDDD/ai-internship-aggregator/scrapper/internal/usecase"
)

type countingPublisher struct {
	jobs atomic.Int64
}

func (p *countingPublisher) Publish(_ context.Context, jobs []*vacancy.CompanyInternship) error {
	p.jobs.Add(int64(len(jobs)))
	return nil
}

func (p *countingPublisher) Close() error { return nil }

// go test -bench=BenchmarkScrape -benchtime=30x ./cmd/worker
// Реальный лимит запросов. Страницы и ответы Ollama локальные, без записи в Kafka.
func BenchmarkScrape(b *testing.B) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/api/generate" {
			json.NewEncoder(w).Encode(map[string]string{
				"response": `[{"company_name":"Acme","position_name":"Go intern","tech_stack":["Go"]}]`,
			})
			return
		}
		fmt.Fprint(w, "<main>Acme, Go intern</main>")
	}))
	defer srv.Close()

	pub := &countingPublisher{}
	ai := aiprocessor.NewAiProcessor(srv.URL, "mock", 5*time.Second)
	scraper := usecase.NewScraperUsecase(httpclient.NewParser(), ai, pub)
	urls := make([]string, b.N)
	for i := range urls {
		urls[i] = fmt.Sprintf("%s/jobs/%d", srv.URL, i)
	}

	b.ResetTimer()
	runCycle(b.Context(), scraper, urls, 3)
	b.StopTimer()
	if got := pub.jobs.Load(); got != int64(b.N) {
		b.Fatalf("published %d jobs for %d pages", got, b.N)
	}
	b.ReportMetric(float64(b.N)/b.Elapsed().Seconds(), "pages/s")
}
