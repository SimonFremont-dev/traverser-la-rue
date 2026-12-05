# syntax=docker/dockerfile:1

# Stage 1: Build Go backend
FROM golang:1.26-alpine AS go-build

# gcc/musl-dev are required for CGO (mattn/go-sqlite3)
RUN apk add --no-cache gcc musl-dev

WORKDIR /src
COPY go.mod go.sum* ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=1 GOOS=linux go build -o /bin/traverser-la-rue ./cmd/traverser-la-rue

# Stage 2: Build React frontend
FROM node:20-alpine AS frontend-build

WORKDIR /app
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web ./
RUN npm run build

# Stage 3: Final image
FROM alpine:3.20

# Install certificates and dependencies
RUN apk --no-cache add ca-certificates tzdata wget

WORKDIR /app
RUN mkdir -p /app/data

# Copy Go backend
COPY --from=go-build /bin/traverser-la-rue /app/traverser-la-rue

# Copy built React frontend
COPY --from=frontend-build /app/dist /app/web/dist

# Environment variables
ENV PORT=8080
ENV SQLITE_PATH=/app/data/personal.db
ENV SQL_DSN=""

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
	CMD wget --no-verbose --tries=1 --spider http://localhost:8080/api/health || exit 1

CMD ["/app/traverser-la-rue"]
