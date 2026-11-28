# Atlas project configuration - https://atlasgo.io/
# Database: PostgreSQL. Schema history: migrations/ (commit atlas.sum).
# Credentials come from the environment - see .env.postgres.example; never commit them.

env "dev" {
  url      = env("POSTGRES_DATABASE_URL")
  dev_url  = "docker://postgres:16"
  migration {
    dir = "file://migrations"
  }
}

env "staging" {
  url      = env("POSTGRES_STAGING_DATABASE_URL")
  dev_url  = "docker://postgres:16"
  migration {
    dir = "file://migrations"
  }
}

lint {
  latest  = 1
  dev_url = "docker://postgres:16"
}
