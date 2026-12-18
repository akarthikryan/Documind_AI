from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_name: str = "DocuMind AI"
    database_url: str = "sqlite:///./documind.db"
    chroma_path: str = "./storage/chroma"
    upload_dir: str = "./storage/uploads"
    max_upload_mb: int = 15
    chunk_size: int = 700
    chunk_overlap: int = 120
    top_k: int = 5
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.2"
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
