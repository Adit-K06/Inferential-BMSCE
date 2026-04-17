// Weather theme configuration — maps mood → CSS variables and display config
export const WEATHER_THEMES = {
  sunny: {
    mood: 'sunny',
    label: 'Clear Sky',
    emoji: '☀️',
    moodClass: 'mood-sunny',
    uiTheme: 'Bright Amber',
    aiTone: 'Concise & Confident',
    particleType: 'sparkle',
    particleCount: 18,
    accentColor: '#F59E0B',
    bgDescription: 'Warm amber gradient',
  },
  rainy: {
    mood: 'rainy',
    label: 'Rainy',
    emoji: '🌧️',
    moodClass: 'mood-rainy',
    uiTheme: 'Deep Navy Glassmorphism',
    aiTone: 'Verbose & Reflective',
    particleType: 'rain',
    particleCount: 35,
    accentColor: '#3B82F6',
    bgDescription: 'Dark blue with blur',
  },
  stormy: {
    mood: 'stormy',
    label: 'Stormy',
    emoji: '⛈️',
    moodClass: 'mood-stormy',
    uiTheme: 'Red Tinted High-Contrast',
    aiTone: 'Urgent Bullet Points',
    particleType: 'storm',
    particleCount: 25,
    accentColor: '#EF4444',
    bgDescription: 'Deep red with glitch',
  },
  cloudy: {
    mood: 'cloudy',
    label: 'Cloudy',
    emoji: '☁️',
    moodClass: '', // default theme
    uiTheme: 'Muted Grey',
    aiTone: 'Neutral & Balanced',
    particleType: 'cloud',
    particleCount: 8,
    accentColor: '#6B7280',
    bgDescription: 'Soft grey-blue',
  },
}

export const getTheme = (mood) => WEATHER_THEMES[mood] ?? WEATHER_THEMES.cloudy
