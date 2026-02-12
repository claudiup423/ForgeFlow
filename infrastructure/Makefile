.PHONY: up down build dev logs clean db-migrate db-reset model-pull

# Start all services
up:
	docker-compose -f docker-compose.yml up -d

# Stop all services
down:
	docker-compose -f docker-compose.yml down

# Build all containers
build:
	docker-compose -f docker-compose.yml build

# Start in dev mode with logs
dev:
	docker-compose -f docker-compose.yml up

# View logs
logs:
	docker-compose -f docker-compose.yml logs -f

# Clean everything
clean:
	docker-compose -f docker-compose.yml down -v --remove-orphans

# Database migrations
db-migrate:
	docker-compose -f docker-compose.yml exec api alembic upgrade head

# Reset database
db-reset:
	docker-compose -f docker-compose.yml exec api alembic downgrade base
	docker-compose -f docker-compose.yml exec api alembic upgrade head

# Pull LLM model into Ollama container
model-pull:
	docker-compose -f docker-compose.yml exec ollama ollama pull ${OLLAMA_MODEL:-llama3.2}

# Run API tests
test-api:
	docker-compose -f docker-compose.yml exec api python -m pytest -v

# Run all tests
test:
	cd .. && npm run test
	cd ../apps/api && python -m pytest -v
