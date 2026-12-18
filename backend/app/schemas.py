from pydantic import BaseModel, Field
from typing import Optional

class DocumentOut(BaseModel):
    id: int
    filename: str
    file_type: str
    chunk_count: int
    created_at: str

class ChatRequest(BaseModel):
    question: str = Field(min_length=2, max_length=4000)
    conversation_id: Optional[int] = None
    document_ids: Optional[list[int]] = None

class SourceOut(BaseModel):
    document_id: int
    filename: str
    page: Optional[int] = None
    excerpt: str
    distance: Optional[float] = None

class ChatResponse(BaseModel):
    conversation_id: int
    answer: str
    sources: list[SourceOut]
