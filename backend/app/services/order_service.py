from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.db_models import Order, User


def list_orders_for_user(db: Session, user: User) -> list[Order]:
    if user.role in {"support_agent", "admin"}:
        return db.query(Order).order_by(Order.created_at.desc()).all()
    return db.query(Order).filter(Order.user_id == user.id).order_by(Order.created_at.desc()).all()


def get_authorized_order(db: Session, user: User, order_identifier: str) -> Order:
    order = (
        db.query(Order)
        .filter((Order.id == order_identifier) | (Order.external_order_id.ilike(order_identifier)))
        .first()
    )
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Order '{order_identifier}' not found.")
    if user.role not in {"support_agent", "admin"} and order.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to access this order.")
    return order


def request_order_action(db: Session, user: User, order_identifier: str, action: str, confirmed: bool = False) -> dict:
    order = get_authorized_order(db, user, order_identifier)
    if not confirmed:
        return {
            "requires_confirmation": True,
            "order_id": order.external_order_id,
            "message": f"Explicit customer confirmation required before submitting {action} on order {order.external_order_id}.",
        }
    if action == "return":
        order.return_status = "Return Requested"
        order.order_status = "Return Requested"
    elif action == "cancel":
        if order.order_status in {"Shipped", "Out for Delivery", "Delivered"}:
            raise HTTPException(status_code=400, detail=f"Order {order.external_order_id} is '{order.order_status}' and cannot be cancelled.")
        order.order_status = "Cancelled"
    db.commit()
    db.refresh(order)
    return {
        "requires_confirmation": False,
        "order_id": order.external_order_id,
        "order_status": order.order_status,
        "return_status": order.return_status,
        "message": f"Action '{action}' applied to order {order.external_order_id}.",
    }
