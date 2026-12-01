from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import (
    create_access_token,
    create_refresh_token,
    get_current_user,
    get_optional_user,
    hash_password,
    rate_limit_dependency,
    require_roles,
    verify_password,
)
from app.models.db_models import ComparisonRecord, Conversation, Order, Product, SupportTicket, User
from app.schemas.schemas import (
    AgentRunRequest,
    AuthResponse,
    ChatRequest,
    CheckoutConfirmRequest,
    CollectRequest,
    CompareRequest,
    CreateTicketRequest,
    LoginRequest,
    RecommendationRequest,
    RegisterRequest,
    UpdateTicketRequest,
    UserOut,
)
from app.agents.adk_orchestrator import run_adk_orchestration
from app.services.analytics_service import get_admin_analytics
from app.services.bright_data_service import collect_products_from_bright_data, is_bright_data_configured
from app.services.comparison_service import build_price_comparison
from app.services.order_service import get_authorized_order, list_orders_for_user, request_order_action
from app.services.product_service import search_products_engine
from app.services.ticket_service import create_ticket, list_tickets_for_user, update_ticket

router = APIRouter(dependencies=[Depends(rate_limit_dependency)])


# ---------------- AUTH ----------------
@router.post("/api/auth/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email.ilike(payload.email.strip())).first()
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered.")
    user = User(
        name=payload.name.strip(),
        email=payload.email.strip().lower(),
        password_hash=hash_password(payload.password),
        role="customer",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return AuthResponse(
        access_token=create_access_token(user),
        refresh_token=create_refresh_token(user),
        user=UserOut.model_validate(user),
    )


@router.post("/api/auth/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email.ilike(payload.email.strip())).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    return AuthResponse(
        access_token=create_access_token(user),
        refresh_token=create_refresh_token(user),
        user=UserOut.model_validate(user),
    )


@router.post("/api/auth/logout")
def logout():
    return {"status": "logged_out"}


@router.get("/api/auth/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return UserOut.model_validate(user)


# ---------------- PRODUCTS & BRIGHT DATA ----------------
@router.get("/api/products/search")
async def search_products(
    q: str = Query(default="", max_length=200),
    brand: Optional[str] = None,
    category: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    marketplace: Optional[str] = None,
    min_rating: Optional[float] = None,
    in_stock: bool = False,
    sort: str = "lowest_price",
    live_if_stale: bool = False,
    db: Session = Depends(get_db),
):
    return await search_products_engine(
        db=db,
        query=q,
        brand=brand,
        category=category,
        min_price=min_price,
        max_price=max_price,
        marketplace=marketplace,
        min_rating=min_rating,
        in_stock_only=in_stock,
        sort_by=sort,
        trigger_live_if_stale=live_if_stale,
    )


@router.get("/api/products/{product_id}")
def get_product(product_id: str, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found.")
    return build_price_comparison(db, product, save_record=False)


@router.post("/api/products/collect")
async def collect_products(
    payload: CollectRequest,
    db: Session = Depends(get_db),
):
    return await collect_products_from_bright_data(
        db=db,
        query=payload.query,
        marketplaces=payload.marketplaces,
    )


# ---------------- PRICE COMPARISON ----------------
@router.post("/api/compare")
async def compare_products(
    payload: CompareRequest,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    product = None
    if payload.product_id:
        product = db.query(Product).filter(Product.id == payload.product_id).first()
    if not product:
        search_res = await search_products_engine(db, query=payload.query, trigger_live_if_stale=payload.force_refresh)
        if not search_res["results"]:
            raise HTTPException(status_code=404, detail=f"No comparable product found for '{payload.query}'.")
        prod_id = search_res["results"][0]["product"]["id"]
        product = db.query(Product).filter(Product.id == prod_id).first()

    return build_price_comparison(
        db=db,
        product=product,
        marketplace_filter=payload.marketplace_filter,
        user_id=user.id if user else None,
        query_text=payload.query,
        save_record=True,
    )


@router.get("/api/compare/{comparison_id}")
def get_comparison(comparison_id: str, db: Session = Depends(get_db)):
    rec = db.query(ComparisonRecord).filter(ComparisonRecord.id == comparison_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Comparison record not found.")
    return rec.result_payload


# ---------------- RECOMMENDATIONS ----------------
@router.post("/api/recommendations")
async def get_recommendations(payload: RecommendationRequest, db: Session = Depends(get_db)):
    res = await search_products_engine(
        db=db,
        query="" if (payload.max_budget or payload.category) else payload.query,
        category=payload.category,
        max_price=payload.max_budget,
        sort_by="rating",
    )
    if not res["results"] and payload.query:
        res = await search_products_engine(db=db, query=payload.query, max_price=payload.max_budget, sort_by="lowest_price")
    return {
        "query": payload.query,
        "max_budget": payload.max_budget,
        "recommendations": res["results"][:4],
    }


# ---------------- PURCHASE ASSISTANCE (SAFE REDIRECT) ----------------
@router.post("/api/checkout/confirm")
def confirm_checkout_redirect(
    payload: CheckoutConfirmRequest,
    db: Session = Depends(get_db),
):
    from app.models.db_models import MarketplaceListing

    listing = db.query(MarketplaceListing).filter(MarketplaceListing.id == payload.listing_id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Marketplace listing not found.")
    if not payload.confirmed:
        return {
            "requires_confirmation": True,
            "seller": listing.seller,
            "marketplace": listing.marketplace,
            "estimated_price": listing.price,
            "message": "Confirm redirection to the official seller product page. No payment is processed by SupportX AI.",
        }
    return {
        "requires_confirmation": False,
        "redirect_url": listing.source_url,
        "marketplace": listing.marketplace,
        "seller": listing.seller,
        "order_placed": False,
        "message": "Redirecting to official marketplace seller page. Order placement is completed on the official marketplace.",
    }


# ---------------- CHAT & GOOGLE ADK ----------------
@router.post("/api/chat")
async def chat(
    payload: ChatRequest,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    return await run_adk_orchestration(
        db=db,
        message=payload.message,
        user=user,
        conversation_id=payload.conversation_id,
    )


@router.get("/api/chat/history")
def chat_history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    convs = db.query(Conversation).filter(Conversation.user_id == user.id).order_by(Conversation.created_at.desc()).all()
    return {
        "conversations": [
            {"id": c.id, "messages": c.conversation_data, "created_at": c.created_at.isoformat()}
            for c in convs
        ]
    }


@router.post("/api/agents/run")
async def run_agents(
    payload: AgentRunRequest,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    return await run_adk_orchestration(db=db, message=payload.task, user=user)


# ---------------- ORDERS ----------------
@router.get("/api/orders")
def list_orders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    orders = list_orders_for_user(db, user)
    return {
        "orders": [
            {
                "id": o.id,
                "order_id": o.external_order_id,
                "product_name": o.product_name,
                "product_image": o.product_image,
                "seller_name": o.seller_name,
                "total_amount": o.total_amount,
                "currency": o.currency,
                "order_status": o.order_status,
                "payment_status": o.payment_status,
                "tracking_id": o.tracking_id,
                "estimated_delivery": o.estimated_delivery,
                "return_status": o.return_status,
                "is_mock": o.is_mock,
                "created_at": o.created_at.isoformat(),
            }
            for o in orders
        ]
    }


@router.get("/api/orders/{order_id}")
def get_order(order_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    o = get_authorized_order(db, user, order_id)
    return {
        "id": o.id,
        "order_id": o.external_order_id,
        "product_name": o.product_name,
        "seller_name": o.seller_name,
        "total_amount": o.total_amount,
        "order_status": o.order_status,
        "payment_status": o.payment_status,
        "tracking_id": o.tracking_id,
        "estimated_delivery": o.estimated_delivery,
        "return_status": o.return_status,
        "is_mock": o.is_mock,
    }


@router.post("/api/orders/{order_id}/action")
def order_action(
    order_id: str,
    action: str = Query(..., pattern="^(cancel|return)$"),
    confirmed: bool = False,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return request_order_action(db, user, order_id, action, confirmed=confirmed)


# ---------------- SUPPORT TICKETS ----------------
@router.post("/api/tickets", status_code=status.HTTP_201_CREATED)
def create_support_ticket(
    payload: CreateTicketRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ticket = create_ticket(
        db=db,
        user=user,
        subject=payload.subject,
        description=payload.description,
        category=payload.category,
        priority=payload.priority,
    )
    return {
        "id": ticket.id,
        "ticket_code": ticket.ticket_code,
        "subject": ticket.subject,
        "status": ticket.status,
        "priority": ticket.priority,
    }


@router.get("/api/tickets")
def get_tickets(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    tickets = list_tickets_for_user(db, user)
    return {
        "tickets": [
            {
                "id": t.id,
                "ticket_code": t.ticket_code,
                "subject": t.subject,
                "category": t.category,
                "priority": t.priority,
                "status": t.status,
                "assigned_agent_id": t.assigned_agent_id,
                "conversation_history": t.conversation_history,
                "resolution_notes": t.resolution_notes,
                "created_at": t.created_at.isoformat(),
            }
            for t in tickets
        ]
    }


@router.patch("/api/tickets/{ticket_id}")
def patch_ticket(
    ticket_id: str,
    payload: UpdateTicketRequest,
    user: User = Depends(require_roles(["support_agent", "admin"])),
    db: Session = Depends(get_db),
):
    t = update_ticket(
        db=db,
        user=user,
        ticket_id=ticket_id,
        next_status=payload.status,
        assigned_agent_id=payload.assigned_agent_id,
        resolution_notes=payload.resolution_notes,
    )
    return {
        "id": t.id,
        "ticket_code": t.ticket_code,
        "status": t.status,
        "resolution_notes": t.resolution_notes,
    }


# ---------------- ADMIN ANALYTICS ----------------
@router.get("/api/admin/analytics")
def admin_analytics(
    _admin: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    return get_admin_analytics(db)


@router.get("/api/admin/users")
def admin_list_users(
    _admin: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return {"users": [UserOut.model_validate(u) for u in users]}


@router.get("/api/admin/comparisons")
def admin_comparisons(
    _admin: User = Depends(require_roles(["admin"])),
    db: Session = Depends(get_db),
):
    rows = db.query(ComparisonRecord).order_by(ComparisonRecord.created_at.desc()).limit(25).all()
    return {
        "comparisons": [
            {
                "id": r.id,
                "query": r.query,
                "best_deal_marketplace": r.best_deal_marketplace,
                "best_total_cost": r.best_total_cost,
                "potential_savings": r.potential_savings,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ]
    }


@router.get("/api/health")
def health():
    return {
        "service": "SupportX AI FastAPI Backend",
        "status": "ok",
        "bright_data_configured": is_bright_data_configured(),
        "gemini_model": settings.gemini_model,
    }
