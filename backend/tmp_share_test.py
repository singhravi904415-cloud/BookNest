import sys
sys.path.insert(0, '.')
from sqlmodel import Session, SQLModel, select
from app.models import User, Shelf, ShelfShare
from app.auth import hash_password
from fastapi.testclient import TestClient
from app.main import app
from app.db import engine

SQLModel.metadata.drop_all(engine)
SQLModel.metadata.create_all(engine)

with Session(engine) as session:
    owner = User(name='Owner', email='owner@example.com', password_hash=hash_password('Abcd1234'))
    collab = User(name='Collab', email='collab@example.com', password_hash=hash_password('Abcd1234'))
    session.add(owner)
    session.add(collab)
    session.commit()
    session.refresh(owner)
    session.refresh(collab)
    shelf = Shelf(owner_id=owner.id, name='Test Shelf', description='x')
    session.add(shelf)
    session.commit()
    session.refresh(shelf)

client = TestClient(app)
owner_token = client.post('/auth/login', json={'email':'owner@example.com','password':'Abcd1234'}).json()['access_token']
collab_token = client.post('/auth/login', json={'email':'collab@example.com','password':'Abcd1234'}).json()['access_token']

resp = client.post('/shelves/1/share', headers={'Authorization': f'Bearer {owner_token}'}, json={'email':'collab@example.com','role':'editor'})
print('share_status', resp.status_code)
print('share_body', resp.text)

with Session(engine) as session:
    shares = session.exec(select(ShelfShare)).all()
    print('db_shares', [(s.id, s.shelf_id, s.user_id, s.role) for s in shares])

resp2 = client.get('/shelves/shared', headers={'Authorization': f'Bearer {collab_token}'})
print('shared_status', resp2.status_code)
print('shared_body', resp2.text)
