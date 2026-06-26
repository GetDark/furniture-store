from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.telegram import send_order_notification
from app.models.models import Order
from app.schemas.schemas import OrderCreate, OrderOut

router = APIRouter(prefix="/api/orders", tags=["orders"])


@router.post("", response_model=OrderOut, status_code=201)
async def create_order(body: OrderCreate, db: AsyncSession = Depends(get_db)):
    order = Order(
        items=[item.model_dump() for item in body.items],
        client_name=body.client_name,
        phone=body.phone,
        email=body.email,
        message=body.message,
    )
    db.add(order)
    await db.commit()
    await db.refresh(order)

    await send_order_notification(
        order_id=order.id,
        name=order.client_name,
        phone=order.phone,
        items=order.items,
        message=order.message or "",
    )

    return order
