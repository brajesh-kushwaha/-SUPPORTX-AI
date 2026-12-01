from datetime import datetime
from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=180)
    password: str = Field(..., min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: str
    name: str
    email: str
    role: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AuthResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserOut


class CollectRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=200)
    marketplaces: list[str] = Field(default_factory=lambda: ["Amazon.in", "Flipkart", "Walmart", "eBay"])
    force_refresh: bool = False


class CompareRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=200)
    product_id: Optional[str] = None
    marketplace_filter: Optional[list[str]] = None
    force_refresh: bool = False


class RecommendationRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=500)
    max_budget: Optional[float] = Field(default=None, gt=0)
    category: Optional[str] = None


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    conversation_id: Optional[str] = None


class CreateTicketRequest(BaseModel):
    subject: str = Field(..., min_length=3, max_length=200)
    category: str = Field(default="General", max_length=64)
    priority: Literal["Low", "Medium", "High", "Urgent"] = "Medium"
    description: str = Field(..., min_length=5, max_length=2000)


class UpdateTicketRequest(BaseModel):
    status: Optional[Literal["Open", "In Progress", "Waiting for Customer", "Escalated", "Resolved", "Closed"]] = None
    assigned_agent_id: Optional[str] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class AgentRunRequest(BaseModel):
    task: str = Field(..., min_length=2, max_length=2000)
    context: dict[str, Any] = Field(default_factory=dict)


class CheckoutConfirmRequest(BaseModel):
    listing_id: str
    confirmed: bool = False


class WishlistAddRequest(BaseModel):
    product_id: str


class DemoOrderCreateRequest(BaseModel):
    product_id: Optional[str] = None
    product_name: str = Field(..., min_length=2, max_length=255)
    product_image: Optional[str] = None
    seller_name: str = Field(default="SupportX Verified Seller", max_length=120)
    variant: Optional[str] = Field(default=None, max_length=120)
    quantity: int = Field(default=1, ge=1, le=20)
    unit_price: float = Field(..., gt=0)
    currency: str = Field(default="INR", max_length=10)
