# RUTAPULSO Backend Go - Makefile
# Usage: make <target>

.PHONY: help
help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

# =============================================================================
# DEVELOPMENT
# =============================================================================
.PHONY: deps
deps: ## Download and verify dependencies
	go mod download
	go mod verify

.PHONY: tidy
tidy: ## Tidy and vendor dependencies
	go mod tidy
	go work sync

.PHONY: fmt
fmt: ## Format code
	go fmt ./...

.PHONY: vet
vet: ## Run go vet
	go vet ./...

.PHONY: lint
lint: ## Run golangci-lint
	golangci-lint run ./...

.PHONY: generate
generate: ## Generate code (sqlc, protobuf, mocks)
	@for config in internal/*/infrastructure/sqlc.yaml; do \
		if [ -f "$$config" ]; then \
			echo "Generating sqlc for $$config"; \
			sqlc generate -f "$$config"; \
		fi; \
	done
	go generate ./...

# =============================================================================
# TESTING (TDD - Run tests FIRST, then implement)
# =============================================================================
.PHONY: test
test: ## Run all tests with race detector and coverage
	go test -race -coverprofile=coverage.out -covermode=atomic ./...

.PHONY: test-unit
test-unit: ## Run unit tests only (short)
	go test -short -race ./...

.PHONY: test-integration
test-integration: ## Run integration tests (requires infra)
	go test -tags=integration -race ./...

.PHONY: test-watch
test-watch: ## Watch and run tests on change
	@which reflex > /dev/null || go install github.com/cespare/reflex@latest
	reflex -r '\.go$$' -s -- sh -c 'go test -race ./...'

.PHONY: test-coverage
test-coverage: test ## Open coverage report in browser
	go tool cover -html=coverage.out

.PHONY: test-bench
test-bench: ## Run benchmarks
	go test -bench=. -benchmem -run=^$$ ./...

# =============================================================================
# DATABASE (golang-migrate)
# =============================================================================
.PHONY: db-create
db-create: ## Create migration files (usage: make db-create name=create_vehicles_table)
	migrate create -ext sql -dir migrations -seq $(name)

.PHONY: db-up
db-up: ## Run migrations up
	migrate -path migrations -database "$(DATABASE_URL)" up

.PHONY: db-down
db-down: ## Run migrations down (usage: make db-down steps=1)
	migrate -path migrations -database "$(DATABASE_URL)" down $(steps)

.PHONY: db-force
db-force: ## Force migration version (usage: make db-force version=1)
	migrate -path migrations -database "$(DATABASE_URL)" force $(version)

.PHONY: db-version
db-version: ## Show current migration version
	migrate -path migrations -database "$(DATABASE_URL)" version

.PHONY: db-seed
db-seed: ## Run seed data
	go run ./cmd/seed/main.go

# =============================================================================
# SQLC
# =============================================================================
.PHONY: sqlc
sqlc: ## Generate sqlc code for all domains
	@for config in internal/*/infrastructure/sqlc.yaml; do \
		if [ -f "$$config" ]; then \
			echo "Generating sqlc for $$config"; \
			sqlc generate -f "$$config"; \
		fi; \
	done

.PHONY: sqlc-verify
sqlc-verify: ## Verify sqlc generates without changes
	@for config in internal/*/infrastructure/sqlc.yaml; do \
		if [ -f "$$config" ]; then \
			echo "Verifying sqlc for $$config"; \
			sqlc generate -f "$$config"; \
		fi; \
	done
	git diff --exit-code

# =============================================================================
# BUILD
# =============================================================================
.PHONY: build
build: ## Build all services
	@for service in api-gateway fleet-service maintenance-service telemetry-service worker; do \
		echo "Building $$service..."; \
		CGO_ENABLED=0 GOOS=linux go build -ldflags="-w -s" -o bin/$$service ./cmd/$$service; \
	done

.PHONY: build-api-gateway
build-api-gateway: ## Build API Gateway
	CGO_ENABLED=0 GOOS=linux go build -ldflags="-w -s" -o bin/api-gateway ./cmd/api-gateway

.PHONY: build-fleet-service
build-fleet-service: ## Build Fleet Service
	CGO_ENABLED=0 GOOS=linux go build -ldflags="-w -s" -o bin/fleet-service ./cmd/fleet-service

.PHONY: build-maintenance-service
build-maintenance-service: ## Build Maintenance Service
	CGO_ENABLED=0 GOOS=linux go build -ldflags="-w -s" -o bin/maintenance-service ./cmd/maintenance-service

.PHONY: build-telemetry-service
build-telemetry-service: ## Build Telemetry Service
	CGO_ENABLED=0 GOOS=linux go build -ldflags="-w -s" -o bin/telemetry-service ./cmd/telemetry-service

.PHONY: build-worker
build-worker: ## Build Worker
	CGO_ENABLED=0 GOOS=linux go build -ldflags="-w -s" -o bin/worker ./cmd/worker

# =============================================================================
# DOCKER
# =============================================================================
.PHONY: docker-build
docker-build: ## Build all Docker images
	docker build -t rutapulso/api-gateway:latest -f docker/Dockerfile.api-gateway .
	docker build -t rutapulso/fleet-service:latest -f docker/Dockerfile.fleet-service .
	docker build -t rutapulso/maintenance-service:latest -f docker/Dockerfile.maintenance-service .
	docker build -t rutapulso/telemetry-service:latest -f docker/Dockerfile.telemetry-service .
	docker build -t rutapulso/worker:latest -f docker/Dockerfile.worker .

.PHONY: docker-push
docker-push: ## Push Docker images (usage: make docker-push tag=v1.0.0)
	docker tag rutapulso/api-gateway:latest rutapulso/api-gateway:$(tag)
	docker push rutapulso/api-gateway:$(tag)
	# Repeat for other services...

# =============================================================================
# DEVELOPMENT SERVICES
# =============================================================================
.PHONY: run-api-gateway
run-api-gateway: ## Run API Gateway locally
	go run ./cmd/api-gateway

.PHONY: run-fleet-service
run-fleet-service: ## Run Fleet Service locally
	go run ./cmd/fleet-service

.PHONY: run-maintenance-service
run-maintenance-service: ## Run Maintenance Service locally
	go run ./cmd/maintenance-service

.PHONY: run-telemetry-service
run-telemetry-service: ## Run Telemetry Service locally
	go run ./cmd/telemetry-service

.PHONY: run-worker
run-worker: ## Run Worker locally
	go run ./cmd/worker

# =============================================================================
# CI/CD
# =============================================================================
.PHONY: ci
ci: deps fmt vet lint test sqlc-verify ## Run full CI pipeline locally

.PHONY: pre-commit
pre-commit: fmt vet test-unit ## Run pre-commit checks

# =============================================================================
# TOOLS
# =============================================================================
.PHONY: tools
tools: ## Install development tools
	go install github.com/sqlc-dev/sqlc/cmd/sqlc@latest
	go install github.com/golangci/golangci-lint/cmd/golangci-lint@latest
	go install -tags 'postgres' github.com/golang-migrate/migrate/v4/cmd/migrate@latest
	go install github.com/cespare/reflex@latest
	go install google.golang.org/protobuf/cmd/protoc-gen-go@latest
	go install google.golang.org/grpc/cmd/protoc-gen-go-grpc@latest
	go install github.com/golang/mock/mockgen@latest

.PHONY: mockgen
mockgen: ## Generate mocks for interfaces
	mockgen -source=internal/shared/errors.go -destination=internal/shared/mocks/errors_mock.go -package=mocks
	mockgen -source=internal/fleet/interfaces/repository.go -destination=internal/fleet/mocks/repository_mock.go -package=mocks
	# Add more as needed

.DEFAULT_GOAL := help