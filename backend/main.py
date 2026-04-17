"""
RainDrop RAG — FastAPI Backend
Weather-synced local PDF chatbot with Butterfly Effect mutations.
Uses LM Studio (OpenAI-compatible local server) as the language model backend.
"""

import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, File, UploadFile, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

from weather import fetch_weather, get_mock_weather, MOOD_CONFIG
from butterfly import get_butterfly_changes
from rag import rag_engine

# ─── Config ────────────────────────────────────────────────────────────────────
WEATHER_API_KEY = os.getenv("OPENWEATHER_API_KEY")
DEFAULT_CITY = os.getenv("DEFAULT_CITY", "Mumbai")


# ─── App Lifecycle ──────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    print("🌧️  RainDrop RAG starting up...")
    lm_status = await rag_engine.check_lm_studio()
    if lm_status["available"]:
        print(f"✅ LM Studio connected. Models: {lm_status['models']}")
    else:
        print(f"⚠️  LM Studio not reachable: {lm_status.get('error')}")
        print("   → Open LM Studio → Local Server tab → click \"Start Server\"")
    yield
    print("👋 RainDrop RAG shutting down.")


app = FastAPI(
    title="RainDrop RAG API",
    description="Weather-synced local PDF chatbot with Butterfly Effect",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Models ─────────────────────────────────────────────────────────────────────
class ChatRequest(BaseModel):
    question: str
    weather_mood: str = "cloudy"
    tone_description: str = "balanced and neutral"
    answer_instruction: str = "Give balanced, paragraph-length answers."
    temperature: float = 0.5


class ButterflyRequest(BaseModel):
    current_params: dict | None = None


# ─── Health ─────────────────────────────────────────────────────────────────────
@app.get("/api/health")
async def health():
    lm = await rag_engine.check_lm_studio()
    rag_status = rag_engine.get_status()
    return {
        "status": "ok",
        "lm_studio": lm,
        "rag": rag_status,
        "weather_api_configured": bool(WEATHER_API_KEY),
    }


# ─── Weather ─────────────────────────────────────────────────────────────────────
@app.get("/api/weather")
async def get_weather(
    city: str = Query(default=DEFAULT_CITY),
    mock_mood: str = Query(default=""),
):
    """
    Fetch live weather data for a city.
    Pass mock_mood=sunny|rainy|stormy|cloudy to bypass the API for testing.
    """
    if mock_mood and mock_mood in MOOD_CONFIG:
        return get_mock_weather(mock_mood)

    if not WEATHER_API_KEY:
        # No API key — return mock based on time of day for demo
        import datetime
        hour = datetime.datetime.now().hour
        if 6 <= hour < 12:
            mood = "sunny"
        elif 12 <= hour < 17:
            mood = "cloudy"
        elif 17 <= hour < 21:
            mood = "rainy"
        else:
            mood = "stormy"
        result = get_mock_weather(mood)
        result["city"] = city
        result["_note"] = "Mock data (no API key configured)"
        return result

    return fetch_weather(city, WEATHER_API_KEY)


# ─── Butterfly ───────────────────────────────────────────────────────────────────
@app.post("/api/butterfly")
async def butterfly_effect(req: ButterflyRequest):
    """Trigger butterfly effect — returns 3 random parameter mutations."""
    return get_butterfly_changes(req.current_params)


# ─── PDF Upload ──────────────────────────────────────────────────────────────────
@app.post("/api/upload")
async def upload_pdf(file: UploadFile = File(...)):
    """Upload and ingest a PDF into the FAISS vector store."""
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted.")

    if file.size and file.size > 50 * 1024 * 1024:  # 50MB limit
        raise HTTPException(status_code=400, detail="File too large. Maximum size is 50MB.")

    try:
        pdf_bytes = await file.read()
        result = rag_engine.ingest_pdf(pdf_bytes, file.filename)
        return {"success": True, **result}
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")


# ─── Chat (Streaming) ────────────────────────────────────────────────────────────
@app.post("/api/chat")
async def chat(req: ChatRequest):
    """
    Stream a RAG response from Ollama.
    Applies weather-based system prompt + butterfly effect tone.
    """
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    mood_config = MOOD_CONFIG.get(req.weather_mood, MOOD_CONFIG["cloudy"])
    weather_prefix = mood_config["system_prompt_prefix"]

    async def event_stream():
        async for token in rag_engine.chat_stream(
            question=req.question,
            weather_prefix=weather_prefix,
            tone_description=req.tone_description,
            answer_instruction=req.answer_instruction,
            temperature=req.temperature,
        ):
            # SSE format
            yield f"data: {token}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


# ─── RAG Status ──────────────────────────────────────────────────────────────────
@app.get("/api/status")
async def rag_status():
    """Get current RAG engine state."""
    return rag_engine.get_status()


@app.delete("/api/reset")
async def reset_rag():
    """Clear all ingested documents."""
    rag_engine.reset()
    return {"success": True, "message": "RAG store cleared."}


# ─── Entrypoint ──────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
