# syntax=docker/dockerfile:1
FROM node:22-alpine AS webbuild
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM golang:1.26-alpine AS build

# gcc/musl-dev are required for CGO (mattn/go-sqlite3)
RUN apk add --no-cache gcc musl-dev

WORKDIR /src
COPY go.mod go.sum* ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=1 GOOS=linux go build -o /bin/traverser-la-rue ./cmd/traverser-la-rue

FROM alpine:3.20
RUN apk --no-cache add ca-certificates tzdata wget
WORKDIR /app
RUN mkdir -p /app/data
COPY --from=build /bin/traverser-la-rue /app/traverser-la-rue
COPY --from=webbuild /web/static /app/web/static

ENV PORT=8080
ENV SQLITE_PATH=/app/data/personal.db
ENV SQL_DSN=""

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
	CMD wget --no-verbose --tries=1 --spider http://localhost:8080/api/health || exit 1

CMD ["/app/traverser-la-rue"]
