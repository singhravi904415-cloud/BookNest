from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from ..schemas import UserCreate, UserLogin, UserRead, Token, RefreshRequest
from ..models import User, RefreshToken
from ..auth import hash_password, verify_password, create_access_token, create_refresh_token, validate_refresh_token, revoke_refresh_token
from ..db import get_session
from ..core.config import REFRESH_TOKEN_EXPIRE_DAYS

router = APIRouter(prefix='/auth', tags=['auth'])

@router.post('/signup', response_model=UserRead)
def signup(payload: UserCreate, session: Session = Depends(get_session)):
    existing = session.exec(select(User).where(User.email == payload.email)).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Email already registered')
    user = User(name=payload.name, email=payload.email, password_hash=hash_password(payload.password))
    session.add(user)
    session.commit()
    session.refresh(user)
    return user

@router.post('/login', response_model=Token)
def login(payload: UserLogin, session: Session = Depends(get_session)):
    user = session.exec(select(User).where(User.email == payload.email)).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid credentials')
    access_token = create_access_token(user.id)
    refresh_token, jti = create_refresh_token(user.id)
    rt = RefreshToken(user_id=user.id, jti=jti, expires_at=datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS))
    session.add(rt)
    session.commit()
    return {'access_token': access_token, 'refresh_token': refresh_token}

@router.post('/refresh', response_model=Token)
def refresh(payload: RefreshRequest, session: Session = Depends(get_session)):
    try:
        refresh_token_obj = validate_refresh_token(payload.refresh_token, session)
    except Exception as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(exc)) from exc
    user = session.get(User, refresh_token_obj.user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='User not found')
    revoke_refresh_token(refresh_token_obj.jti, session)
    access_token = create_access_token(user.id)
    refresh_token, jti = create_refresh_token(user.id)
    new_rt = RefreshToken(user_id=user.id, jti=jti, expires_at=datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS))
    session.add(new_rt)
    session.commit()
    return {'access_token': access_token, 'refresh_token': refresh_token}
