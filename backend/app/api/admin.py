import os
import uuid
from pathlib import Path

import aiofiles
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.database import get_db
from app.core.redis_client import get_redis
from app.core.security import verify_password, create_access_token, get_current_admin
from app.models.models import Admin, Product, ProductImage, Order
from app.schemas.schemas import (
    LoginRequest, TokenResponse, ProductCreate, ProductUpdate,
    ProductDetail, OrderOut, ProductsResponse, ProductListItem,
)

router = APIRouter(prefix="/api/admin", tags=["admin"])

ALLOWED_EXT = {".jpg", ".jpeg", ".png", ".webp"}


async def _invalidate_product_cache(redis):
    keys = await redis.keys("products:*")
    if keys:
        await redis.delete(*keys)


# ── Auth ───────────────────────────────────────────────────────────────────────

@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Admin).where(Admin.username == body.username))
    admin = result.scalar_one_or_none()
    if not admin or not verify_password(body.password, admin.password_hash):
        raise HTTPException(status_code=401, detail="Неверные данные")
    token = create_access_token({"sub": admin.username, "role": "admin"})
    return TokenResponse(access_token=token)


# ── Products ───────────────────────────────────────────────────────────────────

@router.get("/products", response_model=ProductsResponse)
async def admin_list_products(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    stmt = select(Product).options(selectinload(Product.images)).order_by(Product.created_at.desc())
    total = (await db.execute(select(func.count()).select_from(stmt.subquery()))).scalar_one()
    stmt = stmt.offset((page - 1) * limit).limit(limit)
    products = (await db.execute(stmt)).scalars().all()

    def to_item(p: Product) -> ProductListItem:
        main = next((img.url for img in p.images if img.is_main), None)
        if main is None and p.images:
            main = p.images[0].url
        return ProductListItem(
            id=p.id, name=p.name, slug=p.slug, price=p.price,
            in_stock=p.in_stock, material=p.material, color=p.color,
            category_id=p.category_id, main_image=main,
        )

    return ProductsResponse(
        items=[to_item(p) for p in products],
        total=total, page=page, pages=max(1, -(-total // limit)),
    )


@router.post("/products", response_model=ProductDetail, status_code=201)
async def create_product(
    body: ProductCreate,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
    _: dict = Depends(get_current_admin),
):
    existing = (await db.execute(select(Product).where(Product.slug == body.slug))).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=409, detail="Товар с таким slug уже существует")

    product = Product(**body.model_dump())
    db.add(product)
    await db.commit()
    await db.refresh(product)
    await _invalidate_product_cache(redis)
    return await _get_product_with_images(product.id, db)


@router.get("/products/{product_id}", response_model=ProductDetail)
async def admin_get_product(
    product_id: int,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    return await _get_product_with_images(product_id, db)


@router.put("/products/{product_id}", response_model=ProductDetail)
async def update_product(
    product_id: int,
    body: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
    _: dict = Depends(get_current_admin),
):
    product = await _get_product_or_404(product_id, db)
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(product, key, value)
    await db.commit()
    await _invalidate_product_cache(redis)
    return await _get_product_with_images(product_id, db)


@router.delete("/products/{product_id}", status_code=204)
async def delete_product(
    product_id: int,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
    _: dict = Depends(get_current_admin),
):
    product = await _get_product_or_404(product_id, db)
    await db.delete(product)
    await db.commit()
    await _invalidate_product_cache(redis)


# ── Images ─────────────────────────────────────────────────────────────────────

@router.post("/upload", status_code=201)
async def upload_image(
    file: UploadFile = File(...),
    _: dict = Depends(get_current_admin),
):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(status_code=400, detail="Допустимые форматы: jpg, png, webp")

    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)

    filename = f"{uuid.uuid4()}{ext}"
    filepath = upload_dir / filename

    async with aiofiles.open(filepath, "wb") as f:
        await f.write(await file.read())

    return {"url": f"/uploads/{filename}"}


@router.post("/products/{product_id}/images", response_model=ProductDetail)
async def add_product_image(
    product_id: int,
    url: str,
    is_main: bool = False,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    await _get_product_or_404(product_id, db)
    if is_main:
        await db.execute(
            ProductImage.__table__.update()
            .where(ProductImage.product_id == product_id)
            .values(is_main=False)
        )
    image = ProductImage(product_id=product_id, url=url, is_main=is_main)
    db.add(image)
    await db.commit()
    return await _get_product_with_images(product_id, db)


@router.delete("/images/{image_id}", status_code=204)
async def delete_image(
    image_id: int,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    result = await db.execute(select(ProductImage).where(ProductImage.id == image_id))
    image = result.scalar_one_or_none()
    if not image:
        raise HTTPException(status_code=404, detail="Изображение не найдено")
    filepath = Path(settings.UPLOAD_DIR) / Path(image.url).name
    if filepath.exists():
        filepath.unlink(missing_ok=True)
    await db.delete(image)
    await db.commit()


# ── Orders ─────────────────────────────────────────────────────────────────────

@router.get("/orders", response_model=list[OrderOut])
async def admin_get_orders(
    status: str | None = None,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    stmt = select(Order).order_by(Order.created_at.desc())
    if status:
        stmt = stmt.where(Order.status == status)
    orders = (await db.execute(stmt)).scalars().all()
    return orders


@router.patch("/orders/{order_id}/status")
async def update_order_status(
    order_id: int,
    status: str,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(get_current_admin),
):
    result = await db.execute(select(Order).where(Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Заявка не найдена")
    order.status = status
    await db.commit()
    return {"id": order_id, "status": status}


# ── Helpers ────────────────────────────────────────────────────────────────────

async def _get_product_or_404(product_id: int, db: AsyncSession) -> Product:
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Товар не найден")
    return product


async def _get_product_with_images(product_id: int, db: AsyncSession) -> ProductDetail:
    result = await db.execute(
        select(Product).options(selectinload(Product.images)).where(Product.id == product_id)
    )
    return result.scalar_one()
