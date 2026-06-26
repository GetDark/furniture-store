"""
WebSocket chat: user ↔ admin
- User connects: GET /api/ws/chat/{session_id}
- Admin connects: GET /api/ws/admin/chat?token=JWT
- REST: GET /api/chat/messages/{session_id}
        GET /api/chat/sessions (admin)
        POST /api/chat/messages/{session_id}/read (admin)
"""
import json
from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, Query, HTTPException
from sqlalchemy import select, func, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import decode_token
from app.models.models import ChatMessage

router = APIRouter(tags=["chat"])


# ── Connection Manager ────────────────────────────────────────────────────────

class ChatManager:
    def __init__(self):
        # session_id → list of user WebSockets
        self.users: dict[str, list[WebSocket]] = {}
        # admin WebSockets (can watch all sessions)
        self.admins: list[WebSocket] = []

    async def connect_user(self, session_id: str, ws: WebSocket):
        await ws.accept()
        self.users.setdefault(session_id, []).append(ws)

    def disconnect_user(self, session_id: str, ws: WebSocket):
        if session_id in self.users:
            self.users[session_id] = [c for c in self.users[session_id] if c is not ws]
            if not self.users[session_id]:
                del self.users[session_id]

    async def connect_admin(self, ws: WebSocket):
        await ws.accept()
        self.admins.append(ws)

    def disconnect_admin(self, ws: WebSocket):
        self.admins = [c for c in self.admins if c is not ws]

    async def send_to_user(self, session_id: str, data: dict):
        for ws in self.users.get(session_id, []):
            try:
                await ws.send_json(data)
            except Exception:
                pass

    async def send_to_admins(self, data: dict):
        for ws in self.admins:
            try:
                await ws.send_json(data)
            except Exception:
                pass

    def active_sessions(self) -> set[str]:
        return set(self.users.keys())


manager = ChatManager()


def _msg_to_dict(m: ChatMessage) -> dict:
    return {
        "id": m.id,
        "session_id": m.session_id,
        "role": m.role,
        "text": m.text,
        "is_read": m.is_read,
        "created_at": m.created_at.isoformat(),
    }


# ── User WebSocket ─────────────────────────────────────────────────────────────

@router.websocket("/api/ws/chat/{session_id}")
async def user_ws(websocket: WebSocket, session_id: str, db: AsyncSession = Depends(get_db)):
    await manager.connect_user(session_id, websocket)
    # Send history (last 50 messages)
    result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at.asc())
        .limit(50)
    )
    history = result.scalars().all()
    await websocket.send_json({"type": "history", "messages": [_msg_to_dict(m) for m in history]})

    # Notify admins that user is online
    await manager.send_to_admins({"type": "user_online", "session_id": session_id})

    try:
        while True:
            data = await websocket.receive_json()
            text = (data.get("text") or "").strip()
            if not text or len(text) > 2000:
                continue

            msg = ChatMessage(session_id=session_id, role="user", text=text)
            db.add(msg)
            await db.commit()
            await db.refresh(msg)

            payload = {"type": "message", **_msg_to_dict(msg)}
            # Echo back to this user
            await websocket.send_json(payload)
            # Forward to all admins
            await manager.send_to_admins(payload)

    except WebSocketDisconnect:
        manager.disconnect_user(session_id, websocket)
        await manager.send_to_admins({"type": "user_offline", "session_id": session_id})


# ── Admin WebSocket ────────────────────────────────────────────────────────────

@router.websocket("/api/ws/admin/chat")
async def admin_ws(
    websocket: WebSocket,
    token: str = Query(...),
    db: AsyncSession = Depends(get_db),
):
    try:
        payload = decode_token(token)
        if payload.get("role") != "admin":
            await websocket.close(code=4003)
            return
    except Exception:
        await websocket.close(code=4001)
        return

    await manager.connect_admin(websocket)

    # Send list of recent sessions
    result = await db.execute(
        select(
            ChatMessage.session_id,
            func.max(ChatMessage.created_at).label("last_at"),
            func.count(ChatMessage.id).filter(ChatMessage.is_read == False, ChatMessage.role == "user").label("unread"),
        )
        .group_by(ChatMessage.session_id)
        .order_by(func.max(ChatMessage.created_at).desc())
        .limit(50)
    )
    sessions = [{"session_id": r.session_id, "last_at": r.last_at.isoformat(), "unread": r.unread} for r in result]
    await websocket.send_json({"type": "sessions", "sessions": sessions, "online": list(manager.active_sessions())})

    try:
        while True:
            data = await websocket.receive_json()
            text = (data.get("text") or "").strip()
            session_id = (data.get("session_id") or "").strip()
            if not text or not session_id or len(text) > 2000:
                continue

            msg = ChatMessage(session_id=session_id, role="admin", text=text, is_read=True)
            db.add(msg)
            await db.commit()
            await db.refresh(msg)

            payload = {"type": "message", **_msg_to_dict(msg)}
            # Send to user
            await manager.send_to_user(session_id, payload)
            # Echo to all admins
            await manager.send_to_admins(payload)

    except WebSocketDisconnect:
        manager.disconnect_admin(websocket)


# ── REST ───────────────────────────────────────────────────────────────────────

@router.get("/api/chat/messages/{session_id}")
async def get_messages(session_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at.asc())
        .limit(100)
    )
    return [_msg_to_dict(m) for m in result.scalars().all()]


@router.get("/api/chat/sessions")
async def get_sessions(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(
            ChatMessage.session_id,
            func.max(ChatMessage.created_at).label("last_at"),
            func.count(ChatMessage.id).filter(ChatMessage.is_read == False, ChatMessage.role == "user").label("unread"),
        )
        .group_by(ChatMessage.session_id)
        .order_by(func.max(ChatMessage.created_at).desc())
        .limit(100)
    )
    return [{"session_id": r.session_id, "last_at": r.last_at.isoformat(), "unread": r.unread} for r in result]


@router.post("/api/chat/messages/{session_id}/read")
async def mark_read(session_id: str, db: AsyncSession = Depends(get_db)):
    await db.execute(
        update(ChatMessage)
        .where(ChatMessage.session_id == session_id, ChatMessage.role == "user")
        .values(is_read=True)
    )
    await db.commit()
    return {"ok": True}
