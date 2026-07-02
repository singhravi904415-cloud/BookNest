from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select, func
from ..deps import get_current_user
from ..db import get_session
from ..models import Book, StatusEnum
from ..schemas import BookCreate, BookUpdate, BookRead, BookListResponse, ProgressUpdate
from ..crud import book_to_read, create_activity, ActivityType
from ..sockets import manager

router = APIRouter(prefix='/books', tags=['books'])

@router.post('', response_model=BookRead)
def create_book(payload: BookCreate, current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    book = Book(owner_id=current_user.id, title=payload.title, author=payload.author, status=payload.status,
                total_pages=payload.total_pages, rating=payload.rating, notes=payload.notes, current_page=None)
    session.add(book)
    session.commit()
    session.refresh(book)
    create_activity(session, current_user.id, current_user.id, ActivityType.BOOK_ADDED, f'Added book {book.title}', {'book_id': book.id})
    return book_to_read(book)

@router.get('', response_model=BookListResponse)
def list_books(
    status: Optional[StatusEnum] = Query(None),
    search: Optional[str] = Query(None),
    sort: Optional[str] = Query('created_at'),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    current_user=Depends(get_current_user),
    session: Session = Depends(get_session),
):
    statement = select(Book).where(Book.owner_id == current_user.id)
    if status:
        statement = statement.where(Book.status == status)
    if search:
        statement = statement.where((Book.title.ilike(f'%{search}%')) | (Book.author.ilike(f'%{search}%')))
    if sort not in {'rating', 'title', 'created_at'}:
        sort = 'created_at'
    statement = statement.order_by(getattr(Book, sort))
    count_query = select(func.count()).select_from(Book).where(Book.owner_id == current_user.id)
    if status:
        count_query = count_query.where(Book.status == status)
    if search:
        count_query = count_query.where((Book.title.ilike(f'%{search}%')) | (Book.author.ilike(f'%{search}%')))
    total = session.exec(count_query).one()
    items = session.exec(statement.offset((page - 1) * page_size).limit(page_size)).all()
    return BookListResponse(items=[book_to_read(item) for item in items], total=total or 0, page=page, page_size=page_size)

@router.get('/{book_id}', response_model=BookRead)
def get_book(book_id: int, current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    book = session.get(Book, book_id)
    if not book or book.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Book not found')
    return book_to_read(book)

@router.patch('/{book_id}', response_model=BookRead)
def update_book(book_id: int, payload: BookUpdate, current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    book = session.get(Book, book_id)
    if not book or book.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Book not found')
    if payload.total_pages is not None and payload.current_page is not None and payload.current_page > payload.total_pages:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Current page cannot exceed total pages')
    if payload.current_page is not None and book.total_pages is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Cannot log progress without total pages set')
    if payload.current_page is not None and payload.current_page > (payload.total_pages or book.total_pages or 0):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Current page cannot exceed total pages')
    changes = []
    for field, value in payload.dict(exclude_unset=True).items():
        setattr(book, field, value)
        changes.append(field)
    if (payload.current_page is not None or payload.status == StatusEnum.FINISHED) and book.total_pages and book.current_page is not None:
        if book.current_page >= book.total_pages:
            book.status = StatusEnum.FINISHED
            book.finished_date = book.finished_date or datetime.utcnow()
            changes.append('finished')
    book.updated_at = datetime.utcnow()
    session.add(book)
    session.commit()
    session.refresh(book)
    if payload.current_page is not None:
        create_activity(session, current_user.id, current_user.id, ActivityType.STATUS_CHANGED, f'Updated progress for {book.title}', {'book_id': book.id, 'current_page': book.current_page})
    return book_to_read(book)

@router.delete('/{book_id}', status_code=status.HTTP_204_NO_CONTENT)
def delete_book(book_id: int, current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    book = session.get(Book, book_id)
    if not book or book.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Book not found')
    session.exec(delete(BookShelfLink).where(BookShelfLink.book_id == book_id))
    session.delete(book)
    session.commit()
    return None

@router.post('/{book_id}/progress', response_model=BookRead)
async def log_progress(book_id: int, payload: ProgressUpdate, current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    book = session.get(Book, book_id)
    if not book or book.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Book not found')
    if book.total_pages is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Cannot log progress without total pages set')
    if payload.current_page < 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Current page cannot be negative')
    if payload.current_page > book.total_pages:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Current page cannot exceed total pages')
    book.current_page = payload.current_page
    if payload.current_page >= book.total_pages:
        book.status = StatusEnum.FINISHED
        book.finished_date = book.finished_date or datetime.utcnow()
    else:
        book.status = StatusEnum.READING
    book.updated_at = datetime.utcnow()
    session.add(book)
    session.commit()
    session.refresh(book)
    create_activity(session, current_user.id, current_user.id, ActivityType.STATUS_CHANGED, f'Logged progress for {book.title}', {'book_id': book.id, 'current_page': book.current_page})
    await manager.send_user(current_user.id, {'type': 'activity', 'payload': {'message': f'Progress updated for {book.title}'}})
    return book_to_read(book)
