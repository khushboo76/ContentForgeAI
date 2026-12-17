"""
Cryptographic security module:
- Fernet AES-128-CBC + HMAC symmetric encryption for OAuth tokens at rest.
- Cryptographic state token generation & verification for OAuth CSRF protection.
"""
import base64
import hashlib
import hmac
import json
import os
import time
from cryptography.fernet import Fernet
from app.core import config

_fernet_instance: Fernet | None = None
PASSWORD_ITERATIONS = 310_000


def _get_fernet() -> Fernet:
    global _fernet_instance
    if _fernet_instance is None:
        raw_key = config.TOKEN_ENCRYPTION_KEY.strip()
        if not raw_key:
            # Derive a deterministic 32-byte urlsafe base64 key from SECRET_KEY
            derived = hashlib.sha256(config.SECRET_KEY.encode()).digest()
            raw_key = base64.urlsafe_b64encode(derived).decode()
        _fernet_instance = Fernet(raw_key.encode() if isinstance(raw_key, str) else raw_key)
    return _fernet_instance


def encrypt_token(raw_token: str) -> str:
    """Encrypts an OAuth access or refresh token before database storage."""
    if not raw_token:
        return ""
    f = _get_fernet()
    return f.encrypt(raw_token.encode("utf-8")).decode("utf-8")


def decrypt_token(encrypted_token: str) -> str:
    """Decrypts an OAuth token for in-memory API usage."""
    if not encrypted_token:
        return ""
    f = _get_fernet()
    return f.decrypt(encrypted_token.encode("utf-8")).decode("utf-8")


def create_oauth_state(user_id: str, platform: str) -> str:
    """
    Creates an encrypted, tamper-proof state token containing user context.
    Valid for 15 minutes.
    """
    payload = {
        "uid": user_id,
        "plt": platform,
        "ts": int(time.time()),
    }
    f = _get_fernet()
    raw_json = json.dumps(payload).encode("utf-8")
    return f.encrypt(raw_json).decode("utf-8")


def verify_oauth_state(state_token: str, max_age_seconds: int = 900) -> dict:
    """
    Decrypts and validates the state token.
    Raises ValueError if invalid, tampered with, or expired.
    """
    f = _get_fernet()
    try:
        decrypted_bytes = f.decrypt(state_token.encode("utf-8"), ttl=max_age_seconds)
        data = json.loads(decrypted_bytes.decode("utf-8"))
        return {
            "user_id": data["uid"],
            "platform": data["plt"],
            "created_at": data["ts"],
        }
    except Exception as exc:
        raise ValueError(f"Invalid or expired OAuth state parameter: {exc}") from exc


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, PASSWORD_ITERATIONS)
    return f"pbkdf2_sha256${PASSWORD_ITERATIONS}${base64.urlsafe_b64encode(salt).decode()}${base64.urlsafe_b64encode(digest).decode()}"


def verify_password(password: str, encoded: str) -> bool:
    try:
        algorithm, iterations, salt_b64, digest_b64 = encoded.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        salt = base64.urlsafe_b64decode(salt_b64.encode())
        expected = base64.urlsafe_b64decode(digest_b64.encode())
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, int(iterations))
        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        return False


def create_access_token(user_id: str, expires_in_seconds: int = 60 * 60 * 24 * 30) -> str:
    payload = {"sub": user_id, "exp": int(time.time()) + expires_in_seconds}
    encoded = base64.urlsafe_b64encode(json.dumps(payload, separators=(",", ":")).encode()).decode().rstrip("=")
    signature = hmac.new(config.SECRET_KEY.encode(), encoded.encode(), hashlib.sha256).digest()
    signed = base64.urlsafe_b64encode(signature).decode().rstrip("=")
    return f"{encoded}.{signed}"


def verify_access_token(token: str) -> str:
    try:
        encoded, signature = token.split(".", 1)
        expected = hmac.new(config.SECRET_KEY.encode(), encoded.encode(), hashlib.sha256).digest()
        actual = base64.urlsafe_b64decode(signature + "=" * (-len(signature) % 4))
        if not hmac.compare_digest(actual, expected):
            raise ValueError("Invalid token signature")
        payload = json.loads(base64.urlsafe_b64decode(encoded + "=" * (-len(encoded) % 4)).decode())
        if int(payload["exp"]) < int(time.time()):
            raise ValueError("Token expired")
        return str(payload["sub"])
    except (ValueError, KeyError, TypeError, json.JSONDecodeError) as exc:
        raise ValueError("Invalid or expired access token") from exc
