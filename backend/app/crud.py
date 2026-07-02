from datetime import datetime
from typing import List, Optional, Sequence
from sqlmodel import select, Session, func, extract
from .models import Book, Shelf, ShelfShare, Activity, ActivityType, User, BookShelfLink, StatusEnum, RefreshToken
from .schemas import BookRead, ShelfRead, ShelfShareRead, ActivityRead


def compute_book_progress(book: Book) -> Optional[float]:
    if book.total_pages is None or book.current_page is None:
        return None
    if book.total_pages <= 0:
        return None
    return min(100.0, max(0.0, (book.current_page / book.total_pages) * 100.0))


def book_to_read(book: Book) -> BookRead:
    lent_to_name = None
    if book.lent_to_id is not None:
        lent_to_name = None
    return BookRead(
        id=book.id,
        title=book.title,
        author=book.author,
        status=book.status,
        total_pages=book.total_pages,
        current_page=book.current_page,
        progress=compute_book_progress(book),
        rating=book.rating,
        notes=book.notes,
        finished_date=book.finished_date,
        lent_to_id=book.lent_to_id,
        lent_to_name=lent_to_name,
        created_at=book.created_at,
        updated_at=book.updated_at,
    )


def get_shelf_for_user(session: Session, shelf_id: int, user_id: int) -> Optional[Shelf]:
    statement = select(Shelf).where(Shelf.id == shelf_id)
    shelf = session.exec(statement).one_or_none()
    if not shelf:
        return None
    if shelf.owner_id == user_id:
        return shelf
    share = session.exec(select(ShelfShare).where(ShelfShare.shelf_id == shelf_id, ShelfShare.user_id == user_id)).one_or_none()
    if share:
        return shelf
    return None


def get_shelf_role(session: Session, shelf_id: int, user_id: int) -> Optional[str]:
    if session.get(Shelf, shelf_id) and session.get(Shelf, shelf_id).owner_id == user_id:
        return 'owner'
    share = session.exec(select(ShelfShare).where(ShelfShare.shelf_id == shelf_id, ShelfShare.user_id == user_id)).one_or_none()
    if not share:
        return None
    return share.role


def get_shared_shelves(session: Session, user_id: int) -> List[ShelfShareRead]:
    statement = select(ShelfShare).where(ShelfShare.user_id == user_id)
    shares = session.exec(statement).all()
    result: List[ShelfShareRead] = []
    for share in shares:
        user = session.get(User, share.user_id)
        shelf = session.get(Shelf, share.shelf_id)
        result.append(ShelfShareRead(
            id=share.id,
            shelf_id=share.shelf_id,
            user_id=share.user_id,
            role=share.role,
            user_email=user.email if user else '',
            created_at=share.created_at,
        ))
    return result


def create_activity(session: Session, recipient_id: int, actor_id: Optional[int], type: ActivityType, message: str, metadata: Optional[dict] = None) -> Activity:
    activity = Activity(
        recipient_id=recipient_id,
        actor_id=actor_id,
        type=type,
        message=message,
        extra=metadata,
    )
    session.add(activity)
    session.commit()
    session.refresh(activity)
    return activity


def build_activity_read(activity: Activity) -> ActivityRead:
    return ActivityRead(
        id=activity.id,
        actor_id=activity.actor_id,
        type=activity.type,
        message=activity.message,
        extra=activity.extra,
        created_at=activity.created_at,
    )


def get_activity_feed(session: Session, user_id: int, limit: int = 20) -> List[ActivityRead]:
    statement = select(Activity).where(Activity.recipient_id == user_id).order_by(Activity.created_at.desc()).limit(limit)
    activities = session.exec(statement).all()
    return [build_activity_read(activity) for activity in activities]


def dashboard_stats(session: Session, user_id: int) -> dict:
    counts = {status.value: 0 for status in StatusEnum}
    statement = select(Book.status, func.count()).where(Book.owner_id == user_id).group_by(Book.status)
    for status_value, count in session.exec(statement).all():
        counts[status_value] = count
    current_year = datetime.utcnow().year
    finished_this_year = session.exec(
        select(func.count()).where(Book.owner_id == user_id, Book.status == StatusEnum.FINISHED, Book.finished_date != None, extract('year', Book.finished_date) == current_year)
    ).one()
    avg_rating = session.exec(
        select(func.avg(Book.rating)).where(Book.owner_id == user_id, Book.rating != None)
    ).one()
    shelf_statement = (
    select(Shelf.name, func.count(BookShelfLink.book_id))
    .select_from(Shelf)
    .join(BookShelfLink, Shelf.id == BookShelfLink.shelf_id, isouter=True)
    .where(Shelf.owner_id == user_id)
    .group_by(Shelf.id)
    .order_by(func.count(BookShelfLink.book_id).desc())
    .limit(1)
)
    shelf_most = session.exec(shelf_statement).first()
    lent_out = session.exec(select(func.count()).where(Book.owner_id == user_id, Book.lent_to_id != None)).one()
    shared_with_me = session.exec(select(func.count()).where(ShelfShare.user_id == user_id)).one()
    return {
        'want_to_read': counts[StatusEnum.WANT_TO_READ.value],
        'reading': counts[StatusEnum.READING.value],
        'finished': counts[StatusEnum.FINISHED.value],
        'finished_this_year': finished_this_year or 0,
        'average_rating': float(avg_rating) if avg_rating is not None else None,
        'shelf_with_most_books': shelf_most[0] if shelf_most else None,
        'lent_out_count': lent_out or 0,
        'shared_with_me_count': shared_with_me or 0,
    }
