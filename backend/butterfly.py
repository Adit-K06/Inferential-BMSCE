import random
from typing import TypedDict

FONT_FAMILIES = [
    {"id": "serif", "label": "Serif", "css": "'Playfair Display', Georgia, serif"},
    {"id": "mono", "label": "Mono", "css": "'JetBrains Mono', 'Courier New', monospace"},
    {"id": "display", "label": "Display", "css": "'Syne', 'Arial Black', sans-serif"},
    {"id": "rounded", "label": "Rounded", "css": "'Nunito', 'Trebuchet MS', sans-serif"},
    {"id": "default", "label": "Modern", "css": "'Inter', 'Segoe UI', sans-serif"},
]

ACCENT_COLORS = [
    {"id": "teal", "label": "Teal", "hex": "#14B8A6", "rgb": "20, 184, 166"},
    {"id": "amber", "label": "Amber", "hex": "#F59E0B", "rgb": "245, 158, 11"},
    {"id": "rose", "label": "Rose", "hex": "#F43F5E", "rgb": "244, 63, 94"},
    {"id": "violet", "label": "Violet", "hex": "#8B5CF6", "rgb": "139, 92, 246"},
    {"id": "emerald", "label": "Emerald", "hex": "#10B981", "rgb": "16, 185, 129"},
    {"id": "sky", "label": "Sky", "hex": "#0EA5E9", "rgb": "14, 165, 233"},
]

TONES = [
    {"id": "formal", "label": "Formal", "temperature": 0.2, "description": "precise and professional"},
    {"id": "casual", "label": "Casual", "temperature": 0.7, "description": "friendly and conversational"},
    {"id": "concise", "label": "Concise", "temperature": 0.3, "description": "brief and to-the-point"},
    {"id": "verbose", "label": "Verbose", "temperature": 0.8, "description": "detailed and explanatory"},
    {"id": "poetic", "label": "Poetic", "temperature": 0.9, "description": "creative and metaphorical"},
    {"id": "analytical", "label": "Analytical", "temperature": 0.4, "description": "logical and structured"},
]

ANSWER_LENGTHS = [
    {"id": "short", "label": "Short", "instruction": "Keep answers under 3 sentences."},
    {"id": "medium", "label": "Medium", "instruction": "Give balanced, paragraph-length answers."},
    {"id": "long", "label": "Long", "instruction": "Provide thorough, detailed explanations."},
]

LAYOUT_DENSITIES = [
    {"id": "compact", "label": "Compact", "spacing": "tight"},
    {"id": "comfortable", "label": "Comfortable", "spacing": "normal"},
    {"id": "spacious", "label": "Spacious", "spacing": "relaxed"},
]

GREETINGS = [
    "🌿 A new chapter begins — drop your PDF and let's explore.",
    "✨ Your knowledge is loaded. What secrets shall we uncover?",
    "🔮 The document speaks. Ask it anything.",
    "🦋 Transformation complete. Your PDF is ready to converse.",
    "🌀 Reality has shifted. Ask your question to the void.",
    "⚡ Neural pathways activated. The document awaits your query.",
]

PARAM_POOL = ["font", "tone", "accentColor", "answerLength", "layoutDensity", "greeting"]


class ButterflyChange(TypedDict):
    param: str
    label: str
    value: str
    detail: dict


class ButterflyResult(TypedDict):
    changes: list[ButterflyChange]
    toast: str
    temperature: float
    font_css: str
    accent_hex: str
    accent_rgb: str
    answer_instruction: str
    layout_density: str
    greeting: str


def get_butterfly_changes(current_params: dict | None = None) -> ButterflyResult:
    """
    Randomly picks 3 unique parameters and mutates them.
    Returns the changes + full state for the frontend to apply.
    """
    chosen_params = random.sample(PARAM_POOL, 3)
    changes: list[ButterflyChange] = []

    # Defaults
    font = random.choice(FONT_FAMILIES)
    tone = random.choice(TONES)
    accent = random.choice(ACCENT_COLORS)
    answer_length = random.choice(ANSWER_LENGTHS)
    density = random.choice(LAYOUT_DENSITIES)
    greeting = random.choice(GREETINGS)

    # Keep current values if param not being mutated
    if current_params:
        if "font" not in chosen_params:
            font = next((f for f in FONT_FAMILIES if f["id"] == current_params.get("fontId")), font)
        if "tone" not in chosen_params:
            tone = next((t for t in TONES if t["id"] == current_params.get("toneId")), tone)
        if "accentColor" not in chosen_params:
            accent = next((a for a in ACCENT_COLORS if a["id"] == current_params.get("accentId")), accent)
        if "answerLength" not in chosen_params:
            answer_length = next((a for a in ANSWER_LENGTHS if a["id"] == current_params.get("answerLengthId")), answer_length)
        if "layoutDensity" not in chosen_params:
            density = next((d for d in LAYOUT_DENSITIES if d["id"] == current_params.get("densityId")), density)
        if "greeting" not in chosen_params:
            greeting = current_params.get("greeting", greeting)

    for param in chosen_params:
        if param == "font":
            changes.append({"param": "font", "label": "Font", "value": font["label"], "detail": font})
        elif param == "tone":
            changes.append({"param": "tone", "label": "Tone", "value": tone["label"], "detail": tone})
        elif param == "accentColor":
            changes.append({"param": "accentColor", "label": "Color", "value": accent["label"], "detail": accent})
        elif param == "answerLength":
            changes.append({"param": "answerLength", "label": "Length", "value": answer_length["label"], "detail": answer_length})
        elif param == "layoutDensity":
            changes.append({"param": "layoutDensity", "label": "Density", "value": density["label"], "detail": density})
        elif param == "greeting":
            changes.append({"param": "greeting", "label": "Greeting", "value": "New Message", "detail": {"message": greeting}})

    # Build toast string
    parts = [f"{c['label']} → {c['value']}" for c in changes]
    toast = "🦋 Your upload changed: " + " | ".join(parts)

    return {
        "changes": changes,
        "toast": toast,
        "temperature": tone["temperature"],
        "font_css": font["css"],
        "font_id": font["id"],
        "accent_hex": accent["hex"],
        "accent_rgb": accent["rgb"],
        "accent_id": accent["id"],
        "answer_instruction": answer_length["instruction"],
        "answer_length_id": answer_length["id"],
        "layout_density": density["spacing"],
        "density_id": density["id"],
        "tone_id": tone["id"],
        "tone_description": tone["description"],
        "greeting": greeting,
    }
