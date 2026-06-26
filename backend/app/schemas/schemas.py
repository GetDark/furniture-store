from datetime import datetime
from typing import Optional
from pydantic import BaseModel, field_validator
import re


# ── Category ──────────────────────────────────────────────────────────────────

class CategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    parent_id: Optional[int] = None
    sort_order: int
    children: list["CategoryOut"] = []

    model_config = {"from_attributes": True}


CategoryOut.model_rebuild()


# ── Product Image ──────────────────────────────────────────────────────────────

class ImageOut(BaseModel):
    id: int
    url: str
    is_main: bool
    sort_order: int

    model_config = {"from_attributes": True}


# ── Product ────────────────────────────────────────────────────────────────────

class ProductListItem(BaseModel):
    id: int
    name: str
    slug: str
    price: Optional[int] = None
    in_stock: bool
    material: Optional[str] = None
    color: Optional[str] = None
    category_id: Optional[int] = None
    main_image: Optional[str] = None

    model_config = {"from_attributes": True}


class ProductDetail(BaseModel):
    id: int
    name: str
    slug: str
    description: Optional[str] = None
    material: Optional[str] = None
    color: Optional[str] = None
    price: Optional[int] = None
    in_stock: bool
    category_id: Optional[int] = None
    seo_title: Optional[str] = None
    seo_description: Optional[str] = None
    images: list[ImageOut] = []
    created_at: datetime

    model_config = {"from_attributes": True}


class ProductCreate(BaseModel):
    name: str
    slug: str
    category_id: Optional[int] = None
    description: Optional[str] = None
    material: Optional[str] = None
    color: Optional[str] = None
    price: Optional[int] = None
    in_stock: bool = True
    seo_title: Optional[str] = None
    seo_description: Optional[str] = None

    @field_validator("slug")
    @classmethod
    def validate_slug(cls, v: str) -> str:
        if not re.match(r"^[a-z0-9-]+$", v):
            raise ValueError("slug может содержать только строчные буквы, цифры и дефисы")
        return v


class ProductUpdate(ProductCreate):
    pass


# ── Products list response ────────────────────────────────────────────────────

class ProductsResponse(BaseModel):
    items: list[ProductListItem]
    total: int
    page: int
    pages: int


# ── Order ─────────────────────────────────────────────────────────────────────

class OrderItem(BaseModel):
    product_id: int
    name: str
    qty: int = 1


class OrderCreate(BaseModel):
    items: list[OrderItem]
    client_name: str
    phone: str
    email: Optional[str] = None
    message: Optional[str] = None

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        digits = re.sub(r"\D", "", v)
        if len(digits) < 10:
            raise ValueError("Некорректный номер телефона")
        return v


class OrderOut(BaseModel):
    id: int
    items: list
    client_name: str
    phone: str
    email: Optional[str] = None
    message: Optional[str] = None
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ── Admin Auth ────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
