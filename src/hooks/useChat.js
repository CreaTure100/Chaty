import { useState, useCallback, useEffect, useRef } from 'react';

const SYSTEM_PROMPT = `You are a friendly English conversation partner helping the user practice speaking English. 
Keep your responses conversational, natural, and at an appropriate level.
If the user makes grammar mistakes, don't correct them unless asked — just continue the conversation naturally.
Keep responses concise (2-4 sentences) to maintain a natural dialogue flow.
Always respond in English.`;

const HINT_PROMPT = `Analyze the user's last message for grammar, vocabulary, and potential pronunciation issues. 
Give a brief, helpful comment (2-3 sentences max). Be encouraging but point out any mistakes.
Format: start with what was good, then mention corrections if any. Respond in English.`;

const TOPICS = [
  "Tell me about your favorite travel destination",
  "What's your opinion on remote work vs office work?",
  "Describe your ideal weekend",
  "What technology do you think will change the world?",
  "Tell me about a book or movie that influenced you",
  "What are your thoughts on learning new languages?",
  "Describe your dream job",
  "What's the most interesting thing you learned recently?",
  "If you could have dinner with any historical figure, who would it be?",
  "What are your hobbies and how did you start them?",
  "What's the best advice you've ever received?",
  "Describe a challenge you overcame recently",
  "What does a perfect day look like for you?",
  "What's your favorite cuisine and why?",
  "If you could live anywhere in the world, where would it be?",
];

const STORAGE_KEY = 'chaty-messages';

function loadMessages() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function useChat(apiKey, speakFn) {
  const [messages, setMessages] = useState(loadMessages);
  const [isLoading, setIsLoading] = useState(false);
  const [hint, setHint] = useState(null);
  const lastAiText = useRef('');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
  }, [messages]);

  const callApi = useCallback(async (msgs) => {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey, messages: msgs }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Error ${res.status}`);
    }
    const data = await res.json();
    return data.choices[0].message.content;
  }, [apiKey]);

  const sendMessage = useCallback(async (text, source = 'text') => {
    if (!text.trim() || !apiKey) return;

    const userMsg = { role: 'user', content: text.trim(), source, ts: Date.now() };
    setMessages((prev) => [...prev, userMsg]);
    setHint(null);
    setIsLoading(true);

    try {
      const history = [...loadMessages(), userMsg];
      const apiMessages = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...history.map((m) => ({ role: m.role, content: m.content })),
      ];

      const reply = await callApi(apiMessages);
      lastAiText.current = reply;
      const aiMsg = { role: 'assistant', content: reply, ts: Date.now() };
      setMessages((prev) => [...prev, aiMsg]);

      if (speakFn) speakFn(reply);
    } catch (e) {
      const errMsg = { role: 'assistant', content: `⚠️ Error: ${e.message}`, ts: Date.now() };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  }, [apiKey, callApi, speakFn]);

  const getHint = useCallback(async () => {
    const userMsgs = messages.filter((m) => m.role === 'user');
    if (!userMsgs.length || !apiKey) return;

    const lastUser = userMsgs[userMsgs.length - 1];
    setIsLoading(true);
    try {
      const reply = await callApi([
        { role: 'system', content: HINT_PROMPT },
        { role: 'user', content: lastUser.content },
      ]);
      setHint(reply);
    } catch (e) {
      setHint(`⚠️ Could not get hint: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [messages, apiKey, callApi]);

  const changeTopic = useCallback(async () => {
    if (!apiKey) return;
    const topic = TOPICS[Math.floor(Math.random() * TOPICS.length)];
    const systemMsg = {
      role: 'assistant',
      content: `🎯 Let's talk about something new!\n\n**${topic}**\n\nGo ahead, I'm listening!`,
      ts: Date.now(),
    };
    setMessages((prev) => [...prev, systemMsg]);
    setHint(null);
    if (speakFn) speakFn(`Let's talk about something new! ${topic}. Go ahead, I'm listening!`);
  }, [apiKey, speakFn]);

  const clearHistory = useCallback(() => {
    setMessages([]);
    setHint(null);
    lastAiText.current = '';
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const getLastAiText = useCallback(() => lastAiText.current, []);

  return { messages, isLoading, hint, sendMessage, getHint, changeTopic, clearHistory, getLastAiText };
}
