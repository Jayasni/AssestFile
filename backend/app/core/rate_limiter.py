import threading
import time
from collections import defaultdict
from uuid import uuid4

import redis

from app.config import settings


class LoginRateLimiter:
    def __init__(self) -> None:
        self.max_attempts = 5
        self.window_seconds = 60
        self._redis_retry_interval = 5.0
        self._last_redis_attempt = 0.0
        self.redis: redis.Redis | None = None
        self._memory: dict[str, list[float]] = defaultdict(list)
        self._lock = threading.Lock()
        self._connect_redis(force=True)

    def _connect_redis(self, *, force: bool = False) -> redis.Redis | None:
        if not settings.redis_url:
            self.redis = None
            return None
        if self.redis is not None:
            return self.redis

        now = time.monotonic()
        if not force and (now - self._last_redis_attempt) < self._redis_retry_interval:
            return None

        self._last_redis_attempt = now
        try:
            candidate = redis.from_url(
                settings.redis_url,
                socket_connect_timeout=1.0,
                socket_timeout=1.0,
            )
            candidate.ping()
            self.redis = candidate
        except redis.RedisError:
            self.redis = None
        return self.redis

    def _drop_redis(self) -> None:
        self.redis = None
        self._last_redis_attempt = time.monotonic()

    def _key(self, client_ip: str, email: str) -> str:
        return f"assistflow:login:failed:{client_ip}:{email.strip().lower()}"

    def is_limited(self, client_ip: str, email: str) -> tuple[bool, int]:
        key = self._key(client_ip, email)
        client = self._connect_redis()
        if client is not None:
            now = time.time()
            lua = """
            redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', ARGV[1])
            local count = redis.call('ZCARD', KEYS[1])
            if count >= tonumber(ARGV[2]) then
                local oldest = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
                local retry = math.max(1, math.ceil(tonumber(oldest[2]) + tonumber(ARGV[3]) - tonumber(ARGV[4])))
                return {1, retry}
            end
            return {0, 0}
            """
            try:
                result = client.eval(
                    lua,
                    1,
                    key,
                    now - self.window_seconds,
                    self.max_attempts,
                    self.window_seconds,
                    now,
                )
                return bool(result[0]), int(result[1])
            except redis.RedisError:
                self._drop_redis()

        cutoff = time.time() - self.window_seconds
        with self._lock:
            attempts = [timestamp for timestamp in self._memory[key] if timestamp > cutoff]
            self._memory[key] = attempts
            if len(attempts) >= self.max_attempts:
                retry = max(1, int(attempts[0] + self.window_seconds - time.time() + 0.999))
                return True, retry
        return False, 0

    def record_failure(self, client_ip: str, email: str) -> None:
        key = self._key(client_ip, email)
        client = self._connect_redis()
        if client is not None:
            now = time.time()
            member = f"{now}:{uuid4().hex}"
            try:
                pipe = client.pipeline(transaction=True)
                pipe.zremrangebyscore(key, "-inf", now - self.window_seconds)
                pipe.zadd(key, {member: now})
                pipe.expire(key, self.window_seconds)
                pipe.execute()
                return
            except redis.RedisError:
                self._drop_redis()

        with self._lock:
            cutoff = time.time() - self.window_seconds
            attempts = [timestamp for timestamp in self._memory[key] if timestamp > cutoff]
            attempts.append(time.time())
            self._memory[key] = attempts

    def clear_failures(self, client_ip: str, email: str) -> None:
        key = self._key(client_ip, email)
        client = self._connect_redis()
        if client is not None:
            try:
                client.delete(key)
                return
            except redis.RedisError:
                self._drop_redis()
        with self._lock:
            self._memory.pop(key, None)


login_rate_limiter = LoginRateLimiter()
