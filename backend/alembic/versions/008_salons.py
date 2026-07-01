"""add salons table and listing salon_id

Revision ID: 008
Revises: 007
Create Date: 2026-06-28
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "008"
down_revision: Union[str, None] = "007"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

business_license_status = postgresql.ENUM(
    "unverified",
    "pending",
    "verified",
    "rejected",
    name="businesslicensestatus",
    create_type=False,
)


def upgrade() -> None:
    op.execute(
        """
        DO $$ BEGIN
            CREATE TYPE businesslicensestatus AS ENUM (
                'unverified', 'pending', 'verified', 'rejected'
            );
        EXCEPTION
            WHEN duplicate_object THEN NULL;
        END $$;
        """
    )

    op.create_table(
        "salons",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("owner_user_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("slug", sa.String(300), nullable=False),
        sa.Column("logo_url", sa.String(500), nullable=True),
        sa.Column("cover_url", sa.String(500), nullable=True),
        sa.Column("phone", sa.String(20), nullable=True),
        sa.Column("zalo_phone", sa.String(20), nullable=True),
        sa.Column("address", sa.String(500), nullable=True),
        sa.Column("province", sa.String(100), nullable=True),
        sa.Column("district", sa.String(100), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column(
            "business_license_status",
            business_license_status,
            nullable=False,
            server_default="unverified",
        ),
        sa.Column("is_verified", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["owner_user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("owner_user_id"),
        sa.UniqueConstraint("slug"),
    )
    op.create_index("ix_salons_owner_user_id", "salons", ["owner_user_id"])
    op.create_index("ix_salons_slug", "salons", ["slug"])
    op.create_index("ix_salons_province", "salons", ["province"])
    op.create_index("ix_salons_business_license_status", "salons", ["business_license_status"])
    op.create_index("ix_salons_is_verified", "salons", ["is_verified"])

    op.add_column("car_listings", sa.Column("salon_id", sa.Integer(), nullable=True))
    op.create_foreign_key(
        "fk_car_listings_salon_id",
        "car_listings",
        "salons",
        ["salon_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index("ix_car_listings_salon_id", "car_listings", ["salon_id"])

    # Migrate existing salon seller profiles into salons table
    op.execute(
        """
        INSERT INTO salons (
            owner_user_id, name, slug, phone, zalo_phone, address, province,
            description, business_license_status, is_verified, created_at, updated_at
        )
        SELECT
            sp.user_id,
            COALESCE(NULLIF(sp.company_name, ''), u.full_name, 'Salon'),
            CONCAT('salon-', sp.user_id),
            u.phone,
            sp.zalo_phone,
            sp.address,
            sp.province,
            sp.description,
            'unverified',
            false,
            NOW(),
            NOW()
        FROM seller_profiles sp
        JOIN users u ON u.id = sp.user_id
        WHERE sp.seller_type = 'salon'
        ON CONFLICT (owner_user_id) DO NOTHING;
        """
    )
    op.execute(
        """
        UPDATE car_listings cl
        SET salon_id = s.id
        FROM salons s
        WHERE cl.seller_id = s.owner_user_id
          AND cl.salon_id IS NULL;
        """
    )


def downgrade() -> None:
    op.drop_index("ix_car_listings_salon_id", table_name="car_listings")
    op.drop_constraint("fk_car_listings_salon_id", "car_listings", type_="foreignkey")
    op.drop_column("car_listings", "salon_id")
    op.drop_index("ix_salons_is_verified", table_name="salons")
    op.drop_index("ix_salons_business_license_status", table_name="salons")
    op.drop_index("ix_salons_province", table_name="salons")
    op.drop_index("ix_salons_slug", table_name="salons")
    op.drop_index("ix_salons_owner_user_id", table_name="salons")
    op.drop_table("salons")
    op.execute("DROP TYPE IF EXISTS businesslicensestatus")
