from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import Base, engine
from app.routers import documents, chat

Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
Path(settings.chroma_path).mkdir(parents=True, exist_ok=True)
Base.metadata.create_all(bind=engine)

app = FastAPI(title=settings.app_name, version="1.0.0",
              description="A local-first RAG document assistant.")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"],
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
app.include_router(documents.router)
app.include_router(chat.router)

@app.get("/api/health")
def health():
    import requests
    try:
        response = requests.get(f"{settings.ollama_base_url.rstrip('/')}/api/tags", timeout=3)
        ollama_status = "online" if response.ok else "unavailable"
    except requests.RequestException:
        ollama_status = "offline"
    return {"status": "ok", "ollama": ollama_status, "model": settings.ollama_model}
