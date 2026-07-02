import asyncio
from typing import Dict, List
from fastapi import WebSocket

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, List[WebSocket]] = {}
        self.lock = asyncio.Lock()

    async def connect(self, user_id: int, websocket: WebSocket) -> None:
        await websocket.accept()
        async with self.lock:
            self.active_connections.setdefault(user_id, []).append(websocket)

    async def disconnect(self, user_id: int, websocket: WebSocket) -> None:
        async with self.lock:
            if user_id not in self.active_connections:
                return
            self.active_connections[user_id] = [ws for ws in self.active_connections[user_id] if ws is not websocket]
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

    async def send_user(self, user_id: int, message: dict) -> None:
        async with self.lock:
            sockets = list(self.active_connections.get(user_id, []))
        for websocket in sockets:
            try:
                await websocket.send_json(message)
            except Exception:
                await self.disconnect(user_id, websocket)

    async def send_users(self, user_ids: List[int], message: dict) -> None:
        for user_id in set(user_ids):
            await self.send_user(user_id, message)

manager = ConnectionManager()
