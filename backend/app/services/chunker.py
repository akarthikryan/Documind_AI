from dataclasses import dataclass

@dataclass
class TextChunk:
    text: str
    start: int
    end: int

def chunk_text(text: str, size: int = 700, overlap: int = 120) -> list[TextChunk]:
    cleaned = " ".join(text.split())
    if not cleaned:
        return []
    if size <= 0 or overlap < 0 or overlap >= size:
        raise ValueError("size must be positive and overlap must be between 0 and size")
    chunks = []
    start = 0
    while start < len(cleaned):
        end = min(start + size, len(cleaned))
        # Prefer a nearby sentence/word boundary without creating tiny chunks.
        if end < len(cleaned):
            boundary = max(cleaned.rfind(". ", start + size // 2, end),
                           cleaned.rfind(" ", start + size // 2, end))
            if boundary > start:
                end = boundary + 1
        part = cleaned[start:end].strip()
        if part:
            chunks.append(TextChunk(part, start, end))
        if end >= len(cleaned):
            break
        start = max(end - overlap, start + 1)
    return chunks
