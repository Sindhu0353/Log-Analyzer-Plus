export type ErrorCategory = "Network Error" | "Configuration Error" | "Dependency Readiness Issue" | "Unknown";

export interface CategoryMatch {
  category: ErrorCategory;
  confidence: number;
  matchedKeywords: string[];
}

export interface Cause {
  title: string;
  description: string;
}

export interface Fix {
  step: number;
  title: string;
  description: string;
  code?: string;
}

export interface AnalysisResult {
  originalLine: string;
  topCategories: CategoryMatch[];
  primaryCategory: ErrorCategory;
  causes: Cause[];
  fixes: Fix[];
}

export interface LogAnalysis {
  totalLines: number;
  errorLines: number;
  results: AnalysisResult[];
  summary: {
    networkErrors: number;
    configErrors: number;
    dependencyErrors: number;
    unknownErrors: number;
  };
}

const ERROR_KEYWORDS = [
  "error", "err", "fail", "failed", "failure", "exception", "fatal",
  "critical", "panic", "abort", "crash", "refused", "unavailable",
  "timeout", "unreachable", "denied", "invalid", "cannot", "could not",
  "no such", "not found", "already in use", "permission denied",
  "oom", "killed", "exit code", "exited with", "unhealthy",
];

const CATEGORY_PATTERNS: {
  category: ErrorCategory;
  keywords: { keyword: string; weight: number }[];
}[] = [
  {
    category: "Network Error",
    keywords: [
      { keyword: "connection refused", weight: 1.0 },
      { keyword: "network unreachable", weight: 1.0 },
      { keyword: "connection timed out", weight: 0.9 },
      { keyword: "no route to host", weight: 0.9 },
      { keyword: "name or service not known", weight: 0.85 },
      { keyword: "address already in use", weight: 0.7 },
      { keyword: "dial tcp", weight: 0.8 },
      { keyword: "dns", weight: 0.75 },
      { keyword: "getaddrinfo", weight: 0.75 },
      { keyword: "EOF", weight: 0.5 },
      { keyword: "broken pipe", weight: 0.65 },
      { keyword: "network", weight: 0.4 },
      { keyword: "socket", weight: 0.5 },
      { keyword: "tcp", weight: 0.45 },
      { keyword: "http: server closed", weight: 0.6 },
      { keyword: "proxy error", weight: 0.6 },
      { keyword: "ssl", weight: 0.55 },
      { keyword: "tls", weight: 0.55 },
    ],
  },
  {
    category: "Configuration Error",
    keywords: [
      { keyword: "port already in use", weight: 1.0 },
      { keyword: "bind: address already in use", weight: 1.0 },
      { keyword: "invalid configuration", weight: 0.95 },
      { keyword: "env variable", weight: 0.8 },
      { keyword: "environment variable", weight: 0.8 },
      { keyword: "permission denied", weight: 0.85 },
      { keyword: "no such file or directory", weight: 0.75 },
      { keyword: "volume", weight: 0.55 },
      { keyword: "mount", weight: 0.6 },
      { keyword: "config", weight: 0.5 },
      { keyword: "invalid port", weight: 0.9 },
      { keyword: "OOMKilled", weight: 0.85 },
      { keyword: "memory limit", weight: 0.85 },
      { keyword: "cpu limit", weight: 0.75 },
      { keyword: "not found", weight: 0.4 },
      { keyword: "cannot open", weight: 0.6 },
      { keyword: "exec format error", weight: 0.85 },
      { keyword: "entrypoint", weight: 0.7 },
      { keyword: "invalid argument", weight: 0.65 },
    ],
  },
  {
    category: "Dependency Readiness Issue",
    keywords: [
      { keyword: "service unavailable", weight: 1.0 },
      { keyword: "waiting for", weight: 0.85 },
      { keyword: "depends_on", weight: 0.9 },
      { keyword: "database connection", weight: 0.9 },
      { keyword: "redis connection", weight: 0.9 },
      { keyword: "postgres", weight: 0.65 },
      { keyword: "mysql", weight: 0.65 },
      { keyword: "mongodb", weight: 0.65 },
      { keyword: "health check", weight: 0.75 },
      { keyword: "healthcheck", weight: 0.75 },
      { keyword: "container is unhealthy", weight: 0.95 },
      { keyword: "dependency failed", weight: 0.95 },
      { keyword: "not ready", weight: 0.8 },
      { keyword: "starting", weight: 0.4 },
      { keyword: "initializing", weight: 0.45 },
      { keyword: "retry", weight: 0.55 },
      { keyword: "max retries", weight: 0.75 },
      { keyword: "backoff", weight: 0.65 },
      { keyword: "upstream", weight: 0.6 },
    ],
  },
];

const CAUSES_MAP: Record<string, Cause[]> = {
  "Network Error": [
    {
      title: "Service not running on target host/port",
      description: "The destination service (database, API, microservice) is not started or crashed before your container tried to connect.",
    },
    {
      title: "Incorrect hostname or port in configuration",
      description: "The service name, hostname, or port number in your docker-compose or environment variables does not match the actual container name or exposed port.",
    },
    {
      title: "Missing network bridge between containers",
      description: "Containers are not attached to the same Docker network, so they cannot reach each other by service name.",
    },
  ],
  "Configuration Error": [
    {
      title: "Port already bound by another process",
      description: "The host port you are mapping is already occupied by another container or system service.",
    },
    {
      title: "Missing or incorrect environment variable",
      description: "A required environment variable (e.g., DATABASE_URL, API_KEY) is not defined or has an invalid value.",
    },
    {
      title: "Incorrect file path or volume mount",
      description: "A mounted volume path does not exist on the host, or the container's expected config file is missing.",
    },
  ],
  "Dependency Readiness Issue": [
    {
      title: "Database or dependent service not yet ready",
      description: "Your app started before its dependency (Postgres, Redis, MySQL) finished initializing and accepting connections.",
    },
    {
      title: "Missing health check configuration",
      description: "No health check is defined for the dependency, so Docker Compose does not wait for it to be truly ready before starting your service.",
    },
    {
      title: "Race condition in startup order",
      description: "depends_on only guarantees container start order, not service readiness. The dependent service may take extra time after its container starts.",
    },
  ],
  "Unknown": [
    {
      title: "Unrecognized error pattern",
      description: "The log line does not match known error patterns. The error could be application-specific.",
    },
    {
      title: "Application-level exception",
      description: "The error may originate from your application code rather than Docker or infrastructure.",
    },
    {
      title: "Missing log context",
      description: "The relevant part of the error may be on surrounding log lines not captured here.",
    },
  ],
};

const FIXES_MAP: Record<string, Fix[]> = {
  "Network Error": [
    {
      step: 1,
      title: "Verify the service is running",
      description: "Check that the target container or service is actually started and healthy.",
      code: "docker ps\ndocker compose ps",
    },
    {
      step: 2,
      title: "Check network connectivity",
      description: "Make sure both containers are on the same Docker network.",
      code: `# In docker-compose.yml, add shared network:
networks:
  app-network:
    driver: bridge

services:
  app:
    networks: [app-network]
  db:
    networks: [app-network]`,
    },
    {
      step: 3,
      title: "Use container service names as hostnames",
      description: "Within Docker Compose, reference other services by their service name, not 'localhost'.",
      code: `# Correct:
DATABASE_URL=postgres://user:pass@db:5432/mydb

# Wrong:
DATABASE_URL=postgres://user:pass@localhost:5432/mydb`,
    },
  ],
  "Configuration Error": [
    {
      step: 1,
      title: "Check for port conflicts",
      description: "Find what process is using the port and stop it, or map your container to a different host port.",
      code: "# Find which process is using port 5432:\nlsof -i :5432\n# Or:\nnetstat -tulpn | grep 5432\n\n# Kill it or use a different host port in docker-compose.yml:\nports:\n  - \"5433:5432\"",
    },
    {
      step: 2,
      title: "Define all required environment variables",
      description: "Add missing env vars to your docker-compose.yml or .env file.",
      code: `# docker-compose.yml:
services:
  app:
    environment:
      - DATABASE_URL=\${DATABASE_URL}
      - API_KEY=\${API_KEY}

# .env file:
DATABASE_URL=postgres://user:pass@db:5432/mydb
API_KEY=your-secret-key`,
    },
    {
      step: 3,
      title: "Fix file/volume paths",
      description: "Verify that host paths in volume mounts exist before running the container.",
      code: "# Verify host path exists:\nls -la ./my-config\n\n# In docker-compose.yml:\nvolumes:\n  - ./my-config:/app/config  # must exist on host",
    },
  ],
  "Dependency Readiness Issue": [
    {
      step: 1,
      title: "Add a healthcheck to your dependency service",
      description: "Define a health check so Docker knows when the service is truly ready.",
      code: `services:
  db:
    image: postgres:15
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 5s
      retries: 5`,
    },
    {
      step: 2,
      title: "Use 'depends_on' with condition: service_healthy",
      description: "Update your app's depends_on to wait for the dependency's health check to pass.",
      code: `services:
  app:
    depends_on:
      db:
        condition: service_healthy
  db:
    image: postgres:15
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 5s
      retries: 5`,
    },
    {
      step: 3,
      title: "Add a wait-for-it script or retry logic in your app",
      description: "If you cannot use healthchecks, add retry logic in your application startup to wait for the dependency.",
      code: `# Option 1: Use wait-for-it.sh
command: ["./wait-for-it.sh", "db:5432", "--", "python", "app.py"]

# Option 2: Add retry in application code
import time, psycopg2
for i in range(10):
    try:
        conn = psycopg2.connect(DATABASE_URL)
        break
    except Exception:
        print(f"DB not ready, retry {i+1}/10")
        time.sleep(3)`,
    },
  ],
  "Unknown": [
    {
      step: 1,
      title: "View full container logs",
      description: "Check all logs from the container to get more context around the error.",
      code: "docker logs <container_name> --tail 100\n# Or for docker compose:\ndocker compose logs --tail 100",
    },
    {
      step: 2,
      title: "Inspect the container state",
      description: "Check the container's exit code and status for clues about what went wrong.",
      code: "docker inspect <container_name> | grep -A 10 'State'\n# Or:\ndocker compose ps",
    },
    {
      step: 3,
      title: "Search the error message online",
      description: "Copy the exact error message and search GitHub issues, Stack Overflow, or the official docs for your Docker image.",
    },
  ],
};

export function isErrorLine(line: string): boolean {
  const lower = line.toLowerCase();
  return ERROR_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()));
}

export function classifyLine(line: string): CategoryMatch[] {
  const lower = line.toLowerCase();
  const scoreMap: Partial<Record<ErrorCategory, { score: number; keywords: string[] }>> = {};

  for (const { category, keywords } of CATEGORY_PATTERNS) {
    for (const { keyword, weight } of keywords) {
      if (lower.includes(keyword.toLowerCase())) {
        if (!scoreMap[category]) {
          scoreMap[category] = { score: 0, keywords: [] };
        }
        scoreMap[category]!.score += weight;
        scoreMap[category]!.keywords.push(keyword);
      }
    }
  }

  const results: CategoryMatch[] = Object.entries(scoreMap).map(([cat, val]) => ({
    category: cat as ErrorCategory,
    confidence: Math.min(val.score, 1.0),
    matchedKeywords: val.keywords,
  }));

  results.sort((a, b) => b.confidence - a.confidence);

  if (results.length === 0) {
    return [{ category: "Unknown", confidence: 0.1, matchedKeywords: [] }];
  }

  const top = results.slice(0, 3);
  const total = top.reduce((sum, r) => sum + r.confidence, 0);
  return top.map((r) => ({
    ...r,
    confidence: total > 0 ? parseFloat((r.confidence / total).toFixed(2)) : r.confidence,
  }));
}

export function analyzeLogs(rawInput: string): LogAnalysis {
  const allLines = rawInput.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
  const errorLines = allLines.filter(isErrorLine);

  const summary = {
    networkErrors: 0,
    configErrors: 0,
    dependencyErrors: 0,
    unknownErrors: 0,
  };

  const results: AnalysisResult[] = errorLines.map((line) => {
    const topCategories = classifyLine(line);
    const primaryCategory = topCategories[0]?.category ?? "Unknown";

    if (primaryCategory === "Network Error") summary.networkErrors++;
    else if (primaryCategory === "Configuration Error") summary.configErrors++;
    else if (primaryCategory === "Dependency Readiness Issue") summary.dependencyErrors++;
    else summary.unknownErrors++;

    return {
      originalLine: line,
      topCategories,
      primaryCategory,
      causes: CAUSES_MAP[primaryCategory] ?? CAUSES_MAP["Unknown"],
      fixes: FIXES_MAP[primaryCategory] ?? FIXES_MAP["Unknown"],
    };
  });

  return {
    totalLines: allLines.length,
    errorLines: errorLines.length,
    results,
    summary,
  };
}

export const SAMPLE_LOGS = `2024-01-15T10:23:14.451Z INFO  Starting application server...
2024-01-15T10:23:14.892Z ERROR dial tcp 172.18.0.3:5432: connect: connection refused
2024-01-15T10:23:15.102Z ERROR Failed to connect to database after 3 retries
2024-01-15T10:23:16.300Z WARN  Service unavailable: upstream db not responding
2024-01-15T10:23:17.001Z ERROR bind: address already in use 0.0.0.0:8080
2024-01-15T10:23:18.203Z ERROR no such file or directory: /app/config/settings.yml
2024-01-15T10:23:19.450Z ERROR postgres: connection timed out after 30s
2024-01-15T10:23:20.100Z FATAL container is unhealthy: health check failed
2024-01-15T10:23:21.334Z ERROR OOMKilled: container exceeded memory limit 512Mi
2024-01-15T10:23:22.101Z ERROR permission denied: cannot open /var/run/docker.sock
2024-01-15T10:23:23.400Z ERROR exec format error: wrong architecture (amd64 vs arm64)`;
