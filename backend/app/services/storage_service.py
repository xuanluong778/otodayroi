import logging
import uuid
from typing import BinaryIO

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

from app.config import settings

logger = logging.getLogger(__name__)


class StorageService:
    def __init__(self) -> None:
        self._client = None
        if settings.s3_access_key_id and settings.s3_secret_access_key:
            self._client = boto3.client(
                "s3",
                endpoint_url=settings.s3_endpoint_url or None,
                aws_access_key_id=settings.s3_access_key_id,
                aws_secret_access_key=settings.s3_secret_access_key,
                config=Config(signature_version="s3v4"),
            )

    @property
    def is_configured(self) -> bool:
        return self._client is not None

    def upload_image(
        self,
        file: BinaryIO,
        filename: str,
        content_type: str,
        listing_id: int,
    ) -> tuple[str, str]:
        ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "jpg"
        storage_key = f"listings/{listing_id}/{uuid.uuid4().hex}.{ext}"

        if not self._client:
            public_url = f"/uploads/{storage_key}"
            logger.warning("S3 not configured, using placeholder URL: %s", public_url)
            return storage_key, public_url

        self._client.upload_fileobj(
            file,
            settings.s3_bucket_name,
            storage_key,
            ExtraArgs={"ContentType": content_type},
        )

        if settings.s3_public_url:
            public_url = f"{settings.s3_public_url.rstrip('/')}/{storage_key}"
        else:
            public_url = f"{settings.s3_endpoint_url}/{settings.s3_bucket_name}/{storage_key}"

        return storage_key, public_url

    def upload_salon_asset(
        self,
        file: BinaryIO,
        filename: str,
        content_type: str,
        salon_id: int,
        asset: str,
    ) -> tuple[str, str]:
        ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "jpg"
        storage_key = f"salons/{salon_id}/{asset}.{ext}"

        if not self._client:
            public_url = f"/uploads/{storage_key}"
            logger.warning("S3 not configured, using placeholder URL: %s", public_url)
            return storage_key, public_url

        self._client.upload_fileobj(
            file,
            settings.s3_bucket_name,
            storage_key,
            ExtraArgs={"ContentType": content_type},
        )

        if settings.s3_public_url:
            public_url = f"{settings.s3_public_url.rstrip('/')}/{storage_key}"
        else:
            public_url = f"{settings.s3_endpoint_url}/{settings.s3_bucket_name}/{storage_key}"

        return storage_key, public_url

    def delete_image(self, storage_key: str) -> None:
        if not self._client:
            return
        try:
            self._client.delete_object(Bucket=settings.s3_bucket_name, Key=storage_key)
        except ClientError as e:
            logger.warning("Failed to delete image %s: %s", storage_key, e)


storage_service = StorageService()
