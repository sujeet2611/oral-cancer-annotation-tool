import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

const AccessibilityContext = createContext();

/**
 * Day / Night Theme:
 *  - 'day'   → Default light theme
 *  - 'night' → Dark theme (reading-optimized, WCAG AA)
 */
const CONTRAST_THEMES = ['day', 'night'];

const CONTRAST_LABELS = {
  'day':   { label: 'Day',   icon: '☀', color: '#0b4f8a', bg: '#ffffff', next: 'Night' },
  'night': { label: 'Night', icon: '🌙', color: '#7dd3fc', bg: '#0f172a', next: 'Day'  },
};

const VALID_THEMES = new Set(CONTRAST_THEMES);

export const AccessibilityProvider = ({ children }) => {
  const [fontSize, setFontSize] = useState(() => {
    return localStorage.getItem('ux4g_font_size') || 'normal';
  });

  const [theme, setTheme] = useState(() => {
    const stored = localStorage.getItem('ux4g_theme');
    return VALID_THEMES.has(stored) ? stored : 'day';
  });

  // Screen Reader Speech Synthesis States
  const [isScreenReaderActive, setIsScreenReaderActive] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentText, setCurrentText] = useState('');
  const lastHighlightedRef = useRef(null);

  // Apply font-size attribute to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-font-size', fontSize);
    localStorage.setItem('ux4g_font_size', fontSize);
  }, [fontSize]);

  // Apply theme attribute to <html> and body class
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);

    // Add the active theme class
    document.body.classList.remove('night-mode');
    if (theme === 'night') document.body.classList.add('night-mode');

    localStorage.setItem('ux4g_theme', theme);
  }, [theme]);

  // Font size helpers
  const increaseFontSize = () => {
    if (fontSize === 'small')  setFontSize('normal');
    else if (fontSize === 'normal') setFontSize('large');
    else if (fontSize === 'large')  setFontSize('xlarge');
  };

  const decreaseFontSize = () => {
    if (fontSize === 'xlarge') setFontSize('large');
    else if (fontSize === 'large')  setFontSize('normal');
    else if (fontSize === 'normal') setFontSize('small');
  };

  const resetFontSize = () => setFontSize('normal');

  const cycleContrast = () => {
    const currentIndex = CONTRAST_THEMES.indexOf(theme);
    const nextIndex = (currentIndex + 1) % CONTRAST_THEMES.length;
    setTheme(CONTRAST_THEMES[nextIndex]);
  };

  const toggleTheme = (newTheme) => setTheme(newTheme);

  const toggleHighContrast = () => {
    setTheme((prev) => (prev === 'day' ? 'night' : 'day'));
  };

  const contrastInfo = CONTRAST_LABELS[theme] || CONTRAST_LABELS['normal'];

  /* ═══════════════════════════════════════════════════════════════════════════
     TEXT-TO-SPEECH (SPEECH SYNTHESIS) SCREEN READER ENGINE
     ═══════════════════════════════════════════════════════════════════════════ */

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsPaused(false);
    setCurrentText('');
    if (lastHighlightedRef.current) {
      lastHighlightedRef.current.classList.remove('ux4g-sr-highlight');
      lastHighlightedRef.current = null;
    }
  }, []);

  const speakText = useCallback((text, targetElement = null) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (!text || !text.trim()) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text.trim());
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    // Detect Hindi text vs English text for appropriate voice selection
    const isHindiText = /[\u0900-\u097F]/.test(text);
    const voices = window.speechSynthesis.getVoices();
    let preferredVoice = null;

    if (isHindiText) {
      preferredVoice = voices.find(v => v.lang.includes('hi') || v.lang.includes('HI'));
    } else {
      preferredVoice = voices.find(v => v.lang.includes('en-IN') || v.lang.includes('en-US') || v.lang.includes('en'));
    }

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
      setCurrentText(text);

      if (lastHighlightedRef.current) {
        lastHighlightedRef.current.classList.remove('ux4g-sr-highlight');
      }

      if (targetElement) {
        targetElement.classList.add('ux4g-sr-highlight');
        lastHighlightedRef.current = targetElement;
      }
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
      if (lastHighlightedRef.current) {
        lastHighlightedRef.current.classList.remove('ux4g-sr-highlight');
        lastHighlightedRef.current = null;
      }
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };

    window.speechSynthesis.speak(utterance);
  }, []);

  const pauseSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  }, []);

  const resumeSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    }
  }, []);

  const toggleScreenReader = useCallback(() => {
    setIsScreenReaderActive((prev) => {
      const nextState = !prev;
      if (nextState) {
        speakText('Screen Reader voice assistance activated. Click or tap any section or text to read aloud.');
      } else {
        stopSpeech();
        speakText('Screen Reader voice assistance deactivated.');
      }
      return nextState;
    });
  }, [speakText, stopSpeech]);

  const readFullPage = useCallback(() => {
    const mainElem = document.getElementById('main-content') || document.querySelector('main') || document.body;
    if (!mainElem) return;

    const headingsAndParagraphs = mainElem.querySelectorAll('h1, h2, h3, h4, p, .ux4g-step-title, .ux4g-hero-title');
    const texts = [];
    headingsAndParagraphs.forEach((el) => {
      const txt = el.innerText || el.textContent;
      if (txt && txt.trim().length > 3) {
        texts.push(txt.trim());
      }
    });

    if (texts.length > 0) {
      speakText('Reading page content: ' + texts.join('. '));
    }
  }, [speakText]);

  // Click handler when Screen Reader is active to read any clicked element
  useEffect(() => {
    if (!isScreenReaderActive) return;

    const handleClick = (e) => {
      // Don't intercept clicks inside screen reader widget or accessibility controls
      if (
        e.target.closest('.ux4g-screen-reader-widget') ||
        e.target.closest('.skip-tool') ||
        e.target.closest('.font-size-controls') ||
        e.target.closest('.contrast-picker-wrapper') ||
        e.target.closest('.ux4g-lang-selector')
      ) {
        return;
      }

      const target = e.target.closest('h1, h2, h3, h4, h5, h6, p, a, button, label, .metric-pill, .ux4g-step-card, .about-feature-item, .contact-point-item, td, th');
      if (target) {
        const textToRead = target.innerText || target.textContent;
        if (textToRead && textToRead.trim()) {
          speakText(textToRead, target);
        }
      }
    };

    document.addEventListener('click', handleClick, true);
    return () => {
      document.removeEventListener('click', handleClick, true);
    };
  }, [isScreenReaderActive, speakText]);

  return (
    <AccessibilityContext.Provider
      value={{
        fontSize,
        theme,
        increaseFontSize,
        decreaseFontSize,
        resetFontSize,
        setFontSize,
        toggleHighContrast,
        toggleTheme,
        cycleContrast,
        isHighContrast: theme !== 'day',
        isNight: theme === 'night',
        contrastInfo,
        CONTRAST_THEMES,
        CONTRAST_LABELS,
        // Screen Reader Engine
        isScreenReaderActive,
        toggleScreenReader,
        isSpeaking,
        isPaused,
        currentText,
        speakText,
        pauseSpeech,
        resumeSpeech,
        stopSpeech,
        readFullPage,
      }}
    >
      {children}

      {/* Floating Screen Reader Voice Controller Widget */}
      {isScreenReaderActive && (
        <div
          className="ux4g-screen-reader-widget"
          role="region"
          aria-label="Screen Reader Voice Controls"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 999999,
            backgroundColor: '#0b4f8a',
            color: '#ffffff',
            borderRadius: '12px',
            padding: '12px 18px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontFamily: 'sans-serif',
            border: '2px solid #ffb700',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.2rem', animation: isSpeaking ? 'pulse 1s infinite' : 'none' }}>
              🔊
            </span>
            <div>
              <strong style={{ fontSize: '0.85rem', display: 'block', lineHeight: 1.1 }}>
                Screen Reader {isSpeaking ? '(Reading)' : '(Active)'}
              </strong>
              <small style={{ fontSize: '0.7rem', color: '#ffd166' }}>
                Click any text to read
              </small>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: '6px' }}>
            <button
              type="button"
              onClick={readFullPage}
              title="Read Entire Page"
              style={{
                backgroundColor: '#ffffff',
                color: '#0b4f8a',
                border: 'none',
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '0.75rem',
                fontWeight: 'bold',
                cursor: 'pointer',
              }}
            >
              📖 Read Page
            </button>

            {isSpeaking && !isPaused && (
              <button
                type="button"
                onClick={pauseSpeech}
                title="Pause Reading"
                style={{
                  backgroundColor: '#ffb700',
                  color: '#000000',
                  border: 'none',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                ⏸️ Pause
              </button>
            )}

            {isPaused && (
              <button
                type="button"
                onClick={resumeSpeech}
                title="Resume Reading"
                style={{
                  backgroundColor: '#00ff66',
                  color: '#000000',
                  border: 'none',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                ▶️ Resume
              </button>
            )}

            {isSpeaking && (
              <button
                type="button"
                onClick={stopSpeech}
                title="Stop Reading"
                style={{
                  backgroundColor: '#ef476f',
                  color: '#ffffff',
                  border: 'none',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                }}
              >
                ⏹️ Stop
              </button>
            )}

            <button
              type="button"
              onClick={toggleScreenReader}
              title="Turn Off Screen Reader"
              style={{
                backgroundColor: 'rgba(255,255,255,0.2)',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.4)',
                padding: '4px 8px',
                borderRadius: '6px',
                fontSize: '0.75rem',
                cursor: 'pointer',
              }}
            >
              ✕ Exit
            </button>
          </div>
        </div>
      )}
    </AccessibilityContext.Provider>
  );
};

export const useAccessibility = () => {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider');
  }
  return context;
};
