import os
import requests
from typing import TypedDict

OPENWEATHER_BASE = "https://api.openweathermap.org/data/2.5/weather"

# Weather condition code → mood mapping
WEATHER_MOODS = {
    # Clear
    "clear sky": "sunny",
    # Clouds
    "few clouds": "cloudy",
    "scattered clouds": "cloudy",
    "broken clouds": "cloudy",
    "overcast clouds": "cloudy",
    # Rain
    "light rain": "rainy",
    "moderate rain": "rainy",
    "heavy intensity rain": "rainy",
    "very heavy rain": "rainy",
    "extreme rain": "stormy",
    "freezing rain": "rainy",
    "light intensity shower rain": "rainy",
    "shower rain": "rainy",
    "heavy intensity shower rain": "stormy",
    "ragged shower rain": "stormy",
    # Drizzle
    "light intensity drizzle": "rainy",
    "drizzle": "rainy",
    "heavy intensity drizzle": "rainy",
    # Thunderstorm
    "thunderstorm with light rain": "stormy",
    "thunderstorm with rain": "stormy",
    "thunderstorm with heavy rain": "stormy",
    "light thunderstorm": "stormy",
    "thunderstorm": "stormy",
    "heavy thunderstorm": "stormy",
    "ragged thunderstorm": "stormy",
    "thunderstorm with light drizzle": "stormy",
    "thunderstorm with drizzle": "stormy",
    "thunderstorm with heavy drizzle": "stormy",
    # Snow
    "light snow": "snowy",
    "snow": "snowy",
    "heavy snow": "snowy",
    "sleet": "snowy",
    "blizzard": "snowy",
    # Atmosphere
    "mist": "rainy",
    "smoke": "cloudy",
    "haze": "cloudy",
    "sand/dust whirls": "stormy",
    "fog": "rainy",
    "sand": "stormy",
    "dust": "cloudy",
    "volcanic ash": "stormy",
    "squalls": "stormy",
    "tornado": "stormy",
}

MOOD_CONFIG = {
    "sunny": {
        "mood": "sunny",
        "ui_theme": "Bright amber, sharp UI",
        "ai_tone": "Concise, confident answers",
        "emoji": "☀️",
        "system_prompt_prefix": (
            "You are a sharp, confident assistant. Give concise, direct answers. "
            "Be energetic and decisive. Avoid filler phrases."
        ),
        "bg_gradient": "linear-gradient(135deg, #1a1200 0%, #2d1f00 50%, #1a1500 100%)",
        "accent_color": "#F59E0B",
        "accent_rgb": "245, 158, 11",
        "glass_bg": "rgba(245, 158, 11, 0.08)",
        "border_color": "rgba(245, 158, 11, 0.2)",
        "text_primary": "#FEF3C7",
        "text_secondary": "#D97706",
        "particle": "sparkle",
    },
    "rainy": {
        "mood": "rainy",
        "ui_theme": "Dark blue, glassmorphism",
        "ai_tone": "Verbose, reflective responses",
        "emoji": "🌧️",
        "system_prompt_prefix": (
            "You are a thoughtful, reflective assistant. Give detailed, nuanced answers. "
            "Explore multiple perspectives and be thorough in your explanations."
        ),
        "bg_gradient": "linear-gradient(135deg, #020b18 0%, #051828 50%, #02101f 100%)",
        "accent_color": "#3B82F6",
        "accent_rgb": "59, 130, 246",
        "glass_bg": "rgba(59, 130, 246, 0.08)",
        "border_color": "rgba(59, 130, 246, 0.2)",
        "text_primary": "#DBEAFE",
        "text_secondary": "#60A5FA",
        "particle": "rain",
    },
    "stormy": {
        "mood": "stormy",
        "ui_theme": "Red-tinted, high contrast",
        "ai_tone": "Urgent, bullet-point answers",
        "emoji": "⛈️",
        "system_prompt_prefix": (
            "You are an urgent, high-priority assistant. Structure answers as bullet points. "
            "Be direct and action-oriented. Lead with the most critical information."
        ),
        "bg_gradient": "linear-gradient(135deg, #1a0000 0%, #2d0a0a 50%, #1a0505 100%)",
        "accent_color": "#EF4444",
        "accent_rgb": "239, 68, 68",
        "glass_bg": "rgba(239, 68, 68, 0.08)",
        "border_color": "rgba(239, 68, 68, 0.2)",
        "text_primary": "#FEE2E2",
        "text_secondary": "#F87171",
        "particle": "lightning",
    },
    "cloudy": {
        "mood": "cloudy",
        "ui_theme": "Muted grey, soft shadows",
        "ai_tone": "Neutral, balanced tone",
        "emoji": "☁️",
        "system_prompt_prefix": (
            "You are a balanced, neutral assistant. Give well-rounded answers that consider "
            "multiple angles. Be measured and objective in your responses."
        ),
        "bg_gradient": "linear-gradient(135deg, #0a0c10 0%, #111520 50%, #0d1018 100%)",
        "accent_color": "#6B7280",
        "accent_rgb": "107, 114, 128",
        "glass_bg": "rgba(107, 114, 128, 0.08)",
        "border_color": "rgba(107, 114, 128, 0.2)",
        "text_primary": "#E5E7EB",
        "text_secondary": "#9CA3AF",
        "particle": "cloud",
    },
    "snowy": {
        "mood": "snowy",
        "ui_theme": "Icy blue, frosted glass",
        "ai_tone": "Crisp, precise, and structured",
        "emoji": "❄️",
        "system_prompt_prefix": (
            "You are a crisp, precise assistant. Keep your responses structured and crystal clear. "
            "Use logic, step-by-step reasoning, and avoid ambiguity."
        ),
        "bg_gradient": "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",
        "accent_color": "#06b6d4",
        "accent_rgb": "6, 182, 212",
        "glass_bg": "rgba(6, 182, 212, 0.08)",
        "border_color": "rgba(6, 182, 212, 0.2)",
        "text_primary": "#cffafe",
        "text_secondary": "#22d3ee",
        "particle": "snow",
    },
}


class WeatherData(TypedDict):
    city: str
    country: str
    temp: float
    feels_like: float
    humidity: int
    description: str
    condition: str
    mood: str
    icon: str
    config: dict
    success: bool


def get_mood_from_condition(description: str) -> str:
    description_lower = description.lower()
    return WEATHER_MOODS.get(description_lower, "cloudy")


def fetch_weather(city: str, api_key: str) -> WeatherData:
    try:
        resp = requests.get(
            OPENWEATHER_BASE,
            params={
                "q": city,
                "appid": api_key,
                "units": "metric",
            },
            timeout=8,
        )
        resp.raise_for_status()
        data = resp.json()

        description = data["weather"][0]["description"]
        condition = data["weather"][0]["main"]
        mood = get_mood_from_condition(description)
        icon_code = data["weather"][0]["icon"]

        return {
            "city": data["name"],
            "country": data["sys"]["country"],
            "temp": round(data["main"]["temp"], 1),
            "feels_like": round(data["main"]["feels_like"], 1),
            "humidity": data["main"]["humidity"],
            "description": description.title(),
            "condition": condition,
            "mood": mood,
            "icon": f"https://openweathermap.org/img/wn/{icon_code}@2x.png",
            "config": MOOD_CONFIG[mood],
            "success": True,
        }
    except Exception as e:
        # Fallback to cloudy on error
        return {
            "city": city,
            "country": "??",
            "temp": 0.0,
            "feels_like": 0.0,
            "humidity": 0,
            "description": "Unknown",
            "condition": "Unknown",
            "mood": "cloudy",
            "icon": "",
            "config": MOOD_CONFIG["cloudy"],
            "success": False,
            "error": str(e),
        }


def get_mock_weather(mood: str = "rainy") -> WeatherData:
    """Return mock weather data for testing without an API key."""
    mood = mood if mood in MOOD_CONFIG else "cloudy"
    mock_descriptions = {
        "sunny": "clear sky",
        "rainy": "moderate rain",
        "stormy": "thunderstorm",
        "cloudy": "overcast clouds",
        "snowy": "snow",
    }
    return {
        "city": "Demo City",
        "country": "IN",
        "temp": 24.0,
        "feels_like": 26.0,
        "humidity": 65,
        "description": mock_descriptions[mood].title(),
        "condition": mood.capitalize(),
        "mood": mood,
        "icon": "",
        "config": MOOD_CONFIG[mood],
        "success": True,
    }
