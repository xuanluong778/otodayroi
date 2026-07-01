from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "postgresql://otodayroi:otodayroi@localhost:5432/otodayroi"
    redis_url: str = "redis://localhost:6380/0"

    secret_key: str = "change-me"
    access_token_expire_minutes: int = 60 * 24 * 7
    algorithm: str = "HS256"

    meilisearch_url: str = "http://localhost:7700"
    meilisearch_api_key: str = "masterKey"
    meilisearch_index: str = "cars"

    s3_endpoint_url: str = ""
    s3_access_key_id: str = ""
    s3_secret_access_key: str = ""
    s3_bucket_name: str = "otodayroi-cars"
    s3_public_url: str = ""

    sepay_webhook_secret: str = ""
    sepay_api_key: str = ""
    payment_required: bool = False

    cors_origins: str = "http://localhost:3000"

    site_base_url: str = "http://localhost:3050"

    # AI listing assistant (OpenAI-compatible API)
    ai_api_key: str = ""
    ai_base_url: str = "https://api.openai.com/v1"
    ai_model: str = "gpt-4o-mini"
    ai_rate_limit_per_hour: int = 30

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
