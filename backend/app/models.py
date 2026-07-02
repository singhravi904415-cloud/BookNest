from __future__ import annotations
from datetime import datetime
from enum import Enum
from typing import Optional
from sqlmodel import SQLModel, Field, Relationship, Column, JSON, ForeignKey
from sqlalchemy.orm import Mapped
from typing import List, Optional

class StatusEnum(str, Enum):
    WANT_TO_READ = 'Want to Read'
    READING = 'Reading'
    FINISHED = 'Finished'

class ShelfRole(str, Enum):
    EDITOR = 'editor'
    VIEWER = 'viewer'

class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    email: str = Field(index=True, unique=True)
    password_hash: str
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationship fields removed temporarily to avoid SQLAlchemy generic-type mapping issues.

class BookShelfLink(SQLModel, table=True):
    book_id: Optional[int] = Field(default=None, sa_column=Column(ForeignKey('book.id', ondelete='CASCADE'), primary_key=True))
    shelf_id: Optional[int] = Field(default=None, sa_column=Column(ForeignKey('shelf.id', ondelete='CASCADE'), primary_key=True))
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Book(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    owner_id: int = Field(foreign_key='user.id')
    title: str
    author: str
    status: StatusEnum = Field(default=StatusEnum.WANT_TO_READ)
    total_pages: Optional[int] = None
    current_page: Optional[int] = None
    rating: Optional[int] = None
    notes: Optional[str] = None
    finished_date: Optional[datetime] = None
    lent_to_id: Optional[int] = Field(default=None, foreign_key='user.id')
    lent_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationship fields removed temporarily to avoid SQLAlchemy generic-type mapping issues.

class Shelf(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    owner_id: int = Field(foreign_key='user.id')
    name: str
    description: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationship fields removed temporarily to avoid SQLAlchemy generic-type mapping issues.

class ShelfShare(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    shelf_id: int = Field(sa_column=Column(ForeignKey('shelf.id', ondelete='CASCADE')))
    user_id: int = Field(sa_column=Column(ForeignKey('user.id', ondelete='CASCADE')))
    role: ShelfRole
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationship fields removed temporarily to avoid SQLAlchemy generic-type mapping issues.

class ActivityType(str, Enum):
    BOOK_ADDED = 'book_added'
    STATUS_CHANGED = 'status_changed'
    BOOK_LENT = 'book_lent'
    BOOK_RETURNED = 'book_returned'
    SHELF_SHARED = 'shelf_shared'
    ROLE_CHANGED = 'role_changed'
    COLLABORATOR_REMOVED = 'collaborator_removed'
    BOOK_ADDED_TO_SHELF = 'book_added_to_shelf'
    BOOK_REMOVED_FROM_SHELF = 'book_removed_from_shelf'

class Activity(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    recipient_id: int = Field(foreign_key='user.id')
    actor_id: Optional[int] = Field(default=None, foreign_key='user.id')
    type: ActivityType
    message: str
    extra: Optional[dict] = Field(default=None, sa_column=Column(JSON))
    created_at: datetime = Field(default_factory=datetime.utcnow)

    # Relationship fields removed temporarily to avoid SQLAlchemy generic-type mapping issues.

class RefreshToken(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key='user.id')
    jti: str = Field(index=True, unique=True)
    expires_at: datetime
    revoked: bool = Field(default=False)

    # Relationship fields removed temporarily to avoid SQLAlchemy generic-type mapping issues.
