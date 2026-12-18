
import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Conversation, Message, Document
from app.schemas import ChatRequest
from app.config import settings
from app.services.vector_store import search_chunks
from app.services.llm import generate_answer


router = APIRouter(prefix="/api", tags=["chat"])


@router.post("/chat")
def chat(payload: ChatRequest, db: Session = Depends(get_db)):

    ids = payload.document_ids

    # Validate selected documents
    if ids is not None:
        existing = {
            row[0]
            for row in db.query(Document.id)
            .filter(Document.id.in_(ids))
            .all()
        }

        if existing != set(ids):
            raise HTTPException(
                status_code=404,
                detail="One or more selected documents do not exist."
            )

    # Retrieve existing conversation
    conversation = None

    if payload.conversation_id is not None:
        conversation = db.get(Conversation, payload.conversation_id)

        if conversation is None:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found."
            )

    # Retrieve document context
    try:
        hits = search_chunks(payload.question, ids, settings.top_k)
        answer = generate_answer(payload.question, hits)

    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="An error occurred while processing your question."
        )

    # Prepare sources
    sources = []

    for index, hit in enumerate(hits, start=1):
        meta = hit["metadata"]

        sources.append({
            "document_id": meta["document_id"],
            "filename": meta["filename"],
            "page": meta.get("page"),
            "excerpt": hit["text"][:350],
            "distance": round(float(hit["distance"]), 4),
            "label": f"Source {index}"
        })

    try:
        # Create a new conversation only after AI succeeds
        if conversation is None:
            conversation = Conversation(
                title=payload.question[:70]
            )
            db.add(conversation)
            db.flush()

        # Save messages
        db.add(
            Message(
                conversation_id=conversation.id,
                role="user",
                content=payload.question
            )
        )

        db.add(
            Message(
                conversation_id=conversation.id,
                role="assistant",
                content=answer,
                sources_json=json.dumps(sources)
            )
        )

        db.commit()
        db.refresh(conversation)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to save conversation."
        )

    return {
        "conversation_id": conversation.id,
        "answer": answer,
        "sources": sources
    }


@router.get("/conversations")
def conversations(db: Session = Depends(get_db)):

    rows = (
        db.query(Conversation)
        .order_by(Conversation.created_at.desc())
        .limit(30)
        .all()
    )

    return [
        {
            "id": c.id,
            "title": c.title,
            "created_at": c.created_at.isoformat()
        }
        for c in rows
    ]


@router.get("/conversations/{conversation_id}")
def conversation_detail(
    conversation_id: int,
    db: Session = Depends(get_db)
):

    row = db.get(Conversation, conversation_id)

    if not row:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found."
        )

    messages = []

    for m in row.messages:
        messages.append({
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "sources": json.loads(m.sources_json or "[]"),
            "created_at": m.created_at.isoformat()
        })

    return {
        "id": row.id,
        "title": row.title,
        "messages": messages
    }
