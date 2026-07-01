"""add hidden status and admin_logs

Revision ID: 002
Revises: 001
Create Date: 2026-06-29
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "002"
down_revision: Union[str, None] = "001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TYPE listingstatus ADD VALUE IF NOT EXISTS 'hidden'")

    op.execute(
        """
        DO $$ BEGIN
            CREATE TYPE adminactiontype AS ENUM (
                'approve_listing', 'reject_listing', 'hide_listing',
                'lock_user', 'unlock_user', 'change_role'
            );
        EXCEPTION
            WHEN duplicate_object THEN NULL;
        END $$;
        """
    )

    admin_action = postgresql.ENUM(
        "approve_listing",
        "reject_listing",
        "hide_listing",
        "lock_user",
        "unlock_user",
        "change_role",
        name="adminactiontype",
        create_type=False,
    )

    bind = op.get_bind()
    inspector = sa.inspect(bind)
    if "admin_logs" not in inspector.get_table_names():
        op.create_table(
            "admin_logs",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("admin_id", sa.Integer(), nullable=True),
            sa.Column("action", admin_action, nullable=False),
            sa.Column("target_type", sa.String(50), nullable=False),
            sa.Column("target_id", sa.Integer(), nullable=False),
            sa.Column("details", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
            sa.ForeignKeyConstraint(["admin_id"], ["users.id"], ondelete="SET NULL"),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_admin_logs_admin_id", "admin_logs", ["admin_id"])
        op.create_index("ix_admin_logs_action", "admin_logs", ["action"])
        op.create_index("ix_admin_logs_target_id", "admin_logs", ["target_id"])
        op.create_index("ix_admin_logs_created_at", "admin_logs", ["created_at"])


def downgrade() -> None:
    op.drop_index("ix_admin_logs_created_at", table_name="admin_logs")
    op.drop_index("ix_admin_logs_target_id", table_name="admin_logs")
    op.drop_index("ix_admin_logs_action", table_name="admin_logs")
    op.drop_index("ix_admin_logs_admin_id", table_name="admin_logs")
    op.drop_table("admin_logs")
    op.execute("DROP TYPE IF EXISTS adminactiontype")
