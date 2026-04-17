"""
RAG Engine: PDF ingestion, FAISS vector store, LM Studio chat.
Uses sentence-transformers for local embeddings (no API key needed).
LM Studio must be running with its local server enabled (default: localhost:1234).
"""

import io
import os
import json
import re
import httpx
import asyncio
from typing import AsyncGenerator

try:
    import fitz  # PyMuPDF
    PYMUPDF_AVAILABLE = True
except ImportError:
    PYMUPDF_AVAILABLE = False

try:
    import faiss
    import numpy as np
    from sentence_transformers import SentenceTransformer
    FAISS_AVAILABLE = True
except ImportError:
    FAISS_AVAILABLE = False

LM_STUDIO_BASE = os.getenv("LM_STUDIO_BASE_URL", "http://localhost:1234/v1")
# LM Studio model identifier — must match what is loaded in LM Studio.
# Leave as "local-model" to let LM Studio use whichever model is currently loaded.
LM_STUDIO_MODEL = os.getenv("LM_STUDIO_MODEL", "local-model")
CHUNK_SIZE = 600       # characters per chunk
CHUNK_OVERLAP = 80     # overlap between chunks
TOP_K = 4              # number of context chunks to retrieve


class RAGEngine:
    def __init__(self):
        self.index = None
        self.chunks: list[str] = []
        self.chunk_sources: list[str] = []
        self.doc_name: str = ""
        self.doc_count: int = 0
        self.chunk_count: int = 0
        self.embedder = None
        self._init_embedder()

    def _init_embedder(self):
        if FAISS_AVAILABLE:
            try:
                print("⚙️  Loading sentence-transformers model...")
                self.embedder = SentenceTransformer("all-MiniLM-L6-v2")
                print("✅ Embedder ready.")
            except Exception as e:
                print(f"⚠️  Embedder load failed: {e}")
                self.embedder = None

    def _extract_text(self, pdf_bytes: bytes) -> str:
        if not PYMUPDF_AVAILABLE:
            raise RuntimeError("PyMuPDF not installed. Run: pip install pymupdf")
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        text_parts = []
        for page_num, page in enumerate(doc):
            text = page.get_text("text")
            if text.strip():
                text_parts.append(f"[Page {page_num + 1}]\n{text}")
        doc.close()
        return "\n\n".join(text_parts)

    def _chunk_text(self, text: str, doc_name: str) -> tuple[list[str], list[str]]:
        """Split text into overlapping chunks."""
        # Clean up excessive whitespace
        text = re.sub(r'\n{3,}', '\n\n', text)
        text = re.sub(r' {2,}', ' ', text)

        chunks = []
        sources = []
        start = 0
        while start < len(text):
            end = min(start + CHUNK_SIZE, len(text))
            chunk = text[start:end].strip()
            if len(chunk) > 50:  # skip tiny chunks
                chunks.append(chunk)
                sources.append(doc_name)
            start += CHUNK_SIZE - CHUNK_OVERLAP
        return chunks, sources

    def ingest_pdf(self, pdf_bytes: bytes, filename: str) -> dict:
        """Ingest a PDF into the FAISS index."""
        if not FAISS_AVAILABLE:
            raise RuntimeError("FAISS not installed. Run: pip install faiss-cpu sentence-transformers")
        if not self.embedder:
            raise RuntimeError("Embedder not initialized.")

        # Extract text
        text = self._extract_text(pdf_bytes)
        if not text.strip():
            raise ValueError("Could not extract any text from the PDF.")

        # Chunk
        new_chunks, new_sources = self._chunk_text(text, filename)
        if not new_chunks:
            raise ValueError("PDF produced no usable text chunks.")

        # Embed
        print(f"⚙️  Embedding {len(new_chunks)} chunks from '{filename}'...")
        embeddings = self.embedder.encode(new_chunks, show_progress_bar=False)
        embeddings = np.array(embeddings).astype("float32")

        # Build / update FAISS index
        dim = embeddings.shape[1]
        if self.index is None:
            self.index = faiss.IndexFlatL2(dim)

        self.index.add(embeddings)
        self.chunks.extend(new_chunks)
        self.chunk_sources.extend(new_sources)
        self.doc_name = filename
        self.doc_count += 1
        self.chunk_count += len(new_chunks)

        print(f"✅ Ingested '{filename}': {len(new_chunks)} chunks, total {self.chunk_count}")
        return {
            "filename": filename,
            "chunks_added": len(new_chunks),
            "total_chunks": self.chunk_count,
            "total_docs": self.doc_count,
            "text_preview": text[:200] + "..." if len(text) > 200 else text,
        }

    def _retrieve(self, query: str, top_k: int = TOP_K) -> list[str]:
        """Retrieve top-k relevant chunks for a query."""
        if not self.index or not self.chunks:
            return []
        query_emb = self.embedder.encode([query]).astype("float32")
        distances, indices = self.index.search(query_emb, min(top_k, len(self.chunks)))
        return [self.chunks[i] for i in indices[0] if i < len(self.chunks)]

    def build_system_prompt(
        self,
        weather_prefix: str,
        tone_description: str,
        answer_instruction: str,
        doc_name: str,
    ) -> str:
        return (
            f"{weather_prefix}\n\n"
            f"Your communication style is {tone_description}. "
            f"{answer_instruction}\n\n"
            f"You are answering questions about the document: '{doc_name}'. "
            f"Use ONLY the provided context to answer. If the context doesn't contain "
            f"the answer, say so clearly. Always cite which part of the document supports your answer."
        )

    async def chat_stream(
        self,
        question: str,
        weather_prefix: str,
        tone_description: str,
        answer_instruction: str,
        temperature: float = 0.5,
    ) -> AsyncGenerator[str, None]:
        """Stream a response from LM Studio using RAG context (OpenAI-compatible API)."""
        if not self.chunks:
            yield "⚠️ No document loaded. Please upload a PDF first."
            return

        # Retrieve context
        context_chunks = self._retrieve(question)
        context = "\n\n---\n\n".join(context_chunks)

        system_prompt = self.build_system_prompt(
            weather_prefix, tone_description, answer_instruction, self.doc_name
        )

        messages = [
            {"role": "system", "content": system_prompt},
            {
                "role": "user",
                "content": f"Context from the document:\n\n{context}\n\n---\n\nQuestion: {question}",
            },
        ]

        # OpenAI-compatible payload (LM Studio format)
        payload = {
            "model": LM_STUDIO_MODEL,
            "messages": messages,
            "stream": True,
            "temperature": temperature,
            "max_tokens": 1024,
        }

        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                async with client.stream(
                    "POST",
                    f"{LM_STUDIO_BASE}/chat/completions",
                    json=payload,
                    headers={"Content-Type": "application/json"},
                ) as response:
                    response.raise_for_status()
                    async for line in response.aiter_lines():
                        # OpenAI SSE format: lines start with "data: "
                        if not line.startswith("data: "):
                            continue
                        payload_str = line[6:].strip()
                        if payload_str == "[DONE]":
                            break
                        try:
                            data = json.loads(payload_str)
                            token = (
                                data.get("choices", [{}])[0]
                                .get("delta", {})
                                .get("content", "")
                            )
                            if token:
                                yield token
                        except (json.JSONDecodeError, IndexError):
                            continue
        except httpx.ConnectError:
            yield (
                "❌ Cannot connect to LM Studio. Make sure LM Studio is open and the "
                "local server is running (default port 1234). "
                "Go to LM Studio → Local Server → Start Server."
            )
        except httpx.HTTPStatusError as e:
            yield f"❌ LM Studio API error: {e.response.status_code} — {e.response.text}"
        except Exception as e:
            yield f"❌ Unexpected error: {str(e)}"

    async def check_lm_studio(self) -> dict:
        """Check if LM Studio local server is running and list loaded models."""
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(f"{LM_STUDIO_BASE}/models")
                resp.raise_for_status()
                data = resp.json()
                models = [m["id"] for m in data.get("data", [])]
                return {"available": True, "models": models}
        except Exception as e:
            return {"available": False, "error": str(e), "models": []}

    def get_status(self) -> dict:
        return {
            "doc_loaded": self.doc_count > 0,
            "doc_name": self.doc_name,
            "doc_count": self.doc_count,
            "chunk_count": self.chunk_count,
            "faiss_available": FAISS_AVAILABLE,
            "pymupdf_available": PYMUPDF_AVAILABLE,
            "embedder_ready": self.embedder is not None,
            "lm_studio_base": LM_STUDIO_BASE,
            "lm_studio_model": LM_STUDIO_MODEL,
        }

    def reset(self):
        self.index = None
        self.chunks = []
        self.chunk_sources = []
        self.doc_name = ""
        self.doc_count = 0
        self.chunk_count = 0


# Singleton instance
rag_engine = RAGEngine()
