from datetime import datetime, timedelta, timezone
from typing import Any, Optional
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.db_models import MarketplaceListing, Product, SearchLog
from app.services.bright_data_service import collect_products_from_bright_data
from app.services.comparison_service import build_price_comparison
from app.services.matching_service import extract_variant_tokens


async def search_products_engine(
    db: Session,
    query: str = "",
    brand: Optional[str] = None,
    category: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    marketplace: Optional[str] = None,
    min_rating: Optional[float] = None,
    in_stock_only: bool = False,
    sort_by: str = "lowest_price",
    trigger_live_if_stale: bool = False,
) -> dict[str, Any]:
    q_clean = (query or "").strip()
    products_q = db.query(Product)

    if brand and brand.lower() != "all":
        products_q = products_q.filter(Product.brand.ilike(f"%{brand}%"))
    if category and category.lower() != "all":
        products_q = products_q.filter(Product.category.ilike(f"%{category}%"))

    all_products = products_q.all()

    # Keyword + variant-aware matching
    requested_variants = extract_variant_tokens(q_clean)
    if q_clean:
        tokens = [t.lower() for t in q_clean.split() if len(t) > 1]
        matched_products = []
        for p in all_products:
            haystack = f"{p.canonical_name} {p.brand} {p.model} {p.category} {p.description or ''}".lower()
            if all(tok in haystack for tok in tokens) or q_clean.lower() in haystack:
                matched_products.append(p)
        if not matched_products and tokens:
            # Relaxed token match, still respecting explicit storage variant if specified
            for p in all_products:
                haystack = f"{p.canonical_name} {p.brand} {p.model} {p.category}".lower()
                if any(tok in haystack for tok in tokens):
                    if requested_variants.get("storage"):
                        prod_storage = str((p.specifications or {}).get("storage", "")).lower()
                        if prod_storage and prod_storage != requested_variants["storage"]:
                            continue
                    matched_products.append(p)
    else:
        matched_products = all_products

    # Check cache freshness; trigger Bright Data if requested and stale/empty
    freshness_cutoff = datetime.now(timezone.utc) - timedelta(minutes=settings.bright_data_cache_ttl_minutes)
    collection_status = None
    is_stale = False
    if matched_products:
        latest_listing = (
            db.query(MarketplaceListing)
            .filter(MarketplaceListing.product_id.in_([p.id for p in matched_products]))
            .order_by(MarketplaceListing.collected_at.desc())
            .first()
        )
        if latest_listing and latest_listing.collected_at:
            collected_at = latest_listing.collected_at
            if collected_at.tzinfo is None:
                collected_at = collected_at.replace(tzinfo=timezone.utc)
            is_stale = collected_at < freshness_cutoff

    if trigger_live_if_stale and (not matched_products or is_stale):
        collection_status = await collect_products_from_bright_data(db, q_clean)
        if collection_status.get("live_collected", 0) > 0:
            return await search_products_engine(
                db=db,
                query=query,
                brand=brand,
                category=category,
                min_price=min_price,
                max_price=max_price,
                marketplace=marketplace,
                min_rating=min_rating,
                in_stock_only=in_stock_only,
                sort_by=sort_by,
                trigger_live_if_stale=False,
            )

    results: list[dict[str, Any]] = []
    for p in matched_products:
        comp = build_price_comparison(
            db,
            p,
            marketplace_filter=[marketplace] if marketplace and marketplace.lower() != "all" else None,
            save_record=False,
        )
        offers = comp["offers"]
        if min_rating is not None:
            offers = [o for o in offers if (o["rating"] or 0) >= min_rating]
        if in_stock_only:
            offers = [o for o in offers if "out" not in o["availability"].lower()]
        if min_price is not None:
            offers = [o for o in offers if o["total_estimated_cost"] >= min_price]
        if max_price is not None:
            offers = [o for o in offers if o["total_estimated_cost"] <= max_price]
        if not offers:
            continue

        best = offers[0]
        max_disc = max((o["discount_pct"] or 0.0) for o in offers)
        top_rating = max((o["rating"] or 0.0) for o in offers)
        results.append(
            {
                "product": comp["product"],
                "best_offer": best,
                "offers_count": len(offers),
                "offers": offers,
                "summary": comp["summary"],
                "max_discount_pct": max_disc,
                "top_rating": top_rating,
                "is_stale": is_stale,
            }
        )

    if sort_by == "highest_discount":
        results.sort(key=lambda r: r["max_discount_pct"], reverse=True)
    elif sort_by == "rating":
        results.sort(key=lambda r: r["top_rating"], reverse=True)
    else:
        results.sort(key=lambda r: r["best_offer"]["total_estimated_cost"])

    if q_clean:
        source_used = "live" if (collection_status and collection_status.get("live_collected")) else ("demo" if any(o["data_source"] == "demo" for r in results for o in r["offers"]) else "cached")
        db.add(SearchLog(query=q_clean, source_used=source_used, results_count=len(results)))
        db.commit()

    return {
        "query": q_clean,
        "count": len(results),
        "is_stale": is_stale,
        "collection_status": collection_status,
        "results": results,
    }
