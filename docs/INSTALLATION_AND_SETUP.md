# LearnPulse AI LMS — Installation, Setup & Deployment Guide

> **Target Platform:** Linux, macOS, Windows (WSL2)  
> **Containerization:** Docker Compose  
> **Development Baseline:** Java 21, Node.js 18+, PostgreSQL 16 + pgvector, Ollama  

---

## 1. System Prerequisites & Dependencies

Before setting up LearnPulse AI LMS, verify that the following dependencies are installed on the host system:

| Component | Minimum Version | Recommended Version | Verification Command |
| :--- | :--- | :--- | :--- |
| **Docker Engine** | 24.0+ | 26.0+ | `docker --version` |
| **Docker Compose** | v2.20+ | v2.27+ | `docker compose version` |
| **Java JDK** | 21 (LTS) | Eclipse Temurin 21 | `java --version` |
| **Maven** | 3.8.5+ | 3.9.6+ | `mvn --version` |
| **Node.js** | 18.0+ | 20.0+ / 22.0+ | `node --version` |
| **npm** | 9.0+ | 10.0+ | `npm --version` |
| **Ollama** *(if bare-metal)* | 0.3.0+ | 0.3.14+ | `ollama --version` |

---

## 2. Environment Configuration (`.env`)

The application requires an environment file `.env` at the project root. Copy the provided template to get started:

```bash
cp .env.example .env
```

### 2.1 Configuration Parameters Reference

| Variable Name | Default Value | Description |
| :--- | :--- | :--- |
| `SPRING_PROFILES_ACTIVE` | `prod` | Spring profile (`dev` or `prod`). Enforces strict JWT validation in `prod`. |
| `DB_HOST` | `db` | Database hostname (`db` in Docker, `localhost` in local dev). |
| `DB_PORT` | `5432` | PostgreSQL internal listening port. |
| `DB_NAME` | `learning_assistant_db` | Primary production database name. |
| `DB_USERNAME` | `postgres` | Database superuser username. |
| `DB_PASSWORD` | *(Secure string)* | Database superuser password. |
| `JWT_SECRET` | *(Base64 string)* | **Critical:** Must decode to $\ge 256$ bits (32 bytes). |
| `OLLAMA_BASE_URL` | `http://ollama:11434` | Ollama URL (`http://ollama:11434` in Docker, `http://localhost:11434` in dev). |
| `OLLAMA_MODEL` | `qwen2.5-coder:0.5b` | Text inference model name. |
| `OLLAMA_EMBEDDING_MODEL` | `nomic-embed-text:latest` | Vector embedding model name (768 dimensions). |
| `OLLAMA_TEMPERATURE` | `0.7` | Sampling temperature for text generation. |
| `OLLAMA_CONNECT_TIMEOUT_MS`| `15000` | Ollama HTTP connection timeout (15s). |
| `OLLAMA_READ_TIMEOUT_MS` | `360000` | Ollama HTTP response read timeout (6 minutes). |
| `FILE_UPLOAD_DIR` | `/app/uploads/` | Upload directory inside the container. |
| `FRONTEND_PORT` | `3000` | Host port for Nginx web frontend. |
| `BACKEND_PORT` | `8080` | Host port for Spring Boot REST API. |
| `DB_PORT_MAP` | `5432` | Host port for PostgreSQL database. |
| `OLLAMA_PORT_MAP` | `11434` | Host port for Ollama API server. |
| `ADMIN_EMAIL` | `admin@learnpulse.ai` | Primary system administrator email address. |
| `ADMIN_PASSWORD` | *(Set securely)* | Required when initializing an empty database. |

> [!IMPORTANT]
> The `.env` file contains sensitive operational secrets and is strictly ignored in version control (`.gitignore`). Never commit `.env` to Git repositories.

---

## 3. Docker Compose Multi-Container Deployment (Recommended)

Docker Compose deploys all 4 services on a dedicated bridge network (`learnpulse-network`).

### 3.1 Step 1: Start Services
Both `Dockerfile` (multi-stage Maven + Java 21 JRE) and `Dockerfile.frontend` (multi-stage Node + Nginx) build from source inside Docker, so no pre-built host JAR is required on a fresh clone. Execute the compose build and startup command:
```bash
docker compose up -d --build
```

### 3.2 Step 2: Verify Container Health
Check that all 4 containers reach `healthy` status:
```bash
docker compose ps
```
Expected output:
```text
NAME                     IMAGE                      STATUS                    PORTS
lmsinternship-backend    learnpulse-backend:week15  Up (healthy) 8080/tcp     0.0.0.0:8080->8080/tcp
lmsinternship-db         pgvector/pgvector:pg16     Up (healthy) 5432/tcp     0.0.0.0:5432->5432/tcp
lmsinternship-frontend   learnpulse-frontend:week15 Up (healthy) 80/tcp       0.0.0.0:3000->80/tcp
lmsinternship-ollama     ollama/ollama:0.3.14       Up (healthy) 11434/tcp    0.0.0.0:11434->11434/tcp
```

### 3.3 Step 3: Install Required AI Models in Ollama Container
When running for the first time, download the required language and embedding models into the persistent `ollama_data` volume:
```bash
docker exec -it lmsinternship-ollama ollama pull qwen2.5-coder:0.5b
docker exec -it lmsinternship-ollama ollama pull nomic-embed-text:latest
```
Verify the models are listed:
```bash
docker exec -it lmsinternship-ollama ollama list
```

### 3.4 Step 4: Access the Application
* **Frontend Web Application:** Open [http://localhost:3000](http://localhost:3000)
* **Backend REST API:** [http://localhost:8080](http://localhost:8080)
* **API Documentation (Swagger UI):** [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
* **Health Check Endpoint:** [http://localhost:8080/api/v1/status](http://localhost:8080/api/v1/status)

### 3.5 Stop or Restart Containers
* **Stop containers:** `docker compose stop`
* **Restart containers:** `docker compose restart`
* **Tear down containers (preserving database volume):** `docker compose down`
* **View logs:** `docker compose logs -f backend`

---

## 4. Local Bare-Metal Development Setup

If developing without full containerization, services can be run locally:

### 4.1 Database Setup (PostgreSQL 16 + pgvector)
1. Install PostgreSQL 16 and compile/install `pgvector`.
2. Create the application and test databases:
   ```sql
   CREATE DATABASE learning_assistant_db;
   CREATE DATABASE learning_assistant_test_db;
   \c learning_assistant_db;
   CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
   CREATE EXTENSION IF NOT EXISTS vector;
   \c learning_assistant_test_db;
   CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
   CREATE EXTENSION IF NOT EXISTS vector;
   ```

### 4.2 Local Ollama Server
1. Start Ollama: `ollama serve`
2. Pull required models:
   ```bash
   ollama pull qwen2.5-coder:0.5b
   ollama pull nomic-embed-text:latest
   ```

### 4.3 Backend Service (Spring Boot)
1. Configure `application.yml` or export environment variables for `DB_HOST=localhost` and `OLLAMA_BASE_URL=http://localhost:11434`.
2. Compile and package:
   ```bash
   mvn clean package -DskipTests
   ```
3. Run the Spring Boot application:
   ```bash
   mvn spring-boot:run
   ```

### 4.4 Frontend Application (React 19 + Vite)
1. Install NPM packages:
   ```bash
   npm install
   ```
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
   Access the dev server at `http://localhost:5173`.
3. Create a production build:
   ```bash
   npm run build
   ```

---

## 5. Database Safety & Minimal Test Setup

The release repository includes a minimal database safety test setup (`TestDatabaseSafetyGuard`, `TestDatabaseSafetyExecutionListener`, and `TestDatabaseSafetyGuardTest`) rather than the broader development integration test suite. Any future integration tests are configured via `src/test/resources/application.yml` to use `learning_assistant_test_db` (requiring `TEST_DB_PASSWORD` and `JWT_SECRET` environment variables when booting a Spring context).

### 5.1 Running the Database Safety Tests
```bash
mvn test
```
This executes `TestDatabaseSafetyGuardTest` to verify that production database connections (`learning_assistant_db`) are rejected while isolated test database connections (`learning_assistant_test_db`) are permitted.

### 5.2 Test Safety Guard
The codebase includes `TestDatabaseSafetyGuard` and `TestDatabaseSafetyExecutionListener` (registered via `src/test/resources/META-INF/spring.factories`):
* Prior to test execution, the guard inspects the active JDBC connection URL and catalog.
* If a test attempts to connect to `learning_assistant_db`, execution **aborts immediately** with an `IllegalStateException` to prevent test code from modifying production data.

---

## 6. Troubleshooting Common Issues

### 6.1 "The AI quiz generation service is currently offline or unreachable"
* **Cause:** The Ollama container is either not running or the required model is not installed.
* **Resolution:**
  1. Check Ollama status: `docker compose ps ollama`
  2. Verify installed models: `docker exec -it lmsinternship-ollama ollama list`
  3. Pull missing model: `docker exec -it lmsinternship-ollama ollama pull qwen2.5-coder:0.5b`

### 6.2 "JWT_SECRET validation failed / Insecure Key"
* **Cause:** In the `prod` profile, `JwtProvider` enforces keys with $\ge 256$ bits of entropy.
* **Resolution:** Ensure `JWT_SECRET` in `.env` is a valid Base64 string representing at least 32 bytes (256 bits).

### 6.3 "Port 5432 / 8080 / 3000 already in use"
* **Cause:** A local Postgres, Tomcat, or web server is already bound to the host port.
* **Resolution:** Change port mappings in `.env` (`DB_PORT_MAP=5433`, `BACKEND_PORT=8081`, `FRONTEND_PORT=3001`) and restart Docker Compose.

### 6.4 Missing Admin Password on Fresh Database
* **Cause:** `AdminAccountInitializer` requires `ADMIN_PASSWORD` to be explicitly provided when the database has 0 administrator records.
* **Resolution:** Provide `ADMIN_PASSWORD=YourPassword` in `.env` before booting a newly initialized database.
