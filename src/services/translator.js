import { franc } from 'franc';
import https from 'https';

// Map franc language codes to Google Translate codes
const francToGoogleMap = {
  'eng': 'en', 'spa': 'es', 'fra': 'fr', 'deu': 'de',
  'ita': 'it', 'por': 'pt', 'rus': 'ru', 'jpn': 'ja',
  'kor': 'ko', 'cmn': 'zh-CN', 'arb': 'ar', 'hin': 'hi',
  'nld': 'nl', 'pol': 'pl', 'tur': 'tr', 'vie': 'vi',
  'tha': 'th', 'swe': 'sv', 'nor': 'no', 'dan': 'da',
  'fin': 'fi', 'ell': 'el', 'ces': 'cs', 'ron': 'ro',
  'hun': 'hu', 'heb': 'iw', 'ind': 'id', 'zsm': 'ms',
  'tgl': 'tl', 'ukr': 'uk', 'ben': 'bn', 'tam': 'ta'
};

class TranslationService {
  constructor() {
    this.cache = new Map();
  }

  detectLanguage(text) {
    try {
      // Remove emojis and special characters
      const cleaned = this.cleanTextForDetection(text);
      
      if (cleaned.length < 3) {
        console.log(`⚠️ Text too short for detection: '${text.substring(0, 50)}' - defaulting to 'en'`);
        return 'en';
      }

      const francCode = franc(cleaned);
      const googleCode = francToGoogleMap[francCode] || 'en';
      
      console.log(`🔍 Detected language: ${googleCode} for text: ${cleaned.substring(0, 50)}`);
      return googleCode;
    } catch (error) {
      console.error(`❌ Language detection error: ${error.message}`);
      return 'en';
    }
  }

  cleanTextForDetection(text) {
    // Remove emojis and special characters
    const emojiPattern = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu;
    const cleaned = text.replace(emojiPattern, '').trim();
    return cleaned || text;
  }

  async translate(text, targetLang, sourceLang = 'auto') {
    try {
      // Check cache
      const cacheKey = `${sourceLang}:${targetLang}:${text}`;
      if (this.cache.has(cacheKey)) {
        return this.cache.get(cacheKey);
      }

      // Use Google Translate free API (via translate.googleapis.com without auth)
      const translation = await this.googleTranslateFree(text, targetLang, sourceLang);
      
      // Cache the result
      this.cache.set(cacheKey, translation);
      
      // Limit cache size
      if (this.cache.size > 1000) {
        const firstKey = this.cache.keys().next().value;
        this.cache.delete(firstKey);
      }

      return translation;
    } catch (error) {
      console.error(`Translation error: ${error.message}`);
      throw error;
    }
  }

  async googleTranslateFree(text, targetLang, sourceLang = 'auto') {
    return new Promise((resolve, reject) => {
      const encodedText = encodeURIComponent(text);
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodedText}`;

      https.get(url, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            
            if (parsed && parsed[0]) {
              // Concatenate all translation segments
              const translation = parsed[0]
                .filter(segment => segment && segment[0])
                .map(segment => segment[0])
                .join('');
              
              resolve(translation);
            } else {
              reject(new Error('Invalid translation response'));
            }
          } catch (error) {
            reject(new Error('Failed to parse translation response'));
          }
        });
      }).on('error', (error) => {
        reject(error);
      });
    });
  }

  async translateMultiple(text, targetLangs, sourceLang = 'auto') {
    const translations = [];
    
    for (const targetLang of targetLangs) {
      try {
        const translation = await this.translate(text, targetLang, sourceLang);
        translations.push({ lang: targetLang, translation });
      } catch (error) {
        console.error(`Failed to translate to ${targetLang}:`, error.message);
        translations.push({ lang: targetLang, error: error.message });
      }
    }

    return translations;
  }
}

export default TranslationService;
