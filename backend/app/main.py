from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.db import create_db_and_tables
from app.routers.auth import router as auth_router
from app.routers.books import router as books_router
from app.routers.shelves import router as shelves_router
from app.routers.lending import router as lending_router
from app.routers.dashboard import router as dashboard_router
from app.deps import get_current_user_ws
from app.sockets import manager
from app.core.config import FRONTEND_URLS

app = FastAPI(title='BookNest API')

app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_URLS,
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

app.include_router(auth_router)
app.include_router(books_router)
app.include_router(shelves_router)
app.include_router(lending_router)
app.include_router(dashboard_router)

@app.on_event('startup')
def on_startup():
    create_db_and_tables()

@app.websocket('/ws')
async def websocket_endpoint(websocket: WebSocket):
    try:
        user_id = get_current_user_ws(websocket)
        await manager.connect(user_id, websocket)
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        await manager.disconnect(user_id, websocket)
    except Exception:
        await websocket.close()
