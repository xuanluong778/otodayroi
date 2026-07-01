"""listing promotions and payment codes

Revision ID: 003
Revises: 002
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "003"
down_revision: Union[str, None] = "002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TYPE packagetype ADD VALUE IF NOT EXISTS 'featured'")
    op.execute("ALTER TYPE packagetype ADD VALUE IF NOT EXISTS 'boost'")

    op.add_column("car_listings", sa.Column("package_id", sa.Integer(), nullable=True))
    op.add_column("car_listings", sa.Column("featured_until", sa.DateTime(timezone=True), nullable=True))
    op.add_column("car_listings", sa.Column("boost_until", sa.DateTime(timezone=True), nullable=True))
    op.add_column("car_listings", sa.Column("boosted_at", sa.DateTime(timezone=True), nullable=True))
    op.create_foreign_key(
        "fk_car_listings_package_id", "car_listings", "listing_packages", ["package_id"], ["id"]
    )
    op.create_index("ix_car_listings_package_id", "car_listings", ["package_id"])
    op.create_index("ix_car_listings_featured_until", "car_listings", ["featured_until"])
    op.create_index("ix_car_listings_boost_until", "car_listings", ["boost_until"])
    op.create_index("ix_car_listings_boosted_at", "car_listings", ["boosted_at"])

    op.add_column("payments", sa.Column("payment_code", sa.String(32), nullable=True))
    op.create_index("ix_payments_payment_code", "payments", ["payment_code"], unique=True)


def downgrade() -> None:
    op.drop_index("ix_payments_payment_code", table_name="payments")
    op.drop_column("payments", "payment_code")
    op.drop_index("ix_car_listings_boosted_at", table_name="car_listings")
    op.drop_index("ix_car_listings_boost_until", table_name="car_listings")
    op.drop_index("ix_car_listings_featured_until", table_name="car_listings")
    op.drop_index("ix_car_listings_package_id", table_name="car_listings")
    op.drop_constraint("fk_car_listings_package_id", "car_listings", type_="foreignkey")
    op.drop_column("car_listings", "boosted_at")
    op.drop_column("car_listings", "boost_until")
    op.drop_column("car_listings", "featured_until")
    op.drop_column("car_listings", "package_id")
