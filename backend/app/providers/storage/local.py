"""
Storage Provider Abstract Base & Local Filesystem Implementation
"""

import os
import shutil
import aiofiles
from abc import ABC, abstractmethod
from typing import BinaryIO, Optional
from app.config import settings


class StorageProvider(ABC):
    @abstractmethod
    async def save_file(self, filename: str, content: bytes) -> str:
        """Saves file and returns persistent path or URI"""
        pass

    @abstractmethod
    async def read_file(self, file_path: str) -> bytes:
        """Reads file bytes"""
        pass

    @abstractmethod
    async def delete_file(self, file_path: str) -> bool:
        """Deletes file"""
        pass

    @abstractmethod
    def exists(self, file_path: str) -> bool:
        """Check file existence"""
        pass


class LocalStorageProvider(StorageProvider):
    def __init__(self, base_path: Optional[str] = None):
        self.base_path = base_path or settings.STORAGE_PATH
        os.makedirs(self.base_path, exist_ok=True)

    async def save_file(self, filename: str, content: bytes) -> str:
        safe_filename = os.path.basename(filename)
        dest_path = os.path.join(self.base_path, safe_filename)
        async with aiofiles.open(dest_path, "wb") as f:
            await f.write(content)
        return dest_path

    async def read_file(self, file_path: str) -> bytes:
        async with aiofiles.open(file_path, "rb") as f:
            return await f.read()

    async def delete_file(self, file_path: str) -> bool:
        if os.path.exists(file_path):
            os.remove(file_path)
            return True
        return False

    def exists(self, file_path: str) -> bool:
        return os.path.exists(file_path)


storage_provider = LocalStorageProvider()
