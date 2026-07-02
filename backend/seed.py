from datetime import datetime
from sqlmodel import Session, select, delete
from app.db import engine
from app.models import User, Book, Shelf, ShelfShare, Activity, ActivityType, BookShelfLink
from app.auth import hash_password

with Session(engine) as session:
    # Clear tables using delete()
    session.exec(delete(Activity))
    session.exec(delete(ShelfShare))
    session.exec(delete(BookShelfLink))
    session.exec(delete(Book))
    session.exec(delete(Shelf))
    session.exec(delete(User))
    session.commit()

    alice = User(name='Alice', email='alice@example.com', password_hash=hash_password('Password1'))
    bob = User(name='Bob', email='bob@example.com', password_hash=hash_password('Password1'))
    session.add(alice)
    session.add(bob)
    session.commit()
    session.refresh(alice)
    session.refresh(bob)

    book1 = Book(owner_id=alice.id, title='Clean Architecture', author='Robert C. Martin', status='Reading', total_pages=432, current_page=120, rating=5, notes='Important architecture book')
    book2 = Book(owner_id=alice.id, title='The Pragmatic Programmer', author='Andrew Hunt', status='Finished', total_pages=352, current_page=352, rating=5, finished_date=datetime.utcnow())
    book3 = Book(owner_id=bob.id, title='Deep Work', author='Cal Newport', status='Want to Read', total_pages=296)
    session.add_all([book1, book2, book3])
    session.commit()

    shelf1 = Shelf(owner_id=alice.id, name='Favorites', description='Alice favorite reads')
    shelf2 = Shelf(owner_id=alice.id, name='Shared Shelf', description='Shelf shared with Bob')
    session.add_all([shelf1, shelf2])
    session.commit()
    session.refresh(shelf1)
    session.refresh(shelf2)

    # Create explicit BookShelfLink entries since relationship attributes were removed temporarily
    link1 = BookShelfLink(book_id=book1.id, shelf_id=shelf2.id, created_at=datetime.utcnow())
    link2 = BookShelfLink(book_id=book2.id, shelf_id=shelf2.id, created_at=datetime.utcnow())
    session.add_all([link1, link2])
    session.commit()

    share_editor = ShelfShare(shelf_id=shelf2.id, user_id=bob.id, role='editor')
    session.add(share_editor)
    session.commit()

    lent_book = Book(owner_id=alice.id, title='Design Patterns', author='Erich Gamma', status='Finished', total_pages=395, current_page=395, rating=4, lent_to_id=bob.id, lent_at=datetime.utcnow(), finished_date=datetime.utcnow())
    session.add(lent_book)
    session.commit()

    for msg, type_, recipient_id in [
        ('Added book Clean Architecture', ActivityType.BOOK_ADDED, alice.id),
        ('Added book The Pragmatic Programmer', ActivityType.BOOK_ADDED, alice.id),
        ('Shared shelf Shared Shelf with Bob as editor', ActivityType.SHELF_SHARED, bob.id),
        ('Lent Design Patterns to Bob', ActivityType.BOOK_LENT, bob.id),
    ]:
        activity = Activity(recipient_id=recipient_id, actor_id=alice.id, type=type_, message=msg)
        session.add(activity)
    session.commit()

    print('Seed completed')
