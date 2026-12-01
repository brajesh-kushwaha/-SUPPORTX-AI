from datetime import datetime, timedelta, timezone
import asyncio
from typing import Any, Optional
import httpx
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import validate_external_url
from app.models.db_models import MarketplaceListing, PriceHistory, Product

MARKETPLACE_DATASETS = {
    "amazon": settings.bright_data_dataset_amazon,
    "amazon.in": settings.bright_data_dataset_amazon,
    "walmart": settings.bright_data_dataset_walmart,
    "ebay": settings.bright_data_dataset_ebay,
}


def is_bright_data_configured() -> bool:
    return bool(settings.bright_data_api_key and len(settings.bright_data_api_key.strip()) > 10)


def _normalize_record(raw: dict[str, Any], marketplace: str, snapshot_id: Optional[str]) -> Optional[dict[str, Any]]:
    title = raw.get("title") or raw.get("name") or raw.get("product_title")
    raw_price = raw.get("final_price") or raw.get("price") or raw.get("current_price")
    url = raw.get("url") or raw.get("product_url") or raw.get("link")
    if not title or raw_price is None or not url:
        return None

    try:
        price_val = float(str(raw_price).replace(",", "").replace("₹", "").replace("$", "").strip())
    except ValueError:
        return None

    try:
        safe_url = validate_external_url(str(url))
    except ValueError:
        return None

    orig_raw = raw.get("initial_price") or raw.get("original_price")
    orig_price = None
    if orig_raw is not None:
        try:
            orig_price = float(str(orig_raw).replace(",", "").replace("₹", "").replace("$", "").strip())
        except ValueError:
            orig_price = None

    shipping_raw = raw.get("shipping_cost") or raw.get("delivery_price")
    shipping_cost = None
    if shipping_raw is not None:
        try:
            shipping_cost = float(str(shipping_raw).replace(",", "").replace("₹", "").replace("$", "").strip())
        except ValueError:
            shipping_cost = None

    discount_pct = None
    if orig_price and orig_price > price_val:
        discount_pct = round(((orig_price - price_val) / orig_price) * 100, 1)

    return {
        "title": str(title).strip(),
        "brand": str(raw.get("brand") or title.split()[0]).strip(),
        "model": str(raw.get("model_number") or raw.get("model") or title[:48]).strip(),
        "gtin": raw.get("gtin") or raw.get("ean") or raw.get("upc"),
        "image_url": raw.get("image_url") or raw.get("main_image") or raw.get("image"),
        "description": raw.get("description") or f"Collected from {marketplace}",
        "marketplace": marketplace,
        "seller": str(raw.get("seller_name") or raw.get("seller") or marketplace).strip(),
        "source_url": safe_url,
        "price": price_val,
        "original_price": orig_price,
        "discount_pct": discount_pct,
        "shipping_cost": shipping_cost,
        "currency": str(raw.get("currency") or ("INR" if ".in" in marketplace.lower() else "USD")),
        "availability": str(raw.get("availability") or "In Stock"),
        "delivery_estimate": raw.get("delivery_estimate"),
        "rating": float(raw["rating"]) if raw.get("rating") is not None else None,
        "review_count": int(raw["reviews_count"]) if raw.get("reviews_count") is not None else 0,
        "snapshot_id": snapshot_id,
    }


async def _trigger_and_poll_dataset(client: httpx.AsyncClient, dataset_id: str, query: str) -> tuple[Optional[str], list[dict[str, Any]]]:
    headers = {
        "Authorization": f"Bearer {settings.bright_data_api_key}",
        "Content-Type": "application/json",
    }
    trigger_resp = await client.post(
        f"https://api.brightdata.com/datasets/v3/trigger?dataset_id={dataset_id}&include_errors=true",
        headers=headers,
        json=[{"keyword": query}],
    )
    trigger_resp.raise_for_status()
    snapshot_id = trigger_resp.json().get("snapshot_id")
    if not snapshot_id:
        return None, []

    deadline = asyncio.get_event_loop().time() + settings.bright_data_poll_timeout_sec
    while asyncio.get_event_loop().time() < deadline:
        prog = await client.get(
            f"https://api.brightdata.com/datasets/v3/progress/{snapshot_id}",
            headers=headers,
        )
        prog.raise_for_status()
        status = prog.json().get("status")
        if status == "ready":
            snap = await client.get(
                f"https://api.brightdata.com/datasets/v3/snapshot/{snapshot_id}?format=json",
                headers=headers,
            )
            snap.raise_for_status()
            data = snap.json()
            return snapshot_id, data if isinstance(data, list) else []
        if status == "failed":
            raise RuntimeError(f"Bright Data snapshot {snapshot_id} failed")
        await asyncio.sleep(2)

    raise TimeoutError(f"Bright Data snapshot {snapshot_id} timed out")


async def collect_products_from_bright_data(
    db: Session,
    query: str,
    marketplaces: Optional[list[str]] = None,
) -> dict[str, Any]:
    """
    Collect product listings via Bright Data Datasets v3 API (or fallback Request API).
    On any failure, preserves existing cached/demo records and returns an informative error.
    """
    if not is_bright_data_configured() or settings.app_env == "test":
        return {
            "status": "mock_fallback",
            "live_collected": 0,
            "message": "Bright Data live credentials disabled or test mode active; serving cached/demo records.",
        }

    targets = marketplaces or ["Amazon.in", "Walmart", "eBay"]
    collected_records: list[dict[str, Any]] = []
    errors: list[str] = []
    snapshots: list[str] = []

    async with httpx.AsyncClient(timeout=15.0) as client:
        for mp in targets:
            dataset_id = MARKETPLACE_DATASETS.get(mp.lower())
            if not dataset_id:
                continue
            try:
                snap_id, raw_items = await _trigger_and_poll_dataset(client, dataset_id, query)
                if snap_id:
                    snapshots.append(snap_id)
                for item in raw_items[:5]:
                    norm = _normalize_record(item, mp, snap_id)
                    if norm:
                        collected_records.append(norm)
            except Exception as exc:
                errors.append(f"{mp}: {type(exc).__name__} ({str(exc)[:120]})")

    if not collected_records:
        return {
            "status": "preserved_cache_on_error",
            "live_collected": 0,
            "errors": errors,
            "message": "Bright Data live collection did not return records; preserved existing valid cache/demo listings.",
        }

    now = datetime.now(timezone.utc)
    saved_count = 0
    for rec in collected_records:
        product = (
            db.query(Product)
            .filter(Product.canonical_name.ilike(f"%{rec['model']}%"))
            .first()
        )
        if not product:
            product = Product(
                canonical_name=rec["title"][:250],
                brand=rec["brand"][:100],
                model=rec["model"][:120],
                gtin=rec["gtin"],
                image_url=rec["image_url"],
                description=rec["description"],
                specifications={},
            )
            db.add(product)
            db.flush()

        listing = MarketplaceListing(
            product_id=product.id,
            marketplace=rec["marketplace"],
            seller=rec["seller"],
            source_url=rec["source_url"],
            price=rec["price"],
            original_price=rec["original_price"],
            discount_pct=rec["discount_pct"],
            shipping_cost=rec["shipping_cost"],
            currency=rec["currency"],
            availability=rec["availability"],
            delivery_estimate=rec["delivery_estimate"],
            rating=rec["rating"],
            review_count=rec["review_count"],
            data_source="live",
            snapshot_id=rec["snapshot_id"],
            collected_at=now,
        )
        db.add(listing)
        db.flush()
        db.add(PriceHistory(listing_id=listing.id, price=rec["price"], shipping_cost=rec["shipping_cost"], collected_at=now))
        saved_count += 1

    db.commit()
    return {
        "status": "collected",
        "live_collected": saved_count,
        "snapshots": snapshots,
        "errors": errors,
        "message": f"Collected and normalized {saved_count} live listings via Bright Data.",
    }
