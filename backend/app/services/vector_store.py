import chromadb
from sentence_transformers import SentenceTransformer
from app.config import settings

_client = None
_collection = None
_embedder = None

def resources():
    global _client, _collection, _embedder
    if _client is None:
        _client = chromadb.PersistentClient(path=settings.chroma_path)
        _collection = _client.get_or_create_collection(
            name="documind_chunks",
            metadata={"hnsw:space": "cosine"}
        )
        _embedder = SentenceTransformer(settings.embedding_model)
    return _collection, _embedder

def add_chunks(document_id: int, filename: str, chunks: list, pages: list[int]):
    collection, model = resources()
    texts = [c.text for c in chunks]
    if not texts:
        return
    embeddings = model.encode(texts, normalize_embeddings=True).tolist()
    ids = [f"doc-{document_id}-chunk-{i}" for i in range(len(chunks))]
    metadatas = [{"document_id": document_id, "filename": filename,
                  "page": pages[i], "start": chunks[i].start, "end": chunks[i].end}
                 for i in range(len(chunks))]
    collection.add(ids=ids, documents=texts, embeddings=embeddings, metadatas=metadatas)

def delete_document(document_id: int):
    collection, _ = resources()
    collection.delete(where={"document_id": document_id})

def search_chunks(question: str, document_ids: list[int] | None, top_k: int):
    collection, model = resources()
    if collection.count() == 0:
        return []
    query_embedding = model.encode([question], normalize_embeddings=True).tolist()
    where = {"document_id": {"$in": document_ids}} if document_ids else None
    result = collection.query(query_embeddings=query_embedding, n_results=min(top_k, collection.count()),
                              where=where, include=["documents", "metadatas", "distances"])
    hits = []
    for i, text in enumerate(result["documents"][0]):
        hits.append({"text": text, "metadata": result["metadatas"][0][i],
                     "distance": result["distances"][0][i]})
    return hits
