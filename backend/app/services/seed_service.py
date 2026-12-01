from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.db_models import (
    AgentExecution,
    MarketplaceListing,
    Order,
    PriceHistory,
    Product,
    SearchLog,
    SupportTicket,
    User,
)


def seed_initial_data(db: Session) -> None:
    if db.query(User).count() > 0:
        return

    now = datetime.now(timezone.utc)
    pw = hash_password("SupportX@123")

    customer = User(
        id="user-cust-aarav",
        name="Aarav Sharma",
        email="aarav@customer.com",
        password_hash=pw,
        role="customer",
    )
    customer2 = User(
        id="user-cust-priya",
        name="Priya Nair",
        email="priya@customer.com",
        password_hash=pw,
        role="customer",
    )
    agent = User(
        id="user-agent-rohan",
        name="Rohan Verma",
        email="agent@supportx.ai",
        password_hash=pw,
        role="support_agent",
    )
    admin = User(
        id="user-admin-meera",
        name="Meera Kapoor",
        email="admin@supportx.ai",
        password_hash=pw,
        role="admin",
    )
    db.add_all([customer, customer2, agent, admin])
    db.flush()

    catalog = [
        {
            "id": "prod-iphone-16-128",
            "canonical_name": "Apple iPhone 16 128GB",
            "brand": "Apple",
            "model": "iPhone 16",
            "gtin": "0195949821615",
            "category": "Smartphones",
            "image_url": "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80",
            "description": "6.1-inch Super Retina XDR display, A18 chip, 48MP Fusion camera, 128GB storage.",
            "specifications": {"storage": "128GB", "ram": "8GB", "color": "Black", "generation": "16"},
            "listings": [
                ("Amazon.in", "Appario Retail", "https://www.amazon.in/dp/B0DGJ7CR2Y", 75999, 79900, 99, True, "In Stock", "2 days", 4.7, 1420),
                ("Flipkart", "SuperComNet", "https://www.flipkart.com/apple-iphone-16-black-128-gb/p/itm6b", 74999, 79900, 199, True, "In Stock", "3 days", 4.6, 2110),
                ("Croma", "Croma Official", "https://www.croma.com/apple-iphone-16-128gb/p/309721", 76499, 79900, 0, True, "In Stock", "Next Day", 4.8, 410),
            ],
        },
        {
            "id": "prod-iphone-16-256",
            "canonical_name": "Apple iPhone 16 256GB",
            "brand": "Apple",
            "model": "iPhone 16",
            "gtin": "0195949821622",
            "category": "Smartphones",
            "image_url": "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80",
            "description": "256GB storage variant with A18 chip and Ceramic Shield.",
            "specifications": {"storage": "256GB", "ram": "8GB", "color": "Ultramarine", "generation": "16"},
            "listings": [
                ("Amazon.in", "Appario Retail", "https://www.amazon.in/dp/B0DGJ8ABCD", 84999, 89900, 0, True, "In Stock", "2 days", 4.7, 680),
                ("Flipkart", "SuperComNet", "https://www.flipkart.com/apple-iphone-16-256gb/p/itm256", 85499, 89900, 99, True, "In Stock", "3 days", 4.6, 510),
            ],
        },
        {
            "id": "prod-s25-256",
            "canonical_name": "Samsung Galaxy S25 256GB",
            "brand": "Samsung",
            "model": "Galaxy S25",
            "gtin": "8806095823110",
            "category": "Smartphones",
            "image_url": "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=600&q=80",
            "description": "Snapdragon 8 Elite flagship with Galaxy AI, 12GB RAM, and 256GB storage.",
            "specifications": {"storage": "256GB", "ram": "12GB", "color": "Icy Blue", "generation": "S25"},
            "listings": [
                ("Amazon.in", "STPL Exclusive", "https://www.amazon.in/dp/B0S25GALAXY", 78999, 84999, 0, True, "In Stock", "2 days", 4.7, 890),
                ("Flipkart", "TrueComRetail", "https://www.flipkart.com/samsung-galaxy-s25/p/itms25", 79499, 84999, 149, True, "In Stock", "3 days", 4.5, 620),
                ("Samsung Store", "Samsung Direct", "https://www.samsung.com/in/smartphones/galaxy-s25/", 80999, 84999, None, True, "In Stock", "2-4 days", 4.8, 310),
            ],
        },
        {
            "id": "prod-hp-pavilion-15",
            "canonical_name": "HP Pavilion 15 Laptop (16GB/512GB)",
            "brand": "HP",
            "model": "Pavilion 15-eg3027TU",
            "gtin": "0197192910451",
            "category": "Laptops",
            "image_url": "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=600&q=80",
            "description": "13th Gen Intel Core i5, 16GB RAM, 512GB NVMe SSD, 15.6-inch FHD IPS anti-glare.",
            "specifications": {"storage": "512GB", "ram": "16GB", "color": "Natural Silver", "generation": "13th Gen"},
            "listings": [
                ("Amazon.in", "Clicktech Retail", "https://www.amazon.in/dp/B0HPPAV15", 57990, 72990, 0, True, "In Stock", "2 days", 4.4, 940),
                ("Flipkart", "TRETAIL", "https://www.flipkart.com/hp-pavilion-15/p/itmhp15", 58490, 72990, 299, True, "In Stock", "4 days", 4.3, 720),
                ("HP Store", "HP Official India", "https://www.hp.com/in-en/shop/hp-pavilion-15", 59999, 72990, 0, True, "In Stock", "3 days", 4.6, 210),
            ],
        },
        {
            "id": "prod-dell-inspiron-15",
            "canonical_name": "Dell Inspiron 15 3530 Laptop (16GB/512GB)",
            "brand": "Dell",
            "model": "Inspiron 3530",
            "gtin": "0884116451234",
            "category": "Laptops",
            "image_url": "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=600&q=80",
            "description": "Intel Core i5-1335U, 16GB DDR4, 512GB SSD, 120Hz ComfortView display for programming.",
            "specifications": {"storage": "512GB", "ram": "16GB", "color": "Platinum Silver", "generation": "13th Gen"},
            "listings": [
                ("Amazon.in", "Clicktech Retail", "https://www.amazon.in/dp/B0DELL3530", 48990, 62990, 0, True, "In Stock", "2 days", 4.5, 1120),
                ("Flipkart", "SVPeripherals", "https://www.flipkart.com/dell-inspiron-3530/p/itmdell", 49490, 62990, 199, True, "In Stock", "3 days", 4.4, 830),
            ],
        },
        {
            "id": "prod-wireless-headphones",
            "canonical_name": "Soundcore Q20i Hybrid ANC Wireless Headphones",
            "brand": "Soundcore",
            "model": "Q20i",
            "gtin": "0194644156213",
            "category": "Audio",
            "image_url": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80",
            "description": "Hi-Res wireless over-ear headphones with 40h ANC playtime and multipoint Bluetooth.",
            "specifications": {"color": "Black", "connectivity": "Bluetooth 5.0", "anc": "Hybrid ANC"},
            "listings": [
                ("Amazon.in", "Anker Official", "https://www.amazon.in/dp/B0C3HCD34R", 2899, 5499, 0, True, "In Stock", "1 day", 4.8, 3210),
                ("Flipkart", "RetailNet", "https://www.flipkart.com/soundcore-q20i/p/itmq20i", 2999, 5499, 49, True, "In Stock", "2 days", 4.7, 1450),
                ("eBay", "GlobalTechDeals", "https://www.ebay.com/itm/soundcore-q20i", 3150, 5499, 250, True, "Limited Stock", "5 days", 4.6, 380),
            ],
        },
        {
            "id": "prod-running-shoes",
            "canonical_name": "ASICS Gel-Cumulus 26 Running Shoes",
            "brand": "ASICS",
            "model": "Gel-Cumulus 26",
            "gtin": "4550457198812",
            "category": "Footwear",
            "image_url": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80",
            "description": "Lightweight cushioned road running shoes with PureGEL and FF BLAST PLUS cushioning.",
            "specifications": {"size": "UK 9", "color": "Midnight Blue", "gender": "Unisex"},
            "listings": [
                ("Amazon.in", "Cocoblu Retail", "https://www.amazon.in/dp/B0ASICSCUM26", 8999, 12999, 0, True, "In Stock", "2 days", 4.7, 540),
                ("Flipkart", "HSAtlastradeFashion", "https://www.flipkart.com/asics-gel-cumulus-26/p/itmasics", 8699, 12999, 99, True, "In Stock", "3 days", 4.6, 420),
            ],
        },
    ]

    for p_data in catalog:
        prod = Product(
            id=p_data["id"],
            canonical_name=p_data["canonical_name"],
            brand=p_data["brand"],
            model=p_data["model"],
            gtin=p_data["gtin"],
            category=p_data["category"],
            image_url=p_data["image_url"],
            description=p_data["description"],
            specifications=p_data["specifications"],
        )
        db.add(prod)
        db.flush()

        for mp, seller, url, price, orig, ship, tax_inc, avail, eta, rating, revs in p_data["listings"]:
            disc = round(((orig - price) / orig) * 100, 1) if orig and orig > price else 0.0
            listing = MarketplaceListing(
                product_id=prod.id,
                marketplace=mp,
                seller=seller,
                source_url=url,
                price=float(price),
                original_price=float(orig),
                discount_pct=disc,
                shipping_cost=float(ship) if ship is not None else None,
                taxes_or_fees=0.0,
                tax_included=tax_inc,
                currency="INR",
                availability=avail,
                delivery_estimate=eta,
                rating=rating,
                review_count=revs,
                data_source="demo",
                collected_at=now - timedelta(minutes=15),
            )
            db.add(listing)
            db.flush()

            # 4-point price history trend
            for days_ago, delta in [(21, 1800), (14, 1200), (7, 500), (0, 0)]:
                db.add(
                    PriceHistory(
                        listing_id=listing.id,
                        price=float(price + delta),
                        shipping_cost=float(ship) if ship is not None else None,
                        collected_at=now - timedelta(days=days_ago),
                    )
                )

    orders = [
        Order(
            user_id=customer.id,
            external_order_id="SX-2026-1001",
            product_name="Soundcore Q20i Hybrid ANC Wireless Headphones",
            product_image="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80",
            seller_name="Anker Official (Amazon.in)",
            total_amount=2899,
            order_status="Shipped",
            payment_status="Paid",
            tracking_id="BD-99482710IN",
            estimated_delivery="2 days",
            return_status="None",
            is_mock=True,
        ),
        Order(
            user_id=customer.id,
            external_order_id="SX-2026-1002",
            product_name="Apple iPhone 16 128GB",
            product_image="https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=600&q=80",
            seller_name="SuperComNet (Flipkart)",
            total_amount=75198,
            order_status="Delivered",
            payment_status="Paid",
            tracking_id="DLV-44219081IN",
            estimated_delivery="Delivered",
            return_status="None",
            is_mock=True,
        ),
        Order(
            user_id=customer2.id,
            external_order_id="SX-2026-1004",
            product_name="Dell Inspiron 15 3530 Laptop (16GB/512GB)",
            product_image="https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=600&q=80",
            seller_name="Clicktech Retail (Amazon.in)",
            total_amount=48990,
            order_status="Pending",
            payment_status="Failed",
            tracking_id=None,
            estimated_delivery="Awaiting Payment",
            return_status="None",
            is_mock=True,
        ),
    ]
    db.add_all(orders)

    db.add(
        SupportTicket(
            ticket_code="TKT-2026-5001",
            user_id=customer2.id,
            assigned_agent_id=agent.id,
            subject="Payment failed but amount debited for SX-2026-1004",
            category="Payment Issue",
            priority="Urgent",
            status="Escalated",
            conversation_history=[
                {"sender": "customer", "text": "My card was debited ₹48,990 for SX-2026-1004 but status shows Payment Failed."},
                {"sender": "ai", "text": "Escalated immediately to Human Support Specialist Rohan Verma for payment gateway reconciliation."},
            ],
            resolution_notes="Escalated by Human Escalation Agent.",
        )
    )

    db.add_all([
        SearchLog(query="iPhone 16 128GB", source_used="demo", results_count=3),
        SearchLog(query="Dell Inspiron Laptop", source_used="demo", results_count=2),
        SearchLog(query="Wireless Headphones", source_used="demo", results_count=3),
    ])

    db.add_all([
        AgentExecution(agent_name="Root Orchestrator Agent", execution_status="success", duration=0.18, summary="Delegated price comparison query"),
        AgentExecution(agent_name="Price Comparison Agent", execution_status="success", duration=0.04, summary="Ranked 3 verified listings for iPhone 16 128GB"),
    ])

    db.commit()
