import json
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, func, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.redis_client import get_redis
from app.models.models import Product, ProductImage
from app.schemas.schemas import ProductsResponse, ProductListItem, ProductDetail

router = APIRouter(prefix="/api/products", tags=["products"])

CACHE_TTL = 300  # 5 min


def _make_cache_key(category, material, color, price_min, price_max, in_stock, page, limit, sort, q) -> str:
    return f"products:{category}:{material}:{color}:{price_min}:{price_max}:{in_stock}:{page}:{limit}:{sort}:{q}"


def _product_to_list_item(p: Product) -> ProductListItem:
    main = next((img.url for img in p.images if img.is_main), None)
    if main is None and p.images:
        main = p.images[0].url
    return ProductListItem(
        id=p.id, name=p.name, slug=p.slug, price=p.price,
        in_stock=p.in_stock, material=p.material, color=p.color,
        category_id=p.category_id, main_image=main,
    )


@router.get("", response_model=ProductsResponse)
async def list_products(
    category: Optional[str] = None,
    material: Optional[str] = None,
    color: Optional[str] = None,
    price_min: Optional[int] = None,
    price_max: Optional[int] = None,
    in_stock: Optional[bool] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(12, ge=1, le=48),
    sort: str = "newest",
    q: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
):
    cache_key = _make_cache_key(category, material, color, price_min, price_max, in_stock, page, limit, sort, q)
    cached = await redis.get(cache_key)
    if cached:
        return json.loads(cached)

    stmt = select(Product).options(selectinload(Product.images))

    if category:
        from app.models.models import Category
        cat_stmt = select(Category.id).where(Category.slug == category)
        cat_result = await db.execute(cat_stmt)
        cat_id = cat_result.scalar_one_or_none()
        if cat_id:
            stmt = stmt.where(Product.category_id == cat_id)

    if material:
        stmt = stmt.where(Product.material == material)
    if color:
        stmt = stmt.where(Product.color == color)
    if price_min is not None:
        stmt = stmt.where(Product.price >= price_min)
    if price_max is not None:
        stmt = stmt.where(Product.price <= price_max)
    if in_stock is not None:
        stmt = stmt.where(Product.in_stock == in_stock)
    if q:
        stmt = stmt.where(or_(
            Product.name.ilike(f"%{q}%"),
            Product.description.ilike(f"%{q}%"),
        ))

    if sort == "price_asc":
        stmt = stmt.order_by(Product.price.asc().nulls_last())
    elif sort == "price_desc":
        stmt = stmt.order_by(Product.price.desc().nulls_last())
    else:
        stmt = stmt.order_by(Product.created_at.desc())

    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = (await db.execute(count_stmt)).scalar_one()

    stmt = stmt.offset((page - 1) * limit).limit(limit)
    result = await db.execute(stmt)
    products = result.scalars().all()

    response = ProductsResponse(
        items=[_product_to_list_item(p) for p in products],
        total=total,
        page=page,
        pages=max(1, -(-total // limit)),
    )

    await redis.setex(cache_key, CACHE_TTL, response.model_dump_json())
    return response


@router.get("/search", response_model=ProductsResponse)
async def search_products(
    q: str = Query(..., min_length=1),
    page: int = Query(1, ge=1),
    limit: int = Query(12, ge=1, le=48),
    db: AsyncSession = Depends(get_db),
    redis=Depends(get_redis),
):
    return await list_products(q=q, page=page, limit=limit, db=db, redis=redis)


@router.get("/{slug}", response_model=ProductDetail)
async def get_product(slug: str, db: AsyncSession = Depends(get_db)):
    stmt = select(Product).options(selectinload(Product.images)).where(Product.slug == slug)
    result = await db.execute(stmt)
    product = result.scalar_one_or_none()
    if not product:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Товар не найден")
    return product
