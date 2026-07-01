"""user favorite listings + lead CRM

Revision ID: 006
Revises: 005
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy import inspect
from sqlalchemy.dialects import postgresql

revision: str = "006"
down_revision: Union[str, None] = "005"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(name: str) -> bool:
    return inspect(op.get_bind()).has_table(name)


def upgrade() -> None:
    op.execute(
        """
        DO $$ BEGIN
            CREATE TYPE leadsource AS ENUM (
                'phone_click', 'zalo_click', 'contact_form', 'chat', 'other'
            );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
        """
    )
    op.execute(
        """
        DO $$ BEGIN
            CREATE TYPE leadstatus AS ENUM (
                'new', 'contacted', 'negotiating', 'appointment', 'sold', 'lost'
            );
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
        """
    )

    leadsource_col = postgresql.ENUM(
        "phone_click", "zalo_click", "contact_form", "chat", "other",
        name="leadsource", create_type=False,
    )
    leadstatus_col = postgresql.ENUM(
        "new", "contacted", "negotiating", "appointment", "sold", "lost",
        name="leadstatus", create_type=False,
    )

    if not _has_table("leads"):
        op.create_table(
            "leads",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("listing_id", sa.Integer(), nullable=False),
            sa.Column("seller_id", sa.Integer(), nullable=False),
            sa.Column("buyer_id", sa.Integer(), nullable=True),
            sa.Column("buyer_name", sa.String(255), nullable=True),
            sa.Column("buyer_phone", sa.String(20), nullable=True),
            sa.Column("buyer_email", sa.String(255), nullable=True),
            sa.Column("source", leadsource_col, nullable=False),
            sa.Column("message", sa.Text(), nullable=True),
            sa.Column("status", leadstatus_col, nullable=False, server_default="new"),
            sa.Column("note", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
            sa.ForeignKeyConstraint(["buyer_id"], ["users.id"], ondelete="SET NULL"),
            sa.ForeignKeyConstraint(["listing_id"], ["car_listings.id"], ondelete="CASCADE"),
            sa.ForeignKeyConstraint(["seller_id"], ["users.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_leads_listing_id", "leads", ["listing_id"])
        op.create_index("ix_leads_seller_id", "leads", ["seller_id"])
        op.create_index("ix_leads_status", "leads", ["status"])
        op.create_index("ix_leads_created_at", "leads", ["created_at"])

    if not _has_table("lead_status_logs"):
        op.create_table(
            "lead_status_logs",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("lead_id", sa.Integer(), nullable=False),
            sa.Column("from_status", leadstatus_col, nullable=True),
            sa.Column("to_status", leadstatus_col, nullable=False),
            sa.Column("note", sa.Text(), nullable=True),
            sa.Column("changed_by_id", sa.Integer(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
            sa.ForeignKeyConstraint(["changed_by_id"], ["users.id"], ondelete="SET NULL"),
            sa.ForeignKeyConstraint(["lead_id"], ["leads.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_lead_status_logs_lead_id", "lead_status_logs", ["lead_id"])


def downgrade() -> None:
    op.drop_index("ix_lead_status_logs_lead_id", table_name="lead_status_logs")
    op.drop_table("lead_status_logs")
    op.drop_index("ix_leads_created_at", table_name="leads")
    op.drop_index("ix_leads_status", table_name="leads")
    op.drop_index("ix_leads_seller_id", table_name="leads")
    op.drop_index("ix_leads_listing_id", table_name="leads")
    op.drop_table("leads")
