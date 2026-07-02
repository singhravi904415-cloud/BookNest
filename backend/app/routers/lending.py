from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from ..deps import get_current_user
from ..db import get_session
from ..models import Book, User, ActivityType
from ..schemas import LendingCreate, BookRead
from ..crud import book_to_read, create_activity
from ..sockets import manager

router = APIRouter(prefix='/lending', tags=['lending'])

@router.post('/{book_id}/lend', response_model=BookRead)
async def lend_book(book_id: int, payload: LendingCreate, current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    book = session.get(Book, book_id)
    if not book or book.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Book not found')
    if book.lent_to_id is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Book is already lent out')
    borrower = session.exec(select(User).where(User.email == payload.borrower_email)).first()
    if not borrower:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Borrower not found')
    if borrower.id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Cannot lend a book to yourself')
    book.lent_to_id = borrower.id
    book.lent_at = datetime.utcnow()
    session.add(book)
    session.commit()
    session.refresh(book)
    create_activity(session, borrower.id, current_user.id, ActivityType.BOOK_LENT, f'{current_user.name} lent you {book.title}', {'book_id': book.id})
    await manager.send_user(borrower.id, {'type': 'book_lent', 'payload': {'book_id': book.id, 'title': book.title}})
    return book_to_read(book)

@router.post('/{book_id}/return', response_model=BookRead)
async def return_book(book_id: int, current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    book = session.get(Book, book_id)
    if not book or book.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Book not found')
    if book.lent_to_id is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Book is not currently lent')
    borrower_id = book.lent_to_id
    book.lent_to_id = None
    book.lent_at = None
    session.add(book)
    session.commit()
    session.refresh(book)
    create_activity(session, borrower_id, current_user.id, ActivityType.BOOK_RETURNED, f'{current_user.name} returned {book.title}', {'book_id': book.id})
    await manager.send_user(borrower_id, {'type': 'book_returned', 'payload': {'book_id': book.id}})
    return book_to_read(book)

@router.get('/borrowed', response_model=List[BookRead])
def borrowed_books(current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    books = session.exec(select(Book).where(Book.lent_to_id == current_user.id)).all()
    return [book_to_read(book) for book in books]
