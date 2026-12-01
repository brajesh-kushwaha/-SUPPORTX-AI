import random
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.db_models import SupportTicket, User


def create_ticket(
    db: Session,
    user: User,
    subject: str,
    description: str,
    category: str = "General",
    priority: str = "Medium",
    ticket_status: str = "Open",
    conversation_history: Optional[list[dict]] = None,
    resolution_notes: Optional[str] = None,
) -> SupportTicket:
    assigned_agent_id = None
    if ticket_status == "Escalated":
        agent = db.query(User).filter(User.role == "support_agent").first()
        if agent:
            assigned_agent_id = agent.id

    code = f"TKT-2026-{random.randint(1000, 9999)}"
    ticket = SupportTicket(
        ticket_code=code,
        user_id=user.id,
        assigned_agent_id=assigned_agent_id,
        subject=subject,
        category=category,
        priority=priority,
        status=ticket_status,
        conversation_history=conversation_history or [{"sender": "customer", "text": description}],
        resolution_notes=resolution_notes,
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return ticket


def list_tickets_for_user(db: Session, user: User) -> list[SupportTicket]:
    if user.role in {"support_agent", "admin"}:
        return db.query(SupportTicket).order_by(SupportTicket.created_at.desc()).all()
    return db.query(SupportTicket).filter(SupportTicket.user_id == user.id).order_by(SupportTicket.created_at.desc()).all()


def update_ticket(
    db: Session,
    user: User,
    ticket_id: str,
    next_status: Optional[str] = None,
    assigned_agent_id: Optional[str] = None,
    resolution_notes: Optional[str] = None,
) -> SupportTicket:
    if user.role not in {"support_agent", "admin"}:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only support agents or admins can update tickets.")
    ticket = db.query(SupportTicket).filter((SupportTicket.id == ticket_id) | (SupportTicket.ticket_code == ticket_id)).first()
    if not ticket:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")
    if next_status:
        ticket.status = next_status
    if assigned_agent_id is not None:
        ticket.assigned_agent_id = assigned_agent_id
    if resolution_notes is not None:
        ticket.resolution_notes = resolution_notes
    db.commit()
    db.refresh(ticket)
    return ticket
