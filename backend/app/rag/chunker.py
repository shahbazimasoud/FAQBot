"""
Text Chunking Engine with Overlap and Metadata Preservation
"""

from typing import List, Dict, Any


class TextChunker:
    def __init__(self, chunk_size: int = 512, chunk_overlap: int = 64):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap

    def chunk_segments(self, segments: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Splits extracted segments into uniform token/character chunks
        preserving page numbers and section headers.
        """
        chunks = []
        chunk_idx = 0

        for seg in segments:
            text = seg.get("text", "")
            page_num = seg.get("page_number")
            section = seg.get("section", "")

            # If segment is within chunk size, keep it directly
            if len(text) <= self.chunk_size:
                if text.strip():
                    chunks.append({
                        "chunk_index": chunk_idx,
                        "text": text.strip(),
                        "page_number": page_num,
                        "section": section,
                    })
                    chunk_idx += 1
                continue

            # Sliding window chunking
            start = 0
            while start < len(text):
                end = start + self.chunk_size
                # Try to break on sentence/newline boundary
                if end < len(text):
                    boundary = text.rfind("\n", start + self.chunk_size // 2, end)
                    if boundary == -1:
                        boundary = text.rfind(". ", start + self.chunk_size // 2, end)
                    if boundary != -1:
                        end = boundary + 1

                chunk_text = text[start:end].strip()
                if chunk_text:
                    chunks.append({
                        "chunk_index": chunk_idx,
                        "text": chunk_text,
                        "page_number": page_num,
                        "section": section,
                    })
                    chunk_idx += 1

                if end >= len(text):
                    break
                start = end - self.chunk_overlap

        return chunks
