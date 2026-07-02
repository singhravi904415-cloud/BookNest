from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select, delete
from ..deps import get_current_user
from ..db import get_session
from ..models import Shelf, ShelfShare, Book, BookShelfLink, User, ActivityType
from ..schemas import ShelfCreate, ShelfRead, ShelfShareCreate, ShelfShareRead, ShelfWithBooksRead, BookRead
from ..crud import create_activity, book_to_read, get_shelf_for_user, get_shared_shelves
from ..sockets import manager

router = APIRouter(prefix='/shelves', tags=['shelves'])

@router.post('', response_model=ShelfRead)
def create_shelf(payload: ShelfCreate, current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    shelf = Shelf(owner_id=current_user.id, name=payload.name, description=payload.description)
    session.add(shelf)
    session.commit()
    session.refresh(shelf)
    create_activity(session, current_user.id, current_user.id, ActivityType.SHELF_SHARED, f'Created shelf {shelf.name}', {'shelf_id': shelf.id})
    return shelf

@router.get('', response_model=List[ShelfRead])
def list_shelves(current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    shelves = session.exec(select(Shelf).where(Shelf.owner_id == current_user.id)).all()
    return shelves

@router.get('/shared', response_model=List[ShelfShareRead])
def shared_with_me(current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    shares = session.exec(select(ShelfShare).where(ShelfShare.user_id == current_user.id)).all()
    result = []
    for share in shares:
        shelf = session.get(Shelf, share.shelf_id)
        owner = session.get(User, shelf.owner_id) if shelf else None
        result.append(ShelfShareRead(
            id=share.id,
            shelf_id=share.shelf_id,
            user_id=share.user_id,
            role=share.role,
            shelf_name=shelf.name if shelf else '',
            owner_name=owner.name if owner else '',
            user_email=current_user.email,
            created_at=share.created_at,
        ))
    return result

@router.get('/{shelf_id}', response_model=ShelfWithBooksRead)
def get_shelf(shelf_id: int, current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    shelf = get_shelf_for_user(session, shelf_id, current_user.id)
    if not shelf:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Shelf not found')
    books = session.exec(select(Book).join(BookShelfLink, Book.id == BookShelfLink.book_id).where(BookShelfLink.shelf_id == shelf_id)).all()
    role = 'owner' if shelf.owner_id == current_user.id else session.exec(select(ShelfShare).where(ShelfShare.shelf_id == shelf_id, ShelfShare.user_id == current_user.id)).one().role
    return ShelfWithBooksRead(id=shelf.id, name=shelf.name, description=shelf.description, owner_id=shelf.owner_id, created_at=shelf.created_at, books=[book_to_read(book) for book in books], role=role)

@router.delete('/{shelf_id}', status_code=status.HTTP_204_NO_CONTENT)
def delete_shelf(shelf_id: int, current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    shelf = session.get(Shelf, shelf_id)
    if not shelf or shelf.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Shelf not found')
    session.exec(delete(BookShelfLink).where(BookShelfLink.shelf_id == shelf_id))
    session.exec(delete(ShelfShare).where(ShelfShare.shelf_id == shelf_id))
    session.delete(shelf)
    session.commit()
    return None

@router.post('/{shelf_id}/share', response_model=ShelfShareRead)
async def share_shelf(shelf_id: int, payload: ShelfShareCreate, current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    shelf = session.get(Shelf, shelf_id)
    if not shelf or shelf.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Shelf not found')
    user = session.exec(select(User).where(User.email == payload.email)).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='User not found')
    if user.id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Cannot share shelf with yourself')
    existing = session.exec(select(ShelfShare).where(ShelfShare.shelf_id == shelf_id, ShelfShare.user_id == user.id)).first()
    if existing:
        existing.role = payload.role
        share = existing
    else:
        share = ShelfShare(shelf_id=shelf_id, user_id=user.id, role=payload.role)
        session.add(share)
    session.commit()
    session.refresh(share)
    create_activity(session, user.id, current_user.id, ActivityType.SHELF_SHARED, f'{current_user.name} shared shelf {shelf.name} with you as {payload.role}', {'shelf_id': shelf_id, 'role': payload.role})
    await manager.send_user(user.id, {'type': 'shelf_shared', 'payload': {'shelf_id': shelf_id, 'role': payload.role}})
    return ShelfShareRead(
        id=share.id,
        shelf_id=shelf_id,
        user_id=user.id,
        role=share.role,
        shelf_name=shelf.name,
        owner_name=current_user.name,
        user_email=user.email,
        created_at=share.created_at,
    )

@router.delete('/{shelf_id}/share/{share_id}', status_code=status.HTTP_204_NO_CONTENT)
async def remove_share(shelf_id: int, share_id: int, current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    shelf = session.get(Shelf, shelf_id)
    if not shelf or shelf.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Shelf not found')
    share = session.get(ShelfShare, share_id)
    if not share or share.shelf_id != shelf_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Share not found')
    session.delete(share)
    session.commit()
    create_activity(session, share.user_id, current_user.id, ActivityType.COLLABORATOR_REMOVED, f'Removed you from shelf {shelf.name}', {'shelf_id': shelf_id})
    await manager.send_user(share.user_id, {'type': 'shelf_share_removed', 'payload': {'shelf_id': shelf_id}})
    return None

@router.post('/{shelf_id}/books/{book_id}', response_model=ShelfWithBooksRead)
async def add_book_to_shelf(shelf_id: int, book_id: int, current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    shelf = session.get(Shelf, shelf_id)
    if not shelf:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Shelf not found')
    if shelf.owner_id != current_user.id:
        share = session.exec(select(ShelfShare).where(ShelfShare.shelf_id == shelf_id, ShelfShare.user_id == current_user.id)).first()
        if not share or share.role != 'editor':
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Only editors can add books to this shelf')
    book = session.get(Book, book_id)
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Book not found')
    existing_link = session.exec(select(BookShelfLink).where(BookShelfLink.book_id == book_id, BookShelfLink.shelf_id == shelf_id)).first()
    if not existing_link:
        session.add(BookShelfLink(book_id=book_id, shelf_id=shelf_id))
    session.commit()
    role = 'owner' if shelf.owner_id == current_user.id else share.role
    shares = session.exec(select(ShelfShare).where(ShelfShare.shelf_id == shelf_id)).all()
    create_activity(session, shelf.owner_id, current_user.id, ActivityType.BOOK_ADDED_TO_SHELF, f'Added book {book.title} to shelf {shelf.name}', {'shelf_id': shelf_id, 'book_id': book_id})
    books = session.exec(select(Book).join(BookShelfLink, Book.id == BookShelfLink.book_id).where(BookShelfLink.shelf_id == shelf_id)).all()
    await manager.send_users([shelf.owner_id] + [share.user_id for share in shares], {'type': 'shelf_update', 'payload': {'shelf_id': shelf_id, 'action': 'book_added', 'book_id': book_id}})
    return ShelfWithBooksRead(id=shelf.id, name=shelf.name, description=shelf.description, owner_id=shelf.owner_id, created_at=shelf.created_at, books=[book_to_read(b) for b in books], role=role)

@router.delete('/{shelf_id}/books/{book_id}', response_model=ShelfWithBooksRead)
async def remove_book_from_shelf(shelf_id: int, book_id: int, current_user=Depends(get_current_user), session: Session = Depends(get_session)):
    shelf = session.get(Shelf, shelf_id)
    if not shelf:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Shelf not found')
    if shelf.owner_id != current_user.id:
        share = session.exec(select(ShelfShare).where(ShelfShare.shelf_id == shelf_id, ShelfShare.user_id == current_user.id)).first()
        if not share or share.role != 'editor':
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Only editors can remove books from this shelf')
    book = session.get(Book, book_id)
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail='Book not found')
    link = session.exec(select(BookShelfLink).where(BookShelfLink.book_id == book_id, BookShelfLink.shelf_id == shelf_id)).first()
    if link:
        session.delete(link)
    session.commit()
    role = 'owner' if shelf.owner_id == current_user.id else share.role
    shares = session.exec(select(ShelfShare).where(ShelfShare.shelf_id == shelf_id)).all()
    create_activity(session, shelf.owner_id, current_user.id, ActivityType.BOOK_REMOVED_FROM_SHELF, f'Removed book {book.title} from shelf {shelf.name}', {'shelf_id': shelf_id, 'book_id': book_id})
    books = session.exec(select(Book).join(BookShelfLink, Book.id == BookShelfLink.book_id).where(BookShelfLink.shelf_id == shelf_id)).all()
    await manager.send_users([shelf.owner_id] + [share.user_id for share in shares], {'type': 'shelf_update', 'payload': {'shelf_id': shelf_id, 'action': 'book_removed', 'book_id': book_id}})
    return ShelfWithBooksRead(id=shelf.id, name=shelf.name, description=shelf.description, owner_id=shelf.owner_id, created_at=shelf.created_at, books=[book_to_read(b) for b in books], role=role)
