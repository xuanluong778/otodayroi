"""subscription boost credits and home pin

Revision ID: 009
Revises: 008
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "009"
down_revision: Union[str, None] = "008"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TYPE packagetype ADD VALUE IF NOT EXISTS 'home_pin'")
    op.execute("ALTER TYPE adminactiontype ADD VALUE IF NOT EXISTS 'grant_subscription'")
    op.execute("ALTER TYPE adminactiontype ADD VALUE IF NOT EXISTS 'payment_completed'")

    op.add_column(
        "subscriptions",
        sa.Column("boost_credits_used", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "car_listings",
        sa.Column("home_pinned_until", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_car_listings_home_pinned_until", "car_listings", ["home_pinned_until"])


def downgrade() -> None:
    op.drop_index("ix_car_listings_home_pinned_until", table_name="car_listings")
    op.drop_column("car_listings", "home_pinned_until")
    op.drop_column("subscriptions", "boost_credits_used")
