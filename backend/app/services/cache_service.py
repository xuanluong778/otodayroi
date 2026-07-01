import json
import logging
from typing import Any

import redis

from app.config import settings

logger = logging.getLogger(__name__)

_redis_client: redis.Redis | None = None

CACHE_TTL_LISTINGS = 300
CACHE_TTL_FILTERS = 600


def get_redis() -> redis.Redis:
    global _redis_client
    if _redis_client is None:
        _redis_client = redis.from_url(settings.redis_url, decode_responses=True)
    return _redis_client


class CacheService:
    def __init__(self) -> None:
        self.redis = get_redis()

    def get(self, key: str) -> Any | None:
        try:
            data = self.redis.get(key)
            return json.loads(data) if data else None
        except (redis.RedisError, json.JSONDecodeError) as e:
            logger.warning("Cache get failed: %s", e)
            return None

    def set(self, key: str, value: Any, ttl: int = CACHE_TTL_LISTINGS) -> None:
        try:
            self.redis.setex(key, ttl, json.dumps(value, default=str))
        except (redis.RedisError, TypeError) as e:
            logger.warning("Cache set failed: %s", e)

    def delete(self, key: str) -> None:
        try:
            self.redis.delete(key)
        except redis.RedisError as e:
            logger.warning("Cache delete failed: %s", e)

    def delete_pattern(self, pattern: str) -> None:
        try:
            keys = self.redis.keys(pattern)
            if keys:
                self.redis.delete(*keys)
        except redis.RedisError as e:
            logger.warning("Cache delete pattern failed: %s", e)

    def enqueue(self, queue: str, payload: dict) -> None:
        try:
            self.redis.rpush(queue, json.dumps(payload))
        except redis.RedisError as e:
            logger.warning("Queue enqueue failed: %s", e)


cache_service = CacheService()
