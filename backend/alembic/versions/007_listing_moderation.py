"""listing moderation: changes_requested status and request_changes action

Revision ID: 007
Revises: 006
Create Date: 2026-06-28
"""

from typing import Sequence, Union

from alembic import op

revision: str = "007"
down_revision: Union[str, None] = "006"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TYPE listingstatus ADD VALUE IF NOT EXISTS 'changes_requested'")
    op.execute(
        "ALTER TYPE adminactiontype ADD VALUE IF NOT EXISTS 'request_changes_listing'"
    )


def downgrade() -> None:
    pass
