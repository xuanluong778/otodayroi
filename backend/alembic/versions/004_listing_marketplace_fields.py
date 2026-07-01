"""listing marketplace extended fields

Revision ID: 004
Revises: 003
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "004"
down_revision: Union[str, None] = "003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

carorigin = sa.Enum("domestic", "imported", name="carorigin")
bodytype = sa.Enum(
    "sedan", "suv", "hatchback", "pickup", "mpv", "coupe", "van", "truck", name="bodytype"
)
tristatestatus = sa.Enum("unknown", "no", "yes", name="tristatestatus")
maintenancehistorystatus = sa.Enum(
    "unknown", "available", "not_available", name="maintenancehistorystatus"
)
registrationstatus = sa.Enum(
    "valid", "expired", "pending", "not_registered", name="registrationstatus"
)
sellertype = sa.Enum("individual", "salon", name="sellertype")


def upgrade() -> None:
    carorigin.create(op.get_bind(), checkfirst=True)
    bodytype.create(op.get_bind(), checkfirst=True)
    tristatestatus.create(op.get_bind(), checkfirst=True)
    maintenancehistorystatus.create(op.get_bind(), checkfirst=True)
    registrationstatus.create(op.get_bind(), checkfirst=True)
    sellertype.create(op.get_bind(), checkfirst=True)

    op.add_column(
        "seller_profiles",
        sa.Column(
            "seller_type",
            sellertype,
            nullable=False,
            server_default="individual",
        ),
    )
    op.add_column("seller_profiles", sa.Column("zalo_phone", sa.String(20), nullable=True))

    op.add_column("car_listings", sa.Column("trim", sa.String(120), nullable=True))
    op.add_column("car_listings", sa.Column("origin", carorigin, nullable=True))
    op.add_column("car_listings", sa.Column("body_type", bodytype, nullable=True))
    op.add_column("car_listings", sa.Column("seats", sa.Integer(), nullable=True))
    op.add_column("car_listings", sa.Column("doors", sa.Integer(), nullable=True))
    op.add_column("car_listings", sa.Column("district", sa.String(100), nullable=True))
    op.add_column("car_listings", sa.Column("address_text", sa.String(500), nullable=True))
    op.add_column("car_listings", sa.Column("registration_status", registrationstatus, nullable=True))
    op.add_column("car_listings", sa.Column("inspection_valid_until", sa.Date(), nullable=True))
    op.add_column("car_listings", sa.Column("license_plate_area", sa.String(20), nullable=True))
    op.add_column(
        "car_listings",
        sa.Column(
            "accident_history_status",
            tristatestatus,
            nullable=False,
            server_default="unknown",
        ),
    )
    op.add_column(
        "car_listings",
        sa.Column(
            "flooded_status",
            tristatestatus,
            nullable=False,
            server_default="unknown",
        ),
    )
    op.add_column(
        "car_listings",
        sa.Column(
            "maintenance_history_status",
            maintenancehistorystatus,
            nullable=False,
            server_default="unknown",
        ),
    )
    op.add_column("car_listings", sa.Column("salon_profile_id", sa.Integer(), nullable=True))
    op.add_column("car_listings", sa.Column("meta_title", sa.String(255), nullable=True))
    op.add_column("car_listings", sa.Column("meta_description", sa.String(500), nullable=True))
    op.add_column("car_listings", sa.Column("canonical_url", sa.String(500), nullable=True))
    op.add_column(
        "car_listings",
        sa.Column("view_count", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "car_listings",
        sa.Column("contact_count", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "car_listings",
        sa.Column("zalo_click_count", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "car_listings",
        sa.Column("phone_click_count", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "car_listings",
        sa.Column("favorite_count", sa.Integer(), nullable=False, server_default="0"),
    )

    op.create_foreign_key(
        "fk_car_listings_salon_profile_id",
        "car_listings",
        "seller_profiles",
        ["salon_profile_id"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index("ix_car_listings_origin", "car_listings", ["origin"])
    op.create_index("ix_car_listings_body_type", "car_listings", ["body_type"])
    op.create_index("ix_car_listings_district", "car_listings", ["district"])
    op.create_index("ix_car_listings_salon_profile_id", "car_listings", ["salon_profile_id"])


def downgrade() -> None:
    op.drop_index("ix_car_listings_salon_profile_id", table_name="car_listings")
    op.drop_index("ix_car_listings_district", table_name="car_listings")
    op.drop_index("ix_car_listings_body_type", table_name="car_listings")
    op.drop_index("ix_car_listings_origin", table_name="car_listings")
    op.drop_constraint("fk_car_listings_salon_profile_id", "car_listings", type_="foreignkey")

    for col in (
        "favorite_count",
        "phone_click_count",
        "zalo_click_count",
        "contact_count",
        "view_count",
        "canonical_url",
        "meta_description",
        "meta_title",
        "salon_profile_id",
        "maintenance_history_status",
        "flooded_status",
        "accident_history_status",
        "license_plate_area",
        "inspection_valid_until",
        "registration_status",
        "address_text",
        "district",
        "doors",
        "seats",
        "body_type",
        "origin",
        "trim",
    ):
        op.drop_column("car_listings", col)

    op.drop_column("seller_profiles", "zalo_phone")
    op.drop_column("seller_profiles", "seller_type")

    bind = op.get_bind()
    sellertype.drop(bind, checkfirst=True)
    registrationstatus.drop(bind, checkfirst=True)
    maintenancehistorystatus.drop(bind, checkfirst=True)
    tristatestatus.drop(bind, checkfirst=True)
    bodytype.drop(bind, checkfirst=True)
    carorigin.drop(bind, checkfirst=True)
