import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Bot, RotateCcw, Send } from 'lucide-react';
import { DisclaimerNote, SectionHeader } from '../ui/SharedUI';

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const STARTER_PROMPTS = [
  'What questions should I ask my doctor before starting a new blood pressure medicine?',
  'When does a common fever require seeing a clinic right away?',
  'What is the difference between a fasting blood glucose test and HbA1c?',
  'Simple tips to stay hydrated during hot weather for older adults',
];

export function MedicalAiView() {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (textOverride?: string) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.slice(-16).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not reach the health assistant.');
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: String(json.reply || '') },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Module 5 · Medical AI Assistant"
        title="Health Information Assistant"
        description="Ask general healthcare questions in plain language and receive calm educational guidance, including when professional medical attention may be needed."
        actions={
          messages.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setError(null);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-line-strong)] bg-white px-3.5 py-2 text-sm font-medium text-[var(--color-ink)] hover:bg-[var(--color-canvas)] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Clear chat</span>
            </button>
          ) : undefined
        }
      />

      <DisclaimerNote variant="urgent">
        <strong>Medical & emergency notice:</strong> This assistant provides general educational information only and cannot diagnose diseases or prescribe treatments. For chest pain, difficulty breathing, sudden weakness, severe bleeding, or any emergency, call <strong>112</strong> or <strong>911</strong> immediately.
      </DisclaimerNote>

      <div className="hairline-card flex h-[560px] flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-sage-tint)] text-[var(--color-teal-primary)]">
                <Bot className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="max-w-lg space-y-1.5">
                <h2 className="font-display text-lg font-semibold text-[var(--color-ink)]">
                  How can I help explain a health topic today?
                </h2>
                <p className="text-sm text-[var(--color-ink-muted)]">
                  Conversations are not saved to the server. You can write in English or ask in another language if you prefer.
                </p>
              </div>
              <div className="grid w-full max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)] p-3.5 text-left text-sm leading-snug text-[var(--color-ink)] transition-colors hover:border-[var(--color-teal-primary)] hover:bg-[var(--color-teal-soft)]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[78%] ${
                    msg.role === 'user'
                      ? 'bg-[var(--color-teal-primary)] text-white'
                      : 'border border-[var(--color-line)] bg-[var(--color-canvas)] text-[var(--color-ink)]'
                  }`}
                >
                  {msg.role === 'assistant' ? (
                    <div className="prose prose-sm max-w-none prose-headings:font-display prose-headings:text-[var(--color-ink)] prose-p:my-1.5 prose-ul:my-1.5 prose-li:my-0.5 prose-strong:text-[var(--color-ink)]">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-canvas)] px-4 py-3 text-sm text-[var(--color-ink-muted)]">
                Preparing clear health information...
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-[#eccaca] bg-[var(--color-status-alert-bg)] px-4 py-3 text-sm text-[#6d2222]">
              {error}
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form onSubmit={handleSubmit} className="border-t border-[var(--color-line)] bg-white p-3 sm:p-4">
          <div className="flex items-end gap-2">
            <label htmlFor="ai-prompt" className="sr-only">
              Type your health question
            </label>
            <textarea
              id="ai-prompt"
              rows={2}
              maxLength={2000}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
              placeholder="Ask about symptoms, lab terms, preventive habits, or when to see a doctor..."
              className="flex-1 resize-none rounded-xl border border-[var(--color-line)] bg-[var(--color-canvas)] px-3.5 py-2.5 text-sm text-[var(--color-ink)] focus:bg-white"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--color-teal-primary)] px-4 text-sm font-medium text-white transition-colors hover:bg-[var(--color-teal-hover)] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
