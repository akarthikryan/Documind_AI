# DocuMind AI — RAG Document Assistant

DocuMind AI is a full-stack document question-answering application. Upload PDF/TXT files, index their content, and ask questions answered from retrieved passages with source references.

## Stack
- React + Vite + Tailwind CSS
- FastAPI + SQLAlchemy + SQLite
- ChromaDB persistent vector store
- Sentence Transformers (`all-MiniLM-L6-v2`) for local embeddings
- Ollama for local LLM inference
- Pytest + HTTPX
- Docker Compose

## Prerequisites
- Python 3.11+
- Node.js 20+
- Ollama installed and running
- Docker (optional)

Pull a model before starting:
```bash
ollama pull llama3.2
```
The default model is configurable with `OLLAMA_MODEL`.

## Run locally

### 1. Backend
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env   # Windows
# cp .env.example .env   # macOS/Linux
uvicorn app.main:app --reload --port 8000
```
On first run, Sentence Transformers downloads the embedding model. The API is at `http://localhost:8000`; interactive API docs are at `/docs`.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. Docker (optional)
```bash
docker compose up --build
```
The backend container expects Ollama at `http://host.docker.internal:11434`. Ensure Ollama is running on the host and the model has been pulled.

## RAG architecture

```text
PDF/TXT upload
     |
     v
Validation + text extraction (PyPDF / UTF-8)
     |
     v
Chunking (700 characters, 120 overlap)
     |
     v
Sentence Transformer embeddings
     |
     v
ChromaDB persistent collection
     |
User question -> query embedding -> top-k retrieval
     |
     v
Context assembly + grounded prompt
     |
     v
Ollama LLM -> answer + source references
```

## API overview
- `GET /api/health` — API and Ollama availability
- `POST /api/documents` — upload a PDF/TXT file
- `GET /api/documents` — list indexed documents
- `DELETE /api/documents/{document_id}` — delete a document and its vectors
- `POST /api/chat` — ask a question, optionally scoped to selected document IDs
- `GET /api/conversations` — list recent conversations
- `GET /api/conversations/{conversation_id}` — fetch conversation messages

## Design decisions and trade-offs
1. **RAG instead of fine-tuning:** document knowledge changes frequently; retrieval makes updates possible without retraining.
2. **Local embeddings:** Sentence Transformers avoids sending source documents to an embedding vendor. The first model download requires internet.
3. **ChromaDB:** lightweight persistent vector storage keeps the prototype easy to run. A managed vector service or PostgreSQL + pgvector is a reasonable production alternative.
4. **Ollama:** local inference avoids mandatory API costs and keeps data on the developer machine. Model quality and latency depend on available hardware.
5. **SQLite:** sufficient for a single-user local demo. PostgreSQL is a better production database.
6. **Chunking:** 700-character chunks with 120-character overlap are a starting point, not a universal optimum. Evaluate with representative documents and adjust by document structure/token count.
7. **Retrieval:** top-k semantic similarity is intentionally simple. Hybrid BM25 + vector search, metadata filters, reranking, and score thresholds are production improvements.

## Prompting, context and guardrails
- The system prompt instructs the model to use only supplied context and say when the answer is not present.
- Retrieved passages are labelled with source IDs and page numbers.
- Uploaded files are restricted by extension and size; filenames are normalized.
- The application never executes document content as code.
- Retrieval is scoped to selected documents when the client supplies document IDs.
- A production version should add malware scanning, authentication/authorization, rate limits, robust MIME inspection, prompt-injection testing, tenant isolation, and stricter output schemas.

## Quality, testing and observability
- Unit tests cover chunking and API behavior.
- Health endpoint exposes API and Ollama reachability.
- Production observability should capture request IDs, latency, model/version, retrieved chunk IDs, retrieval scores, token usage, errors, and user feedback while avoiding logging raw sensitive document text.
- Build a curated evaluation set with expected answers and source passages; track retrieval recall, groundedness, citation correctness, latency, and cost.

## Productionization plan
- Deploy frontend to a CDN and backend to AWS ECS/Fargate, GCP Cloud Run, Azure Container Apps, or Kubernetes.
- Replace SQLite with managed PostgreSQL; use pgvector or managed vector search.
- Store originals in S3/GCS/Azure Blob, not a container filesystem.
- Use a background queue (Celery/RQ + Redis, or cloud-native queues) for ingestion.
- Add authentication, RBAC, tenant isolation, encryption, secrets management, rate limiting, quotas, backups, and audit logs.
- Scale ingestion workers independently; use model serving or a managed LLM provider with retries, timeouts, and fallback behavior.
- Add CI checks, dependency scanning, container scanning, structured logs, metrics, tracing, and alerts.

## Engineering standards
- Separate API routes, schemas, persistence, and RAG services.
- Use environment-based configuration; do not commit secrets.
- Validate inputs and return useful HTTP errors.
- Keep business logic out of route handlers where practical.
- Add automated tests and reproducible setup instructions.
- This prototype intentionally skips user authentication, asynchronous ingestion, streaming responses, OCR for scanned PDFs, and multi-tenant access control to keep the core RAG path understandable.

## AI-assisted development disclosure — personalize before submission
The assignment explicitly asks for your own thoughts. Replace this section with an accurate account of your process:
- Which AI coding tools did you use?
- What did you ask them to generate or explain?
- Which suggestions did you reject or modify, and why?
- How did you verify generated code (tests, manual review, API checks)?
- What rules did you follow to avoid accepting unverified output?

## What I would improve next — personalize
Suggested next steps: OCR for scanned PDFs, DOCX/Markdown support, streaming chat, hybrid retrieval + reranking, evaluation dashboard, user accounts, background ingestion, and deployment automation. Prioritize based on your own time and observations.

## Before submitting
- [ ] Run backend tests and include the actual result.
- [ ] Test with at least two different documents and questions whose answers are present/absent.
- [ ] Add genuine screenshots of your running application.
- [ ] Replace the AI-assisted development and reflection sections with your own experience.
- [ ] Add your GitHub repository URL and any deployment URL.
