"""
Document Text & Metadata Extractor (PDF, DOCX, MD, TXT)
"""

import os
import io
import re
from typing import List, Dict, Any


class DocumentExtractor:
    @staticmethod
    def extract_text(file_path: str, file_type: str) -> List[Dict[str, Any]]:
        """
        Extracts textual content and structural metadata.
        Returns a list of segments with text, page_number, section.
        """
        ext = file_type.lower().replace(".", "")
        segments = []

        if ext == "pdf":
            try:
                import pypdf
                with open(file_path, "rb") as f:
                    reader = pypdf.PdfReader(f)
                    for i, page in enumerate(reader.pages):
                        txt = page.extract_text() or ""
                        txt = DocumentExtractor.clean_text(txt)
                        if txt:
                            segments.append({
                                "text": txt,
                                "page_number": i + 1,
                                "section": f"صفحه {i + 1}",
                            })
            except Exception as e:
                # Fallback simple reader
                segments.append({"text": f"Error parsing PDF: {str(e)}", "page_number": 1, "section": "Unknown"})

        elif ext in ["docx", "doc"]:
            try:
                import docx
                doc = docx.Document(file_path)
                current_section = "مقدمه"
                for para in doc.paragraphs:
                    text = para.text.strip()
                    if not text:
                        continue
                    if para.style.name.startswith("Heading"):
                        current_section = text
                    segments.append({
                        "text": DocumentExtractor.clean_text(text),
                        "page_number": 1,
                        "section": current_section,
                    })
            except Exception:
                # Fallback read raw text
                try:
                    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                        segments.append({"text": DocumentExtractor.clean_text(f.read()), "page_number": 1, "section": "متن"})
                except Exception:
                    pass

        elif ext in ["md", "markdown"]:
            try:
                with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                    content = f.read()
                # Split by markdown headers
                sections = re.split(r'(^#+\s+.*$)', content, flags=re.MULTILINE)
                curr_sec = "عمومی"
                for s in sections:
                    s_clean = s.strip()
                    if s_clean.startswith("#"):
                        curr_sec = s_clean.lstrip("#").strip()
                    elif s_clean:
                        segments.append({
                            "text": DocumentExtractor.clean_text(s_clean),
                            "page_number": 1,
                            "section": curr_sec,
                        })
            except Exception:
                pass

        else:  # txt or default
            try:
                with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                    content = f.read()
                segments.append({
                    "text": DocumentExtractor.clean_text(content),
                    "page_number": 1,
                    "section": "محتوا",
                })
            except Exception:
                pass

        return segments

    @staticmethod
    def clean_text(text: str) -> str:
        # Normalize Persian/Arabic characters and whitespace
        text = re.sub(r'[\r\n]+', '\n', text)
        text = re.sub(r'[ \t]+', ' ', text)
        # Persian normalization (optional character unifications)
        text = text.replace("ي", "ی").replace("ك", "ک")
        return text.strip()
