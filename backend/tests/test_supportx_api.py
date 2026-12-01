import os
os.environ["APP_ENV"] = "test"
os.environ["DATABASE_URL"] = "sqlite:///./test_supportx_suite.db"

import pytest
from fastapi.testclient import TestClient

from app.core.database import Base, engine, SessionLocal
from app.main import app
from app.services.comparison_service import compute_total_estimated_cost
from app.services.matching_service import match_products
from app.services.seed_service import seed_initial_data


@pytest.fixture(scope="module")
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_initial_data(db)
    db.close()
    with TestClient(app) as c:
        yield c
    Base.metadata.drop_all(bind=engine)


def _login(client, email, password="SupportX@123"):
    r = client.post("/api/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200
    return r.json()["access_token"]


# 1. Deterministic Price Calculation Tests
def test_price_calculation_with_and_without_shipping():
    # Exact calculation with shipping
    res1 = compute_total_estimated_cost(price=75999, shipping_cost=99, tax_included=True)
    assert res1["total_estimated_cost"] == 76098.0
    assert res1["missing_cost_info"] is False
    assert res1["cost_disclaimer"] is None

    # Missing shipping cost must show disclaimer
    res2 = compute_total_estimated_cost(price=80999, shipping_cost=None, tax_included=True)
    assert res2["total_estimated_cost"] == 80999.0
    assert res2["missing_cost_info"] is True
    assert res2["cost_disclaimer"] == "Final checkout price may vary."


# 2. Variant-Aware Product Matching Tests
def test_product_variant_matching_prevents_mismatch():
    iphone_128 = {
        "canonical_name": "Apple iPhone 16 128GB",
        "brand": "Apple",
        "model": "iPhone 16",
        "gtin": "0195949821615",
        "specifications": {"storage": "128GB", "ram": "8GB"},
    }
    iphone_128_other_seller = {
        "canonical_name": "iPhone 16 (128GB) Black",
        "brand": "Apple",
        "model": "iPhone 16",
        "gtin": "0195949821615",
        "specifications": {"storage": "128GB", "ram": "8GB"},
    }
    iphone_256 = {
        "canonical_name": "Apple iPhone 16 256GB",
        "brand": "Apple",
        "model": "iPhone 16",
        "gtin": "0195949821622",
        "specifications": {"storage": "256GB", "ram": "8GB"},
    }

    exact = match_products(iphone_128, iphone_128_other_seller)
    assert exact["matched"] is True
    assert exact["confidence"] == 1.0

    mismatch = match_products(iphone_128, iphone_256)
    assert mismatch["matched"] is False
    assert mismatch["status"] == "variant_mismatch"


# 3. Auth & Role-Based Access Control Tests
def test_registration_login_and_rbac(client):
    reg = client.post(
        "/api/auth/register",
        json={"name": "Test Shopper", "email": "shopper@test.com", "password": "Password123"},
    )
    assert reg.status_code == 201
    cust_token = reg.json()["access_token"]

    # Customer cannot access admin analytics
    forbidden = client.get("/api/admin/analytics", headers={"Authorization": f"Bearer {cust_token}"})
    assert forbidden.status_code == 403

    # Admin can access analytics
    admin_token = _login(client, "admin@supportx.ai")
    ok = client.get("/api/admin/analytics", headers={"Authorization": f"Bearer {admin_token}"})
    assert ok.status_code == 200
    assert "metrics" in ok.json()


# 4. Product Search, Comparison & Best Deal Ranking Tests
def test_product_search_and_comparison_best_deal(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    search = client.get("/api/products/search?q=iPhone+16+128GB")
    assert search.status_code == 200
    data = search.json()
    assert data["count"] >= 1

    comp = client.post("/api/compare", json={"query": "iPhone 16 128GB"})
    assert comp.status_code == 200
    c_data = comp.json()
    assert c_data["summary"]["best_deal_marketplace"] == "Flipkart"
    assert c_data["summary"]["best_total_cost"] == 75198.0
    assert c_data["summary"]["claim"] == "Lowest price among the sources checked."
    assert c_data["offers"][0]["deal_label"] == "BEST DEAL"


# 5. Bright Data Fallback / Failure Preservation Tests
def test_bright_data_fallback_preserves_cache(client):
    resp = client.post("/api/products/collect", json={"query": "iPhone 16", "marketplaces": ["Amazon.in"]})
    assert resp.status_code == 200
    assert resp.json()["status"] in {"mock_fallback", "preserved_cache_on_error"}

    # Cached/demo records remain intact
    search = client.get("/api/products/search?q=iPhone+16+128GB")
    assert search.status_code == 200
    assert search.json()["count"] >= 1


# 6. ADK Delegation, Order Ownership, Ticket & Escalation Tests
def test_adk_agents_orders_tickets_and_escalation(client):
    aarav_token = _login(client, "aarav@customer.com")
    priya_token = _login(client, "priya@customer.com")
    agent_token = _login(client, "agent@supportx.ai")

    # ADK price comparison delegation
    chat_cmp = client.post("/api/chat", json={"message": "Find the cheapest iPhone 16"})
    assert chat_cmp.status_code == 200
    assert chat_cmp.json()["delegated_agent"] == "Price Comparison Agent"

    # Order ownership check (Priya cannot read Aarav's SX-2026-1001)
    denied = client.get("/api/orders/SX-2026-1001", headers={"Authorization": f"Bearer {priya_token}"})
    assert denied.status_code == 403

    # Aarav can read SX-2026-1001 via chat Order Management Agent
    chat_ord = client.post(
        "/api/chat",
        headers={"Authorization": f"Bearer {aarav_token}"},
        json={"message": "Where is my order SX-2026-1001?"},
    )
    assert chat_ord.status_code == 200
    assert chat_ord.json()["delegated_agent"] == "Order Management Agent"

    # Human Escalation Agent creates escalated ticket
    chat_esc = client.post(
        "/api/chat",
        headers={"Authorization": f"Bearer {aarav_token}"},
        json={"message": "Connect me to a human support agent about a payment failure!"},
    )
    assert chat_esc.status_code == 200
    assert chat_esc.json()["delegated_agent"] == "Human Escalation Agent"
    ticket_code = chat_esc.json()["data"]["ticket_code"]

    # Support Agent can update escalated ticket status
    upd = client.patch(
        f"/api/tickets/{ticket_code}",
        headers={"Authorization": f"Bearer {agent_token}"},
        json={"status": "Resolved", "resolution_notes": "Verified with customer"},
    )
    assert upd.status_code == 200
    assert upd.json()["status"] == "Resolved"


# 7. Product List, Offers, Related, Wishlist & Demo Order Endpoints
def test_product_details_offers_related_wishlist_and_demo_order(client):
    aarav_token = _login(client, "aarav@customer.com")

    prod_list = client.get("/api/products?page=1&page_size=5")
    assert prod_list.status_code == 200
    items = prod_list.json()["products"]
    assert len(items) >= 1
    pid = items[0]["product"]["id"]

    detail = client.get(f"/api/products/{pid}")
    assert detail.status_code == 200
    assert detail.json()["product"]["id"] == pid

    offers = client.get(f"/api/products/{pid}/offers")
    assert offers.status_code == 200
    assert len(offers.json()["offers"]) >= 1

    recs = client.get(f"/api/products/{pid}/recommendations")
    assert recs.status_code == 200
    assert "recommendations" in recs.json()

    related = client.get(f"/api/products/{pid}/related")
    assert related.status_code == 200
    assert "related" in related.json()

    # Wishlist add / list / delete
    w_add = client.post(
        "/api/wishlist",
        headers={"Authorization": f"Bearer {aarav_token}"},
        json={"product_id": pid},
    )
    assert w_add.status_code == 201
    w_get = client.get("/api/wishlist", headers={"Authorization": f"Bearer {aarav_token}"})
    assert w_get.status_code == 200
    assert pid in w_get.json()["product_ids"]

    w_del = client.delete(f"/api/wishlist/{pid}", headers={"Authorization": f"Bearer {aarav_token}"})
    assert w_del.status_code == 200
    w_get2 = client.get("/api/wishlist", headers={"Authorization": f"Bearer {aarav_token}"})
    assert pid not in w_get2.json()["product_ids"]

    # Demo Order create & fetch
    ord_create = client.post(
        "/api/orders",
        headers={"Authorization": f"Bearer {aarav_token}"},
        json={
            "product_id": pid,
            "product_name": items[0]["product"]["canonical_name"],
            "seller_name": "SupportX Verified Seller",
            "variant": "128GB",
            "quantity": 1,
            "unit_price": 75000,
            "currency": "INR",
        },
    )
    assert ord_create.status_code == 201
    oid = ord_create.json()["order_id"]
    assert ord_create.json()["is_mock"] is True

    ord_get = client.get(f"/api/orders/{oid}", headers={"Authorization": f"Bearer {aarav_token}"})
    assert ord_get.status_code == 200
    assert ord_get.json()["order_id"] == oid
