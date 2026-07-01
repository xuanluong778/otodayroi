"""Standardized package feature schema (JSONB on listing_packages.features)."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class PackageFeatures(BaseModel):
    """Entitlements encoded in listing_packages.features."""

    tier: str | None = None
    kind: str | None = None
    max_active_listings: int = 2
    max_images_per_listing: int = 8
    monthly_boost_credits: int = 0
    can_use_lead_crm: bool = False
    can_create_salon_page: bool = False
    can_show_verified_badge: bool = False
    promotion_priority_level: int = 0
    boost_days: int | None = None
    featured_days: int | None = None
    home_pin_days: int | None = None
    has_basic_stats: bool = False
    has_advanced_lead_reports: bool = False

    @classmethod
    def from_dict(cls, data: dict[str, Any] | None) -> PackageFeatures:
        if not data:
            return cls()
        known = {k: v for k, v in data.items() if k in cls.model_fields}
        return cls(**known)

    def to_dict(self) -> dict[str, Any]:
        return self.model_dump(exclude_none=True)


FREE_TIER_FEATURES = PackageFeatures(
    tier="free",
    kind="subscription",
    max_active_listings=2,
    max_images_per_listing=8,
    monthly_boost_credits=0,
    can_use_lead_crm=False,
    can_create_salon_page=False,
    can_show_verified_badge=False,
    promotion_priority_level=0,
    has_basic_stats=False,
    has_advanced_lead_reports=False,
)

TIER_PRESETS: dict[str, PackageFeatures] = {
    "free": FREE_TIER_FEATURES,
    "basic_seller": PackageFeatures(
        tier="basic_seller",
        kind="subscription",
        max_active_listings=10,
        max_images_per_listing=12,
        monthly_boost_credits=0,
        can_use_lead_crm=False,
        can_create_salon_page=False,
        can_show_verified_badge=False,
        promotion_priority_level=0,
        has_basic_stats=True,
        has_advanced_lead_reports=False,
    ),
    "salon_pro": PackageFeatures(
        tier="salon_pro",
        kind="subscription",
        max_active_listings=30,
        max_images_per_listing=15,
        monthly_boost_credits=2,
        can_use_lead_crm=True,
        can_create_salon_page=True,
        can_show_verified_badge=False,
        promotion_priority_level=1,
        has_basic_stats=True,
        has_advanced_lead_reports=False,
    ),
    "salon_vip": PackageFeatures(
        tier="salon_vip",
        kind="subscription",
        max_active_listings=60,
        max_images_per_listing=20,
        monthly_boost_credits=5,
        can_use_lead_crm=True,
        can_create_salon_page=True,
        can_show_verified_badge=True,
        promotion_priority_level=2,
        has_basic_stats=True,
        has_advanced_lead_reports=True,
    ),
}


def merge_package_features(package_features: dict[str, Any] | None) -> PackageFeatures:
    """Resolve features from package JSONB, falling back to tier preset then free tier."""
    parsed = PackageFeatures.from_dict(package_features)
    tier = parsed.tier
    if tier and tier in TIER_PRESETS:
        preset = TIER_PRESETS[tier]
        merged = preset.model_dump()
        merged.update({k: v for k, v in parsed.model_dump(exclude_none=True).items() if v is not None})
        return PackageFeatures(**merged)
    if package_features and package_features.get("kind") in ("boost", "featured", "home_pin", "per_listing"):
        return parsed
    return FREE_TIER_FEATURES
