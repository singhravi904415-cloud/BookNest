from datetime import datetime, timedelta
from typing import Optional
from jose import jwt, JWTError
from passlib.context import CryptContext
from sqlmodel import select
from .core.config import SECRET_KEY, ALGORITHM, ACCESS_TOKEN_EXPIRE_MINUTES, REFRESH_TOKEN_EXPIRE_DAYS
from .models import User, RefreshToken
from sqlalchemy.orm import Session
import uuid

pwd_context = CryptContext(schemes=['pbkdf2_sha256'], deprecated='auto')

class AuthError(Exception):
    pass


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return pwd_context.verify(password, password_hash)


def create_access_token(subject: int) -> str:
    expires = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {'sub': str(subject), 'exp': expires, 'type': 'access'}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def create_refresh_token(subject: int) -> tuple[str, str]:
    expires = datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    jti = str(uuid.uuid4())
    payload = {'sub': str(subject), 'exp': expires, 'type': 'refresh', 'jti': jti}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM), jti


def decode_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError as exc:
        raise AuthError('Invalid or expired token') from exc


def validate_refresh_token(token: str, session: Session) -> RefreshToken:
    payload = decode_token(token)
    if payload.get('type') != 'refresh':
        raise AuthError('Invalid refresh token')
    jti = payload.get('jti')
    if not jti:
        raise AuthError('Refresh token missing identifier')
    user_id = int(payload['sub'])
    statement = select(RefreshToken).where(RefreshToken.jti == jti, RefreshToken.revoked == False)
    result = session.exec(statement).first()
    if not result or result.user_id != user_id:
        raise AuthError('Refresh token is revoked or not found')
    return result


def revoke_refresh_token(jti: str, session: Session) -> None:
    statement = select(RefreshToken).where(RefreshToken.jti == jti)
    token = session.exec(statement).first()
    if token:
        token.revoked = True
        session.add(token)
        session.commit()
