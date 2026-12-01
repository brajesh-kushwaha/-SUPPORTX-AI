from datetime import datetime, timezone
from typing import Any, Optional
from sqlalchemy.orm import Session

from app.models.db_models import ComparisonRecord, MarketplaceListing, PriceHistory, Product


def compute_total_estimated_cost(
    price: float,
    shipping_cost: Optional[float],
    taxes_or_fees: Optional[float] = 0.0,
    tax_included: bool = True,
) -> dict[str, Any]:
    """
    Deterministic price calculation:
    Total Estimated Cost = Product Price + Shipping Charges + Applicable Fees + Taxes (when not included).
    """
    missing_cost_info = shipping_cost is None
    eff_shipping = float(shipping_cost) if shipping_cost is not None else 0.0
    eff_fees = 0.0 if tax_included and (taxes_or_fees or 0.0) == 0.0 else float(taxes_or_fees or 0.0)
    total = round(float(price) + eff_shipping + eff_fees, 2)

    return {
        "total_estimated_cost": total,
        "missing_cost_info": missing_cost_info,
        "cost_disclaimer": "Final checkout price may vary." if missing_cost_info else None,
    }


def build_price_comparison(
    db: Session,
    product: Product,
    marketplace_filter: Optional[list[str]] = None,
    user_id: Optional[str] = None,
    query_text: Optional[str] = None,
    save_record: bool = True,
) -> dict[str, Any]:
    listings_q = db.query(MarketplaceListing).filter(MarketplaceListing.product_id == product.id)
    if marketplace_filter:
        allowed = {m.lower() for m in marketplace_filter}
        all_rows = listings_q.all()
        listings = [row for row in all_rows if row.marketplace.lower() in allowed]
    else:
        listings = listings_q.all()

    enriched: list[dict[str, Any]] = []
    for row in listings:
        calc = compute_total_estimated_cost(
            price=row.price,
            shipping_cost=row.shipping_cost,
            taxes_or_fees=row.taxes_or_fees,
            tax_included=row.tax_included,
        )
        history_rows = (
            db.query(PriceHistory)
            .filter(PriceHistory.listing_id == row.id)
            .order_by(PriceHistory.collected_at.asc())
            .all()
        )
        enriched.append(
            {
                "listing_id": row.id,
                "marketplace": row.marketplace,
                "seller": row.seller,
                "product_price": row.price,
                "original_price": row.original_price,
                "discount_pct": row.discount_pct or 0.0,
                "shipping_cost": row.shipping_cost,
                "taxes_or_fees": row.taxes_or_fees or 0.0,
                "tax_included": row.tax_included,
                "total_estimated_cost": calc["total_estimated_cost"],
                "missing_cost_info": calc["missing_cost_info"],
                "cost_disclaimer": calc["cost_disclaimer"],
                "currency": row.currency,
                "availability": row.availability,
                "delivery_estimate": row.delivery_estimate,
                "rating": row.rating,
                "review_count": row.review_count,
                "data_source": row.data_source,
                "collected_at": row.collected_at.isoformat() if row.collected_at else datetime.now(timezone.utc).isoformat(),
                "source_url": row.source_url,
                "price_history": [
                    {
                        "date": h.collected_at.strftime("%b %d") if h.collected_at else "",
                        "price": h.price,
                    }
                    for h in history_rows
                ],
            }
        )

    # Sort verified offers by total estimated cost ascending
    enriched.sort(key=lambda x: (x["total_estimated_cost"], 1 if x["missing_cost_info"] else 0))

    verified_offers = [e for e in enriched if not e["missing_cost_info"]]
    best_offer = verified_offers[0] if verified_offers else (enriched[0] if enriched else None)
    highest_total = max((e["total_estimated_cost"] for e in enriched), default=0.0)

    for rank, offer in enumerate(enriched, start=1):
        is_best = best_offer is not None and offer["listing_id"] == best_offer["listing_id"]
        offer["rank"] = rank
        offer["is_best_deal"] = is_best
        offer["deal_label"] = "BEST DEAL" if is_best else None
        offer["price_difference_vs_best"] = (
            round(offer["total_estimated_cost"] - best_offer["total_estimated_cost"], 2)
            if best_offer
            else 0.0
        )

    potential_savings = round(highest_total - best_offer["total_estimated_cost"], 2) if best_offer else 0.0
    savings_pct = round((potential_savings / highest_total) * 100, 1) if highest_total > 0 and potential_savings > 0 else 0.0

    payload = {
        "product": {
            "id": product.id,
            "canonical_name": product.canonical_name,
            "brand": product.brand,
            "model": product.model,
            "gtin": product.gtin,
            "category": product.category,
            "image_url": product.image_url,
            "description": product.description,
            "specifications": product.specifications,
        },
        "offers": enriched,
        "summary": {
            "best_deal_marketplace": best_offer["marketplace"] if best_offer else None,
            "best_total_cost": best_offer["total_estimated_cost"] if best_offer else None,
            "highest_total_cost": highest_total if enriched else None,
            "potential_savings": potential_savings,
            "savings_percentage": savings_pct,
            "claim": "Lowest price among the sources checked." if best_offer else "No offers available.",
            "sources_checked": len(enriched),
        },
    }

    if save_record:
        rec = ComparisonRecord(
            user_id=user_id,
            query=query_text or product.canonical_name,
            product_id=product.id,
            best_deal_marketplace=payload["summary"]["best_deal_marketplace"],
            best_total_cost=payload["summary"]["best_total_cost"],
            potential_savings=potential_savings,
            result_payload=payload,
        )
        db.add(rec)
        db.commit()
        db.refresh(rec)
        payload["comparison_id"] = rec.id

    return payload
