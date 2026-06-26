import httpx
from app.core.config import settings


async def send_order_notification(order_id: int, name: str, phone: str, items: list, message: str):
    if not settings.TELEGRAM_BOT_TOKEN or not settings.TELEGRAM_CHAT_ID:
        return

    items_text = "\n".join(f"  • {i['name']} × {i['qty']}" for i in items) or "  — не указаны"
    text = (
        f"🛋 <b>Новая заявка на расчёт #{order_id}</b>\n\n"
        f"👤 <b>Имя:</b> {name}\n"
        f"📞 <b>Телефон:</b> {phone}\n\n"
        f"<b>Позиции:</b>\n{items_text}\n\n"
        f"💬 <b>Комментарий:</b> {message or '—'}"
    )
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            await client.post(
                f"https://api.telegram.org/bot{settings.TELEGRAM_BOT_TOKEN}/sendMessage",
                json={"chat_id": settings.TELEGRAM_CHAT_ID, "text": text, "parse_mode": "HTML"},
            )
    except Exception:
        pass
