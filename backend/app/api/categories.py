from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.models.models import Category
from app.schemas.schemas import CategoryOut

router = APIRouter(prefix="/api/categories", tags=["categories"])


def _build_tree(categories: list[Category]) -> list[CategoryOut]:
    by_id = {c.id: CategoryOut.model_validate(c) for c in categories}
    roots = []
    for c in by_id.values():
        if c.parent_id is None:
            roots.append(c)
        else:
            parent = by_id.get(c.parent_id)
            if parent:
                parent.children.append(c)
    return sorted(roots, key=lambda x: x.sort_order)


@router.get("", response_model=list[CategoryOut])
async def get_categories(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Category).options(selectinload(Category.children)).order_by(Category.sort_order)
    )
    categories = result.scalars().all()
    return _build_tree(categories)
