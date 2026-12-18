from pathlib import Path
from pypdf import PdfReader
from app.services.chunker import chunk_text
from app.services.vector_store import add_chunks
from app.config import settings

def extract_file(path: Path, extension: str) -> list[tuple[str, int]]:
    if extension == ".pdf":
        reader = PdfReader(str(path))
        pages = []
        for number, page in enumerate(reader.pages, start=1):
            pages.append((page.extract_text() or "", number))
        return pages
    if extension == ".txt":
        return [(path.read_text(encoding="utf-8", errors="replace"), 1)]
    raise ValueError("Only PDF and TXT files are supported")

def ingest_document(document_id: int, filename: str, path: Path, extension: str) -> int:
    page_texts = extract_file(path, extension)
    chunks, pages = [], []
    for text, page_number in page_texts:
        for chunk in chunk_text(text, settings.chunk_size, settings.chunk_overlap):
            chunks.append(chunk)
            pages.append(page_number)
    if not chunks:
        raise ValueError("No extractable text found. Scanned PDFs need OCR and are not supported yet.")
    add_chunks(document_id, filename, chunks, pages)
    return len(chunks)
