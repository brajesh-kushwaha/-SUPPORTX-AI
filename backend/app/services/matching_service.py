import re
from typing import Any, Optional


VARIANT_KEYS = ("storage", "ram", "color", "size", "generation", "package_quantity")


def _norm(val: Any) -> str:
    return re.sub(r"\s+", " ", str(val or "").strip().lower())


def extract_variant_tokens(text: str) -> dict[str, str]:
    lower = text.lower()
    found: dict[str, str] = {}
    storage = re.search(r"\b(\d+(?:gb|tb))\b", lower)
    if storage:
        found["storage"] = storage.group(1)
    ram = re.search(r"\b(\d+gb)\s*ram\b", lower)
    if ram:
        found["ram"] = ram.group(1)
    return found


def match_products(candidate_a: dict[str, Any], candidate_b: dict[str, Any]) -> dict[str, Any]:
    """
    Match two product records across marketplaces using strict priority:
    1. GTIN / EAN / UPC
    2. Manufacturer model number
    3. Brand + exact product model
    4. Variant specifications (storage, RAM, colour, size, generation, package quantity)
    5. Product title similarity
    Never treats distinct variants as identical.
    """
    specs_a = candidate_a.get("specifications") or {}
    specs_b = candidate_b.get("specifications") or {}

    # Check variant conflicts first: if both specify a variant attribute and they differ -> NOT a match
    for key in VARIANT_KEYS:
        va = _norm(specs_a.get(key))
        vb = _norm(specs_b.get(key))
        if va and vb and va != vb:
            return {
                "matched": False,
                "confidence": 0.0,
                "status": "variant_mismatch",
                "reason": f"Variant mismatch on {key}: '{va}' vs '{vb}'",
            }

    # 1. GTIN / EAN / UPC
    gtin_a = _norm(candidate_a.get("gtin"))
    gtin_b = _norm(candidate_b.get("gtin"))
    if gtin_a and gtin_b:
        if gtin_a == gtin_b:
            return {"matched": True, "confidence": 1.0, "status": "exact_gtin", "reason": "Matched by GTIN/EAN"}
        return {"matched": False, "confidence": 0.05, "status": "gtin_mismatch", "reason": "Different GTIN/EAN codes"}

    # 2. Brand + exact model number
    brand_a = _norm(candidate_a.get("brand"))
    brand_b = _norm(candidate_b.get("brand"))
    model_a = _norm(candidate_a.get("model"))
    model_b = _norm(candidate_b.get("model"))
    if model_a and model_b and model_a == model_b:
        if not brand_a or not brand_b or brand_a == brand_b:
            return {
                "matched": True,
                "confidence": 0.92,
                "status": "exact_model",
                "reason": "Matched by brand and exact model number",
            }

    # 3. Title token overlap (secondary signal)
    tokens_a = set(re.findall(r"[a-z0-9]+", _norm(candidate_a.get("canonical_name") or candidate_a.get("title"))))
    tokens_b = set(re.findall(r"[a-z0-9]+", _norm(candidate_b.get("canonical_name") or candidate_b.get("title"))))
    if not tokens_a or not tokens_b:
        return {"matched": False, "confidence": 0.0, "status": "no_match", "reason": "Insufficient title metadata"}

    jaccard = len(tokens_a & tokens_b) / len(tokens_a | tokens_b)
    if jaccard >= 0.65:
        return {
            "matched": True,
            "confidence": round(jaccard, 2),
            "status": "spec_and_title_match",
            "reason": "Matched by title and compatible specifications",
        }
    if jaccard >= 0.4:
        return {
            "matched": False,
            "confidence": round(jaccard, 2),
            "status": "possible_match",
            "reason": "Low-confidence similarity — ask user to verify variant match",
        }
    return {"matched": False, "confidence": round(jaccard, 2), "status": "no_match", "reason": "Different products"}
