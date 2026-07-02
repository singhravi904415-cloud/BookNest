from __future__ import annotations
from datetime import datetime
from enum import Enum
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, EmailStr, conint, validator
from .models import StatusEnum, ShelfRole

class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = 'bearer'

class TokenPayload(BaseModel):
    sub: int
    exp: int
    type: str
    jti: Optional[str] = None

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str

    @validator('password')
    def password_strength(cls, value: str) -> str:
        if len(value) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if value.islower() or value.isupper():
            raise ValueError('Password must include both upper and lower case letters')
        if not any(c.isdigit() for c in value):
            raise ValueError('Password must include at least one number')
        return value

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserRead(BaseModel):
    id: int
    name: str
    email: EmailStr
    created_at: datetime

    class Config:
        orm_mode = True

class RefreshRequest(BaseModel):
    refresh_token: str

class BookBase(BaseModel):
    title: str
    author: str
    status: StatusEnum = StatusEnum.WANT_TO_READ
    total_pages: Optional[int] = None
    rating: Optional[conint(ge=1, le=5)] = None
    notes: Optional[str] = None

    @validator('total_pages')
    def total_pages_positive(cls, value: Optional[int]) -> Optional[int]:
        if value is not None and value <= 0:
            raise ValueError('Total pages must be positive')
        return value

class BookCreate(BookBase):
    pass

class BookUpdate(BaseModel):
    title: Optional[str] = None
    author: Optional[str] = None
    status: Optional[StatusEnum] = None
    total_pages: Optional[int] = None
    rating: Optional[conint(ge=1, le=5)] = None
    notes: Optional[str] = None
    current_page: Optional[int] = None

    @validator('total_pages')
    def total_pages_positive(cls, value: Optional[int]) -> Optional[int]:
        if value is not None and value <= 0:
            raise ValueError('Total pages must be positive')
        return value

    @validator('current_page')
    def current_page_non_negative(cls, value: Optional[int]) -> Optional[int]:
        if value is not None and value < 0:
            raise ValueError('Current page cannot be negative')
        return value

class BookRead(BaseModel):
    id: int
    title: str
    author: str
    status: StatusEnum
    total_pages: Optional[int]
    current_page: Optional[int]
    progress: Optional[float]
    rating: Optional[int]
    notes: Optional[str]
    finished_date: Optional[datetime]
    lent_to_id: Optional[int]
    lent_to_name: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        orm_mode = True

class BookListResponse(BaseModel):
    items: List[BookRead]
    total: int
    page: int
    page_size: int

class ShelfCreate(BaseModel):
    name: str
    description: Optional[str] = None

class ShelfRead(BaseModel):
    id: int
    name: str
    description: Optional[str]
    owner_id: int
    created_at: datetime

    class Config:
        orm_mode = True

class ShelfWithBooksRead(ShelfRead):
    books: List[BookRead]
    role: Optional[str]

class ShelfShareCreate(BaseModel):
    email: EmailStr
    role: ShelfRole

class ShelfShareRead(BaseModel):
    id: int
    shelf_id: int
    user_id: int
    role: ShelfRole
    shelf_name: str
    owner_name: str
    user_email: EmailStr
    created_at: datetime

    class Config:
        orm_mode = True

class ActivityRead(BaseModel):
    id: int
    actor_id: Optional[int]
    type: str
    message: str
    extra: Optional[Any]
    created_at: datetime

    class Config:
        orm_mode = True

class LendingCreate(BaseModel):
    borrower_email: EmailStr

class ProgressUpdate(BaseModel):
    current_page: int

class DashboardStats(BaseModel):
    want_to_read: int
    reading: int
    finished: int
    finished_this_year: int
    average_rating: Optional[float]
    shelf_with_most_books: Optional[str]
    lent_out_count: int
    shared_with_me_count: int
    recent_activity: List[ActivityRead]
