from typing import Generator, Optional
from fastapi import Depends, HTTPException, status, WebSocket, Header
from jose import JWTError
from sqlmodel import Session, select
from .auth import decode_token, AuthError
from .db import get_session
from .models import User


from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlmodel import Session

from .auth import decode_token, AuthError
from .db import get_session
from .models import User

security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    session: Session = Depends(get_session),
):
    token = credentials.credentials

    print("=" * 50)
    print("Authorization Token:", token)
    print("=" * 50)

    try:
        payload = decode_token(token)
    except AuthError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
        ) from exc

    if payload.get("type") != "access":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is not an access token",
        )

    user_id = int(payload["sub"])
    user = session.get(User, user_id)

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )

    return user


def get_current_user_ws(websocket: WebSocket):
    token = websocket.query_params.get('token')
    if not token:
        raise RuntimeError('Missing token')
    try:
        payload = decode_token(token)
    except AuthError as exc:
        raise RuntimeError('Invalid token') from exc
    if payload.get('type') != 'access':
        raise RuntimeError('Token is not an access token')
    return int(payload['sub'])
