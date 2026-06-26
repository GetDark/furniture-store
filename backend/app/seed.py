"""Seed initial data: categories, sample products, admin user."""
import asyncio
from app.core.database import AsyncSessionLocal, engine, Base
from app.core.security import hash_password
from app.models.models import Category, Product, ProductImage, Admin
from sqlalchemy import select


CATEGORIES = [
    {"name": "Диваны", "slug": "sofas", "sort_order": 1},
    {"name": "Кресла", "slug": "armchairs", "sort_order": 2},
    {"name": "Шкафы", "slug": "wardrobes", "sort_order": 3},
    {"name": "Кухни", "slug": "kitchens", "sort_order": 4},
    {"name": "Столы", "slug": "tables", "sort_order": 5},
    {"name": "Кровати", "slug": "beds", "sort_order": 6},
]

PRODUCTS = [
    {
        "name": "Диван «Классик»",
        "slug": "divan-klassik",
        "category_slug": "sofas",
        "description": "Классический трёхместный диван с высокими подлокотниками. Наполнитель — пружинный блок + пенополиуретан.",
        "material": "Ткань",
        "color": "Серый",
        "price": 45000,
        "in_stock": True,
    },
    {
        "name": "Диван «Модерн»",
        "slug": "divan-modern",
        "category_slug": "sofas",
        "description": "Угловой диван в стиле модерн. Раскладывается в двуспальное место.",
        "material": "Экокожа",
        "color": "Чёрный",
        "price": 78000,
        "in_stock": True,
    },
    {
        "name": "Кресло «Уют»",
        "slug": "kreslo-uyut",
        "category_slug": "armchairs",
        "description": "Мягкое кресло для отдыха. Ножки из массива дуба.",
        "material": "Ткань",
        "color": "Бежевый",
        "price": 22000,
        "in_stock": True,
    },
    {
        "name": "Шкаф-купе «Стандарт»",
        "slug": "shkaf-standart",
        "category_slug": "wardrobes",
        "description": "Трёхсекционный шкаф-купе. Встроенная подсветка, зеркальные двери.",
        "material": "ЛДСП",
        "color": "Белый",
        "price": 35000,
        "in_stock": True,
    },
    {
        "name": "Кухонный гарнитур «Прованс»",
        "slug": "kukhnya-provans",
        "category_slug": "kitchens",
        "description": "Кухня в стиле прованс. Фасады из МДФ, столешница из акрила.",
        "material": "МДФ",
        "color": "Кремовый",
        "price": 120000,
        "in_stock": False,
    },
    {
        "name": "Обеденный стол «Лофт»",
        "slug": "stol-loft",
        "category_slug": "tables",
        "description": "Обеденный стол из массива сосны в стиле лофт.",
        "material": "Дерево",
        "color": "Натуральный",
        "price": 18000,
        "in_stock": True,
    },
    {
        "name": "Кровать «Skandia»",
        "slug": "krovat-skandia",
        "category_slug": "beds",
        "description": "Двуспальная кровать в скандинавском стиле. Основание — ламели.",
        "material": "Дерево",
        "color": "Белый",
        "price": 55000,
        "in_stock": True,
    },
]

# One main photo per product slug (Unsplash)
PRODUCT_IMAGES = {
    "divan-klassik":  "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
    "divan-modern":   "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=800&q=80",
    "kreslo-uyut":    "https://images.unsplash.com/photo-1567016432779-094069958ea5?w=800&q=80",
    "shkaf-standart": "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80",
    "kukhnya-provans":"https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800&q=80",
    "stol-loft":      "https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=800&q=80",
    "krovat-skandia": "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800&q=80",
}


async def seed():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        # Admin
        existing_admin = (await db.execute(select(Admin).where(Admin.username == "admin"))).scalar_one_or_none()
        if not existing_admin:
            db.add(Admin(username="admin", password_hash=hash_password("admin123")))
            print("✅ Admin created: admin / admin123")

        # Categories
        cat_by_slug: dict[str, int] = {}
        for c in CATEGORIES:
            existing = (await db.execute(select(Category).where(Category.slug == c["slug"]))).scalar_one_or_none()
            if not existing:
                cat = Category(**c)
                db.add(cat)
                await db.flush()
                cat_by_slug[c["slug"]] = cat.id
                print(f"  ✅ Category: {c['name']}")
            else:
                cat_by_slug[c["slug"]] = existing.id

        # Products + images
        for p in PRODUCTS:
            product_slug = p["slug"]
            existing = (await db.execute(select(Product).where(Product.slug == product_slug))).scalar_one_or_none()
            if not existing:
                cat_id = cat_by_slug.get(p.pop("category_slug"))
                product = Product(**p, category_id=cat_id)
                db.add(product)
                await db.flush()
                print(f"  ✅ Product: {product.name}")
            else:
                product = existing
                p.pop("category_slug", None)

            # Add main image if not present
            img_url = PRODUCT_IMAGES.get(product_slug)
            if img_url:
                existing_img = (await db.execute(
                    select(ProductImage).where(ProductImage.product_id == product.id, ProductImage.is_main == True)
                )).scalar_one_or_none()
                if not existing_img:
                    db.add(ProductImage(product_id=product.id, url=img_url, is_main=True, sort_order=0))
                    print(f"    🖼  Image added: {product_slug}")

        await db.commit()
    print("\n🎉 Seed completed!")


if __name__ == "__main__":
    asyncio.run(seed())
