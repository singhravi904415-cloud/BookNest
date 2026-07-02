import sqlite3
from datetime import datetime
import os

DB_PATH = os.path.join(os.path.dirname(__file__), 'booknest.db')
conn = sqlite3.connect(DB_PATH)
cur = conn.cursor()

# Helper to ensure tables exist
# We assume app.main has already created tables via SQLModel; if not, this will fail.

now = datetime.utcnow().isoformat()

# Clear tables if they exist
for tbl in ['activity', 'shelf_share', 'book_shelf_link', 'book', 'shelf', 'refreshtoken', 'refresh_token', 'user']:
    try:
        cur.execute(f'DELETE FROM {tbl}')
    except Exception:
        pass

# Insert users
cur.execute('INSERT INTO user (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)', ('Alice', 'alice@example.com', 'bcrypt$2b$12$seedhash', now))
cur.execute('INSERT INTO user (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)', ('Bob', 'bob@example.com', 'bcrypt$2b$12$seedhash', now))
conn.commit()

# Fetch user ids
cur.execute("SELECT id FROM user WHERE email='alice@example.com'")
alice_id = cur.fetchone()[0]
cur.execute("SELECT id FROM user WHERE email='bob@example.com'")
bob_id = cur.fetchone()[0]

# Insert books
cur.execute('INSERT INTO book (owner_id, title, author, status, total_pages, current_page, rating, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', (alice_id, 'Clean Architecture', 'Robert C. Martin', 'Reading', 432, 120, 5, 'Important architecture book', now, now))
cur.execute('INSERT INTO book (owner_id, title, author, status, total_pages, current_page, rating, finished_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', (alice_id, 'The Pragmatic Programmer', 'Andrew Hunt', 'Finished', 352, 352, 5, now, now, now))
cur.execute('INSERT INTO book (owner_id, title, author, status, total_pages, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)', (bob_id, 'Deep Work', 'Cal Newport', 'Want to Read', 296, now, now))
conn.commit()

# Insert shelves
cur.execute('INSERT INTO shelf (owner_id, name, description, created_at) VALUES (?, ?, ?, ?)', (alice_id, 'Favorites', 'Alice favorite reads', now))
cur.execute('INSERT INTO shelf (owner_id, name, description, created_at) VALUES (?, ?, ?, ?)', (alice_id, 'Shared Shelf', 'Shelf shared with Bob', now))
conn.commit()

# Link books to shared shelf
cur.execute("SELECT id FROM shelf WHERE name='Shared Shelf' AND owner_id=?", (alice_id,))
shelf2_id = cur.fetchone()[0]
cur.execute("SELECT id FROM book WHERE title='Clean Architecture' AND owner_id=?", (alice_id,))
book1_id = cur.fetchone()[0]
cur.execute("SELECT id FROM book WHERE title='The Pragmatic Programmer' AND owner_id=?", (alice_id,))
book2_id = cur.fetchone()[0]
try:
    cur.execute('INSERT INTO book_shelf_link (book_id, shelf_id, created_at) VALUES (?, ?, ?)', (book1_id, shelf2_id, now))
    cur.execute('INSERT INTO book_shelf_link (book_id, shelf_id, created_at) VALUES (?, ?, ?)', (book2_id, shelf2_id, now))
except Exception:
    pass
conn.commit()

# Share shelf with bob as editor
try:
    cur.execute('INSERT INTO shelf_share (shelf_id, user_id, role, created_at) VALUES (?, ?, ?, ?)', (shelf2_id, bob_id, 'editor', now))
except Exception:
    pass
conn.commit()

# Insert a lent book
cur.execute('INSERT INTO book (owner_id, title, author, status, total_pages, current_page, rating, lent_to_id, lent_at, finished_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', (alice_id, 'Design Patterns', 'Erich Gamma', 'Finished', 395, 395, 4, bob_id, now, now, now, now))
conn.commit()

# Insert activities
activities = [
    (alice_id, alice_id, 'book_added', 'Added book Clean Architecture', None, now),
    (alice_id, alice_id, 'book_added', 'Added book The Pragmatic Programmer', None, now),
    (bob_id, alice_id, 'shelf_shared', 'Shared shelf Shared Shelf with Bob as editor', None, now),
    (bob_id, alice_id, 'book_lent', 'Lent Design Patterns to Bob', None, now),
]
for recipient_id, actor_id, type_, message, extra, created_at in activities:
    try:
        cur.execute('INSERT INTO activity (recipient_id, actor_id, type, message, extra, created_at) VALUES (?, ?, ?, ?, ?, ?)', (recipient_id, actor_id, type_, message, extra, created_at))
    except Exception:
        # Some schemas use different column names
        try:
            cur.execute('INSERT INTO activity (recipient_id, actor_id, type, message, created_at) VALUES (?, ?, ?, ?, ?)', (recipient_id, actor_id, type_, message, created_at))
        except Exception:
            pass
conn.commit()

print('SQL seed completed')
conn.close()
