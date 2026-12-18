import { useEffect, useRef, useState } from 'react';
import {
  Compass,
  HelpCircle,
  Lightbulb,
  Loader2,
  MessageSquareText,
  Send,
  Target,
  Trash2,
} from 'lucide-react';
import {
  fetchAssistantThread,
  saveAssistantThread,
} from '../../services/firestoreService.ts';
import type { AssistantMessage, TopicLearningPlan } from '../../types/learnfly.ts';

interface AIAssistantViewProps {
  uid: string;
  activeTopic: TopicLearningPlan;
}

type MentorMode = 'explain' | 'practice' | 'hint' | 'next-step' | 'gap-check';

const MODES: { id: MentorMode; label: string; icon: typeof Lightbulb; promptHint: string }[] = [
  {
    id: 'explain',
    label: 'Explain Concept',
    icon: Lightbulb,
    promptHint: 'Ask me to explain any concept in plain language or deeper detail...',
  },
  {
    id: 'practice',
    label: 'Practice Question',
    icon: Target,
    promptHint: 'Ask for a targeted practice problem on one of your weak areas...',
  },
  {
    id: 'hint',
    label: 'Get a Hint',
    icon: HelpCircle,
    promptHint: 'Paste what you tried so far—I will give a guiding hint instead of spoiling the answer...',
  },
  {
    id: 'next-step',
    label: 'Next Step',
    icon: Compass,
    promptHint: 'Ask what to study next based on your current mastery...',
  },
  {
    id: 'gap-check',
    label: 'Check Understanding',
    icon: MessageSquareText,
    promptHint: 'Explain a concept in your own words and I will check for blind spots...',
  },
];

export function AIAssistantView({ uid, activeTopic }: AIAssistantViewProps) {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [loadingThread, setLoadingThread] = useState(true);
  const [sending, setSending] = useState(false);
  const [mode, setMode] = useState<MentorMode>('explain');
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    setLoadingThread(true);
    setError(null);
    fetchAssistantThread(uid, activeTopic.id)
      .then((loaded) => {
        if (active) setMessages(loaded);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load conversation.');
      })
      .finally(() => {
        if (active) setLoadingThread(false);
      });
    return () => {
      active = false;
    };
  }, [uid, activeTopic.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textOverride?: string, modeOverride?: MentorMode) => {
    const promptText = (textOverride ?? input).trim();
    const activeMode = modeOverride ?? mode;
    if (!promptText || sending) return;

    setError(null);
    if (!textOverride) setInput('');

    const userMsg: AssistantMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: promptText,
      mode: activeMode,
      timestamp: Date.now(),
    };

    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setSending(true);

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: activeTopic.topicName,
          skillLevel: activeTopic.skillLevel,
          weakAreas: activeTopic.weakAreas,
          strongAreas: activeTopic.strongAreas,
          mode: activeMode,
          message: promptText,
          history: messages.slice(-10),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI Assistant could not respond.');
      }

      const assistantMsg: AssistantMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        mode: activeMode,
        timestamp: Date.now(),
      };

      const finalMessages = [...updatedHistory, assistantMsg];
      setMessages(finalMessages);
      await saveAssistantThread(uid, activeTopic.id, activeTopic.topicName, finalMessages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reach AI mentor.');
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    setMessages([]);
    await saveAssistantThread(uid, activeTopic.id, activeTopic.topicName, []);
  };

  const activeModeObj = MODES.find((m) => m.id === mode) ?? MODES[0];

  const quickPrompts = [
    activeTopic.weakAreas[0]
      ? `Explain "${activeTopic.weakAreas[0]}" for my ${activeTopic.skillLevel} level with a practical example.`
      : `Explain a core concept in ${activeTopic.topicName} at the ${activeTopic.skillLevel} level.`,
    `Give me a practice question on ${activeTopic.weakAreas[0] || activeTopic.topicName} without revealing the answer.`,
    `What should I focus on next in my ${activeTopic.topicName} roadmap?`,
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-11rem)] min-h-[540px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            AI Learning Assistant · {activeTopic.topicName} ({activeTopic.skillLevel} Calibration)
          </p>
          <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Adaptive Study Mentor
          </h1>
        </div>

        {messages.length > 0 && (
          <button
            onClick={() => void handleClear()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 cursor-pointer self-start sm:self-auto"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Thread</span>
          </button>
        )}
      </div>

      {/* Mode Selector */}
      <div className="px-6 py-2.5 bg-[#F8FAFC] dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto">
        {MODES.map((m) => {
          const Icon = m.icon;
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Messages Viewport */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {loadingThread ? (
          <div className="py-12 text-center text-sm text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-600" />
            Loading mentor history...
          </div>
        ) : messages.length === 0 ? (
          <div className="max-w-xl mx-auto py-8 text-center">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Ready to guide your {activeTopic.skillLevel.toLowerCase()} study
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              {activeTopic.skillLevel === 'Beginner'
                ? 'I will use simple language, practical analogies, and step-by-step hints.'
                : activeTopic.skillLevel === 'Intermediate'
                ? 'I will focus on practical implementation, debugging, and hands-on drills.'
                : 'I will dive straight into internals, architectural tradeoffs, and advanced patterns.'}
            </p>

            <div className="mt-6 space-y-2 text-left">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Suggested prompts
              </p>
              {quickPrompts.map((qp, idx) => (
                <button
                  key={idx}
                  onClick={() =>
                    void sendMessage(qp, idx === 1 ? 'practice' : idx === 2 ? 'next-step' : 'explain')
                  }
                  className="w-full text-left px-4 py-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-sm text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  {qp}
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
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))
        )}

        {sending && (
          <div className="flex justify-start">
            <div className="rounded-xl px-4 py-3 bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-500 inline-flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
              <span>Thinking through your {activeTopic.skillLevel.toLowerCase()} explanation...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={activeModeObj.promptHint}
          className="flex-1 px-4 py-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
