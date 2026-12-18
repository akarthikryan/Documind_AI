from pathlib import Path
from uuid import uuid4
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db
from app.models import Document
from app.services.ingestion import ingest_document
from app.services.vector_store import delete_document

router = APIRouter(prefix="/api/documents", tags=["documents"])
ALLOWED = {".pdf", ".txt"}

@router.post("", status_code=201)
async def upload_document(file: UploadFile = File(...), db: Session = Depends(get_db)):
    original_name = Path(file.filename or "upload").name
    extension = Path(original_name).suffix.lower()
    if extension not in ALLOWED:
        raise HTTPException(400, "Unsupported file type. Upload PDF or TXT.")
    content = await file.read()
    if not content:
        raise HTTPException(400, "The uploaded file is empty.")
    if len(content) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(413, f"File exceeds {settings.max_upload_mb} MB limit.")
    upload_dir = Path(settings.upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid4().hex}{extension}"
    path = upload_dir / stored_name
    path.write_bytes(content)
    doc = Document(filename=original_name, stored_name=stored_name, file_type=extension[1:])
    db.add(doc)
    db.commit()
    db.refresh(doc)
    try:
        count = ingest_document(doc.id, original_name, path, extension)
        doc.chunk_count = count
        db.commit()
        db.refresh(doc)
    except Exception as exc:
        db.delete(doc)
        db.commit()
        path.unlink(missing_ok=True)
        raise HTTPException(422, str(exc))
    return {"id": doc.id, "filename": doc.filename, "file_type": doc.file_type,
            "chunk_count": doc.chunk_count, "created_at": doc.created_at.isoformat()}

@router.get("")
def list_documents(db: Session = Depends(get_db)):
    docs = db.query(Document).order_by(Document.created_at.desc()).all()
    return [{"id": d.id, "filename": d.filename, "file_type": d.file_type,
             "chunk_count": d.chunk_count, "created_at": d.created_at.isoformat()} for d in docs]

@router.delete("/{document_id}", status_code=204)
def remove_document(document_id: int, db: Session = Depends(get_db)):
    doc = db.get(Document, document_id)
    if not doc:
        raise HTTPException(404, "Document not found.")
    try:
        delete_document(doc.id)
    except Exception:
        pass
    (Path(settings.upload_dir) / doc.stored_name).unlink(missing_ok=True)
    db.delete(doc)
    db.commit()
