"""Rate limiting helpers using Redis."""

from __future__ import annotations

import logging

import redis
from fastapi import HTTPException, status

from app.config import settings
from app.services.cache_service import get_redis

logger = logging.getLogger(__name__)


def check_rate_limit(key: str, limit: int, window_seconds: int = 3600) -> None:
    """Increment counter; raise 429 if over limit within window."""
    try:
        r = get_redis()
        count = r.incr(key)
        if count == 1:
            r.expire(key, window_seconds)
        if count > limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Đã vượt giới hạn {limit} lần/giờ. Vui lòng thử lại sau.",
            )
    except redis.RedisError as exc:
        logger.warning("Rate limit check skipped (Redis unavailable): %s", exc)


def ai_rate_limit_key(user_id: int, action: str) -> str:
    return f"ai:rate:{action}:{user_id}"
