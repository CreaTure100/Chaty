import { useState, useEffect, useRef, useCallback } from 'react';
import { useChat } from './hooks/useChat';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import './index.css';

/* ===== SVG Icons ===== */
const Icons = {
  logo: (
    <svg viewBox="0 0 32 32" fill="none">
      <rect width="32" height="32" rx="8" fill="url(#lg)" />
      <path d="M9 11h14M9 16h10M9 21h7" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <defs><linearGradient id="lg" x1="0" y1="0" x2="32" y2="32">
        <stop stopColor="#6c63ff" /><stop offset="1" stopColor="#4f46e5" />
      </linearGradient></defs>
    </svg>
  ),
  sun: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>,
  moon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>,
  mic: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="1" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 01-14 0v-1M12 18v4M8 22h8"/></svg>,
  send: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>,
  trash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>,
  speed: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>,
  chat: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>,
  key: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 11-7.78 7.78 5.5 5.5 0 017.78-7.78zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>,
};

/* ===== ApiKeyModal ===== */
function ApiKeyModal({ onSave }) {
  const [value, setValue] = useState('');
  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>🔑 Enter your OpenAI API Key</h2>
        <p>Your key is stored locally in your browser and never sent to any third-party server — only to OpenAI directly through our proxy.</p>
        <input
          className="modal-input"
          type="password"
          placeholder="sk-..."
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && value.trim() && onSave(value.trim())}
          autoFocus
        />
        <button className="modal-btn" disabled={!value.trim()} onClick={() => onSave(value.trim())}>
          Start chatting
        </button>
      </div>
    </div>
  );
}

/* ===== ChatMessage ===== */
function ChatMessage({ msg }) {
  const isUser = msg.role === 'user';
  return (
    <div className={`message ${isUser ? 'user' : 'ai'}`}>
      <div className="message-avatar">{isUser ? '👤' : '🤖'}</div>
      <div className="message-content">
        <div className="message-bubble">{msg.content}</div>
        <div className="message-meta">
          {isUser && (msg.source === 'voice' ? '🎙️ voice' : '✏️ text')}
          {' · '}
          {new Date(msg.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </div>
  );
}

/* ===== App ===== */
export default function App() {
  // Theme
  const [theme, setTheme] = useState(() => localStorage.getItem('chaty-theme') || 'dark');
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('chaty-theme', theme);
  }, [theme]);

  // API key
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('chaty-api-key') || '');
  const handleSaveKey = (key) => {
    setApiKey(key);
    localStorage.setItem('chaty-api-key', key);
  };

  // Speech
  const tts = useSpeechSynthesis();
  const stt = useSpeechRecognition();
  const [showSpeed, setShowSpeed] = useState(false);

  // Chat
  const chat = useChat(apiKey, tts.speak);

  // Input
  const [inputText, setInputText] = useState('');
  const [voicePreview, setVoicePreview] = useState('');
  const textareaRef = useRef(null);
  const chatEndRef = useRef(null);

  // Auto-scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat.messages, chat.isLoading, chat.hint]);

  // Voice transcript → preview
  useEffect(() => {
    if (stt.transcript) setVoicePreview(stt.transcript);
  }, [stt.transcript]);

  // Auto-resize textarea
  const handleInputChange = (e) => {
    setInputText(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
  };

  const handleSendText = () => {
    if (!inputText.trim() || chat.isLoading) return;
    chat.sendMessage(inputText.trim(), 'text');
    setInputText('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleSendVoice = () => {
    if (!voicePreview.trim()) return;
    chat.sendMessage(voicePreview.trim(), 'voice');
    setVoicePreview('');
    stt.clearTranscript();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendText();
    }
  };

  const handleMicClick = () => {
    if (stt.isListening) {
      stt.stopListening();
    } else {
      setVoicePreview('');
      stt.startListening();
    }
  };

  const handleRepeatTTS = () => {
    const text = chat.getLastAiText();
    if (text) tts.speak(text);
  };

  const handleChangeKey = () => {
    setApiKey('');
    localStorage.removeItem('chaty-api-key');
  };

  // Render
  if (!apiKey) return <ApiKeyModal onSave={handleSaveKey} />;

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-logo">
          {Icons.logo}
          <h1>Chaty</h1>
        </div>
        <div className="header-actions">
          {/* Speed control */}
          <div style={{ position: 'relative' }}>
            <button className="icon-btn" onClick={() => setShowSpeed((s) => !s)} title="Speech speed">
              {Icons.speed}
            </button>
            {showSpeed && (
              <div className="speed-dropdown">
                {[0.8, 1.0, 1.2].map((s) => (
                  <button
                    key={s}
                    className={`speed-option ${tts.speed === s ? 'active' : ''}`}
                    onClick={() => { tts.setSpeed(s); setShowSpeed(false); }}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            )}
          </div>

          <button className="icon-btn" onClick={handleRepeatTTS} title="Repeat last AI response">
            🔊
          </button>

          <button className="icon-btn" onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))} title="Toggle theme">
            {theme === 'dark' ? Icons.sun : Icons.moon}
          </button>

          <button className="icon-btn" onClick={handleChangeKey} title="Change API key">
            {Icons.key}
          </button>

          <button className="icon-btn" onClick={chat.clearHistory} title="Clear history" style={{ color: 'var(--danger)' }}>
            {Icons.trash}
          </button>
        </div>
      </header>

      {/* Chat Area */}
      <div className="chat-area">
        {chat.messages.length === 0 && (
          <div className="chat-empty">
            {Icons.chat}
            <h2>Start practicing English!</h2>
            <p>Type a message or tap the microphone to start a conversation. The AI will respond in English and read it aloud.</p>
          </div>
        )}

        {chat.messages.map((msg, i) => (
          <ChatMessage key={i} msg={msg} />
        ))}

        {chat.hint && (
          <div className="hint-bubble">
            <div className="hint-label">💡 Grammar Hint</div>
            {chat.hint}
          </div>
        )}

        {chat.isLoading && (
          <div className="typing-indicator">
            <div className="message-avatar" style={{ background: 'var(--bg-tertiary)' }}>🤖</div>
            <div className="typing-dots">
              <span /><span /><span />
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Input Area */}
      <div className="input-area">
        {/* Recording banner */}
        {stt.isListening && (
          <div className="recording-banner">
            <div className="recording-dot" />
            Listening… Speak in English
          </div>
        )}

        {/* Voice preview */}
        {voicePreview && !stt.isListening && (
          <div className="preview-bar">
            <span>🎙️ {voicePreview}</span>
            <button className="preview-btn preview-cancel" onClick={() => { setVoicePreview(''); stt.clearTranscript(); }}>
              Cancel
            </button>
            <button className="preview-btn preview-send" onClick={handleSendVoice}>
              Send
            </button>
          </div>
        )}

        {/* Text input row */}
        <div className="input-row">
          <div className="input-wrapper">
            <textarea
              ref={textareaRef}
              className="text-input"
              rows="1"
              placeholder="Type in English…"
              value={inputText}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              disabled={chat.isLoading}
            />
            <button
              className="send-btn"
              onClick={handleSendText}
              disabled={!inputText.trim() || chat.isLoading}
              title="Send message"
            >
              {Icons.send}
            </button>
          </div>
          {stt.isSupported && (
            <button
              className={`mic-btn ${stt.isListening ? 'recording' : ''}`}
              onClick={handleMicClick}
              title={stt.isListening ? 'Stop recording' : 'Start recording'}
            >
              {Icons.mic}
            </button>
          )}
        </div>

        {/* Action chips */}
        <div className="action-bar">
          <button className="action-chip" onClick={chat.getHint} disabled={chat.isLoading || !chat.messages.length}>
            💡 Show hint
          </button>
          <button className="action-chip" onClick={chat.changeTopic} disabled={chat.isLoading}>
            🎲 New topic
          </button>
          <button className="action-chip" onClick={handleRepeatTTS} disabled={!chat.getLastAiText()}>
            🔊 Repeat
          </button>
        </div>
      </div>
    </div>
  );
}
