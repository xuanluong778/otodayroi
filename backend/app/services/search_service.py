import logging



import meilisearch



from app.config import settings

from app.models import CarListing

from app.models.enums import ListingSort, Transmission

from app.schemas import ListingSearchParams

from app.services.promotion_helpers import is_featured_active, promotion_priority

from app.services.search_helpers import AUTO_TRANSMISSIONS



logger = logging.getLogger(__name__)



FILTERABLE_ATTRIBUTES = [

    "brand_id",

    "model_id",

    "year",

    "price",

    "mileage",

    "province",

    "district",

    "condition",

    "transmission",

    "fuel_type",

    "origin",

    "body_type",

    "seats",

    "accident_history_status",

    "flooded_status",

    "seller_type",

    "promotion_priority",

    "is_featured",

]



SORTABLE_ATTRIBUTES = [

    "price",

    "year",

    "mileage",

    "published_at",

    "created_at",

    "promotion_priority",

    "boosted_at",

    "view_count",

    "favorite_count",

]





def _meili_sort(sort: ListingSort) -> list[str]:

    if sort == ListingSort.price_asc:

        return ["price:asc"]

    if sort == ListingSort.price_desc:

        return ["price:desc"]

    if sort == ListingSort.year_desc:

        return ["year:desc"]

    if sort == ListingSort.mileage_asc:

        return ["mileage:asc"]

    if sort == ListingSort.newest:

        return ["published_at:desc"]

    return ["promotion_priority:desc", "boosted_at:desc", "published_at:desc"]





class SearchService:

    def __init__(self) -> None:

        self.client = meilisearch.Client(settings.meilisearch_url, settings.meilisearch_api_key)

        self.index_name = settings.meilisearch_index

        self._ensure_index()



    def _ensure_index(self) -> None:

        try:

            index = self.client.index(self.index_name)

            index.update_filterable_attributes(FILTERABLE_ATTRIBUTES)

            index.update_sortable_attributes(SORTABLE_ATTRIBUTES)

        except Exception as e:

            logger.warning("Meilisearch index setup failed: %s", e)



    def listing_to_document(self, listing: CarListing, seller_tier_priority: int = 0) -> dict:

        primary_image = next((img.url for img in listing.images if img.is_primary), None)

        if not primary_image and listing.images:

            primary_image = listing.images[0].url



        priority = promotion_priority(listing, seller_tier_priority=seller_tier_priority)

        featured = is_featured_active(listing)

        boosted_ts = int(listing.boosted_at.timestamp()) if listing.boosted_at else 0

        profile = listing.seller.seller_profile if listing.seller else None

        seller_type = profile.seller_type.value if profile else "individual"



        return {

            "id": listing.id,

            "slug": listing.slug,

            "title": listing.title,

            "description": listing.description or "",

            "meta_title": listing.meta_title or "",

            "meta_description": listing.meta_description or "",

            "brand_id": listing.brand_id,

            "brand_name": listing.brand.name if listing.brand else "",

            "model_id": listing.model_id,

            "model_name": listing.model.name if listing.model else "",

            "trim": listing.trim or "",

            "year": listing.year,

            "price": listing.price,

            "mileage": listing.mileage,

            "condition": listing.condition.value,

            "origin": listing.origin.value if listing.origin else None,

            "body_type": listing.body_type.value if listing.body_type else None,

            "seats": listing.seats,

            "doors": listing.doors,

            "transmission": listing.transmission.value,

            "fuel_type": listing.fuel_type.value,

            "province": listing.province,

            "district": listing.district or "",

            "color": listing.color,

            "accident_history_status": listing.accident_history_status.value,

            "flooded_status": listing.flooded_status.value,

            "maintenance_history_status": listing.maintenance_history_status.value,

            "seller_type": seller_type,

            "salon_profile_id": listing.salon_profile_id,

            "primary_image": primary_image,

            "published_at": listing.published_at.isoformat() if listing.published_at else None,

            "created_at": listing.created_at.isoformat() if listing.created_at else None,

            "updated_at": listing.updated_at.isoformat() if listing.updated_at else None,

            "promotion_priority": priority,

            "is_featured": featured,

            "boosted_at": boosted_ts,

            "featured_until": listing.featured_until.isoformat() if listing.featured_until else None,

            "boost_until": listing.boost_until.isoformat() if listing.boost_until else None,

            "view_count": listing.view_count,

            "favorite_count": listing.favorite_count,

        }



    def index_listing(self, listing: CarListing, db=None) -> None:

        try:
            seller_tier = 0
            if db is not None:
                from app.services.quota_service import quota_service

                seller_tier = quota_service.get_promotion_priority_level(db, listing.seller_id)

            doc = self.listing_to_document(listing, seller_tier_priority=seller_tier)

            self.client.index(self.index_name).add_documents([doc])

        except Exception as e:

            logger.error("Failed to index listing %s: %s", listing.id, e)



    def remove_listing(self, listing_id: int) -> None:

        try:

            self.client.index(self.index_name).delete_document(listing_id)

        except Exception as e:

            logger.error("Failed to remove listing %s from index: %s", listing_id, e)



    def _build_filters(self, params: ListingSearchParams) -> list[str]:

        filters: list[str] = []



        if params.brand_id:

            filters.append(f"brand_id = {params.brand_id}")

        if params.model_id:

            filters.append(f"model_id = {params.model_id}")

        if params.year_min:

            filters.append(f"year >= {params.year_min}")

        if params.year_max:

            filters.append(f"year <= {params.year_max}")

        if params.price_min:

            filters.append(f"price >= {params.price_min}")

        if params.price_max:

            filters.append(f"price <= {params.price_max}")

        if params.mileage_min is not None:

            filters.append(f"mileage >= {params.mileage_min}")

        if params.mileage_max is not None:

            filters.append(f"mileage <= {params.mileage_max}")

        if params.province:

            filters.append(f'province = "{params.province}"')

        if params.district:

            filters.append(f'district = "{params.district}"')

        if params.condition:

            filters.append(f'condition = "{params.condition.value}"')

        if params.transmission:

            if params.transmission == Transmission.automatic:

                auto_vals = " OR ".join(f'transmission = "{t.value}"' for t in AUTO_TRANSMISSIONS)

                filters.append(f"({auto_vals})")

            else:

                filters.append(f'transmission = "{params.transmission.value}"')

        if params.fuel_type:

            filters.append(f'fuel_type = "{params.fuel_type.value}"')

        if params.origin:

            filters.append(f'origin = "{params.origin.value}"')

        if params.body_type:

            filters.append(f'body_type = "{params.body_type.value}"')

        if params.seats_min:

            filters.append(f"seats >= {params.seats_min}")

        if params.accident_history_status:

            filters.append(f'accident_history_status = "{params.accident_history_status.value}"')

        if params.flooded_status:

            filters.append(f'flooded_status = "{params.flooded_status.value}"')

        if params.seller_type:

            filters.append(f'seller_type = "{params.seller_type.value}"')

        if params.featured_only:

            filters.append("is_featured = true")

        if params.verified_only:

            filters.append('accident_history_status = "no" AND flooded_status = "no"')



        return filters



    def search(self, params: ListingSearchParams) -> tuple[list[dict], int]:

        filters = self._build_filters(params)

        search_params: dict = {

            "limit": params.limit,

            "offset": (params.page - 1) * params.limit,

            "sort": _meili_sort(params.sort),

        }

        if filters:

            search_params["filter"] = " AND ".join(filters)



        try:

            result = self.client.index(self.index_name).search(params.q or "", search_params)

            hits = result.get("hits", [])

            total = result.get("estimatedTotalHits", len(hits))

            return hits, total

        except Exception as e:

            logger.error("Meilisearch search failed: %s", e)

            return [], 0





search_service = SearchService()

