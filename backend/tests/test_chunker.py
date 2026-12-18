from app.services.chunker import chunk_text

def test_empty_text():
    assert chunk_text("   ") == []

def test_chunks_cover_text_with_overlap():
    text = "word " * 500
    chunks = chunk_text(text, size=100, overlap=20)
    assert len(chunks) > 1
    assert all(c.text for c in chunks)
    assert chunks[0].start == 0

def test_invalid_overlap():
    import pytest
    with pytest.raises(ValueError):
        chunk_text("hello", size=10, overlap=10)
