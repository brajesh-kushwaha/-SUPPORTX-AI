from datetime import datetime, timezone
import uuid
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


def gen_uuid() -> str:
    return str(uuid.uuid4())


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "sx_users"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    name = Column(String(120), nullable=False)
    email = Column(String(180), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(32), nullable=False, default="customer")  # customer | support_agent | admin
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Product(Base):
    __tablename__ = "sx_products"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    canonical_name = Column(String(255), nullable=False, index=True)
    brand = Column(String(100), nullable=False, index=True)
    model = Column(String(120), nullable=False, index=True)
    gtin = Column(String(64), nullable=True, index=True)
    category = Column(String(80), nullable=False, default="Electronics", index=True)
    image_url = Column(Text, nullable=True)
    description = Column(Text, nullable=True)
    specifications = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    listings = relationship("MarketplaceListing", back_populates="product", cascade="all, delete-orphan")


class MarketplaceListing(Base):
    __tablename__ = "sx_marketplace_listings"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    product_id = Column(String(36), ForeignKey("sx_products.id", ondelete="CASCADE"), nullable=False, index=True)
    marketplace = Column(String(80), nullable=False, index=True)
    seller = Column(String(140), nullable=False)
    source_url = Column(Text, nullable=False)
    price = Column(Float, nullable=False)
    original_price = Column(Float, nullable=True)
    discount_pct = Column(Float, nullable=True)
    shipping_cost = Column(Float, nullable=True)  # None means shipping unknown -> "Final checkout price may vary."
    taxes_or_fees = Column(Float, nullable=True, default=0.0)
    tax_included = Column(Boolean, nullable=False, default=True)
    currency = Column(String(10), nullable=False, default="INR")
    availability = Column(String(60), nullable=False, default="In Stock")
    delivery_estimate = Column(String(120), nullable=True)
    rating = Column(Float, nullable=True)
    review_count = Column(Integer, nullable=True, default=0)
    data_source = Column(String(32), nullable=False, default="demo")  # live | cached | demo
    snapshot_id = Column(String(120), nullable=True)
    collected_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    product = relationship("Product", back_populates="listings")
    price_history = relationship("PriceHistory", back_populates="listing", cascade="all, delete-orphan")


class PriceHistory(Base):
    __tablename__ = "sx_price_history"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    listing_id = Column(String(36), ForeignKey("sx_marketplace_listings.id", ondelete="CASCADE"), nullable=False, index=True)
    price = Column(Float, nullable=False)
    shipping_cost = Column(Float, nullable=True)
    collected_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    listing = relationship("MarketplaceListing", back_populates="price_history")


class ComparisonRecord(Base):
    __tablename__ = "sx_comparisons"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    user_id = Column(String(36), ForeignKey("sx_users.id", ondelete="SET NULL"), nullable=True)
    query = Column(String(255), nullable=False)
    product_id = Column(String(36), ForeignKey("sx_products.id", ondelete="SET NULL"), nullable=True)
    best_deal_marketplace = Column(String(80), nullable=True)
    best_total_cost = Column(Float, nullable=True)
    potential_savings = Column(Float, nullable=True)
    result_payload = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Order(Base):
    __tablename__ = "sx_orders"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    user_id = Column(String(36), ForeignKey("sx_users.id", ondelete="CASCADE"), nullable=False, index=True)
    external_order_id = Column(String(64), unique=True, nullable=False, index=True)
    product_name = Column(String(255), nullable=False)
    product_image = Column(Text, nullable=True)
    seller_name = Column(String(120), nullable=False, default="SupportX Verified Seller")
    total_amount = Column(Float, nullable=False, default=0.0)
    currency = Column(String(10), nullable=False, default="INR")
    order_status = Column(String(40), nullable=False, default="Pending")
    payment_status = Column(String(40), nullable=False, default="Paid")
    tracking_id = Column(String(80), nullable=True)
    estimated_delivery = Column(String(80), nullable=True)
    return_status = Column(String(40), nullable=False, default="None")
    is_mock = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Conversation(Base):
    __tablename__ = "sx_conversations"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    user_id = Column(String(36), ForeignKey("sx_users.id", ondelete="SET NULL"), nullable=True, index=True)
    conversation_data = Column(JSON, nullable=False, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class SupportTicket(Base):
    __tablename__ = "sx_support_tickets"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    ticket_code = Column(String(32), unique=True, nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("sx_users.id", ondelete="CASCADE"), nullable=False, index=True)
    assigned_agent_id = Column(String(36), ForeignKey("sx_users.id", ondelete="SET NULL"), nullable=True)
    subject = Column(String(200), nullable=False)
    category = Column(String(64), nullable=False, default="General")
    priority = Column(String(24), nullable=False, default="Medium")
    status = Column(String(40), nullable=False, default="Open")
    conversation_history = Column(JSON, nullable=False, default=list)
    resolution_notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class AgentExecution(Base):
    __tablename__ = "sx_agent_executions"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    agent_name = Column(String(100), nullable=False)
    execution_status = Column(String(32), nullable=False, default="success")
    duration = Column(Float, nullable=False, default=0.0)
    summary = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class SearchLog(Base):
    __tablename__ = "sx_search_logs"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    query = Column(String(255), nullable=False, index=True)
    source_used = Column(String(32), nullable=False, default="cached")
    results_count = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class WishlistItem(Base):
    __tablename__ = "sx_wishlist_items"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    user_id = Column(String(36), ForeignKey("sx_users.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = Column(String(36), ForeignKey("sx_products.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
