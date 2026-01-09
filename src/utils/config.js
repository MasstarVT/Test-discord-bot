export const LANGUAGE_NAMES = {
  'english': 'en', 'spanish': 'es', 'french': 'fr', 'german': 'de',
  'italian': 'it', 'portuguese': 'pt', 'russian': 'ru', 'japanese': 'ja',
  'korean': 'ko', 'chinese': 'zh-CN', 'arabic': 'ar', 'hindi': 'hi',
  'dutch': 'nl', 'polish': 'pl', 'turkish': 'tr', 'vietnamese': 'vi',
  'thai': 'th', 'swedish': 'sv', 'norwegian': 'no', 'danish': 'da',
  'finnish': 'fi', 'greek': 'el', 'czech': 'cs', 'romanian': 'ro',
  'hungarian': 'hu', 'hebrew': 'iw', 'indonesian': 'id', 'malay': 'ms',
  'filipino': 'tl', 'ukrainian': 'uk', 'bengali': 'bn', 'tamil': 'ta'
};

export const LANGUAGE_FLAGS = {
  'en': '🇬🇧', 'es': '🇪🇸', 'fr': '🇫🇷', 'de': '🇩🇪',
  'it': '🇮🇹', 'pt': '🇵🇹', 'ru': '🇷🇺', 'ja': '🇯🇵',
  'ko': '🇰🇷', 'zh-CN': '🇨🇳', 'ar': '🇸🇦', 'hi': '🇮🇳',
  'nl': '🇳🇱', 'pl': '🇵🇱', 'tr': '🇹🇷', 'vi': '🇻🇳',
  'th': '🇹🇭', 'sv': '🇸🇪', 'no': '🇳🇴', 'da': '🇩🇰',
  'fi': '🇫🇮', 'el': '🇬🇷', 'cs': '🇨🇿', 'ro': '🇷🇴',
  'hu': '🇭🇺', 'iw': '🇮🇱', 'id': '🇮🇩', 'ms': '🇲🇾',
  'tl': '🇵🇭', 'uk': '🇺🇦', 'bn': '🇧🇩', 'ta': '🇮🇳'
};

export function getLanguageCode(langInput) {
  const lang = langInput.toLowerCase().trim();
  
  // Check if it's already a valid code
  if (lang.length === 2 || lang === 'zh-cn') {
    return lang;
  }
  
  // Check if it's a language name
  return LANGUAGE_NAMES[lang] || null;
}

export function getLanguageName(code) {
  for (const [name, langCode] of Object.entries(LANGUAGE_NAMES)) {
    if (langCode === code) {
      return name;
    }
  }
  return code;
}
