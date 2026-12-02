import React, { useState, useEffect, useRef, useCallback } from 'react';
import { PageTab, WorkspaceMode, WorkspaceModel, AttachedFile, WorkspaceConversation, ChatMessage, AIPersona } from '../types';
import { useTheme } from '../context/ThemeContext';
import { AudioTranscriberModal } from '../components/AudioTranscriberModal';
import { Markdown } from '../components/Markdown';
import { streamChat } from '../utils/chatStream';
import {
  Sparkles,
  Search,
  Code2,
  Briefcase,
  FileText,
  Plus,
  Trash2,
  Paperclip,
  Send,
  Square,
  Copy,
  RotateCcw,
  Sun,
  Moon,
  ArrowLeft,
  X,
  Check,
  Globe,
  Mic,
  Shield,
  Bot,
  PanelLeft,
  Download,
} from 'lucide-react';

interface WorkspaceViewProps {
  onSelectTab: (tab: PageTab) => void;
}

const STORAGE_KEY = 'clarivex_workspace_v2';

/** Keep the saved workspace well inside the ~5 MB localStorage budget. */
const MAX_STORED_CONVERSATIONS = 30;
const MAX_STORED_MESSAGES = 60;
const MAX_STORED_CHARS = 1_500_000;

const MODE_META: Record<WorkspaceMode, { title: string; desc: string; hint: string; icon: React.ComponentType<{ className?: string }> }> = {
  general: {
    title: 'Ask Anything',
    desc: 'General-purpose assistant',
    hint: 'General AI',
    icon: Sparkles,
  },
  research: {
    title: 'Research',
    desc: 'Structured analysis',
    hint: 'Research & Analysis',
    icon: Search,
  },
  coding: {
    title: 'Code & Debug',
    desc: 'Build and troubleshoot',
    hint: 'Developer & Architecture',
    icon: Code2,
  },
  business: {
    title: 'Business',
    desc: 'Strategy and scoping',
    hint: 'Enterprise Strategy',
    icon: Briefcase,
  },
  documents: {
    title: 'Documents',
    desc: 'Analyse attachments',
    hint: 'Document Intelligence',
    icon: FileText,
  },
};

const PERSONA_LABELS: Record<AIPersona, { name: string; icon: React.ComponentType<{ className?: string }> }> = {
  general: { name: 'Standard AI', icon: Bot },
  architect: { name: 'Software Architect', icon: Code2 },
  strategist: { name: 'Enterprise Strategist', icon: Briefcase },
  auditor: { name: 'Security Auditor', icon: Shield },
};

const STARTER_PROMPTS = [
  'What services does Clarivex.AI offer?',
  'How does your development process work?',
  'Which industries do you serve?',
  'What are your pricing tiers?',
];

/** Status line shown inside the pending assistant bubble, per mode. */
const PENDING_LABELS: Record<WorkspaceMode, string> = {
  general: 'Thinking',
  research: 'Researching',
  coding: 'Writing code',
  business: 'Analysing',
  documents: 'Reading documents',
};

export const WorkspaceView: React.FC<WorkspaceViewProps> = ({ onSelectTab }) => {
  const { isDark, toggleTheme } = useTheme();

  const [mode, setMode] = useState<WorkspaceMode>('general');
  const [model, setModel] = useState<WorkspaceModel>('auto');
  const [persona, setPersona] = useState<AIPersona>('general');
  const [conversations, setConversations] = useState<WorkspaceConversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [files, setFiles] = useState<AttachedFile[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [isTranscribeModalOpen, setIsTranscribeModalOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesScrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsDrawerOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isDrawerOpen]);

  // Load from local storage
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && Array.isArray(saved.conversations) && saved.conversations.length > 0) {
        setConversations(saved.conversations);
        setActiveId(saved.conversations[0].id);
        setMode(saved.conversations[0].mode || saved.mode || 'general');
        setModel(saved.model || 'auto');
        setPersona(saved.conversations[0].persona || 'general');
      } else {
        createNewChat();
      }
    } catch {
      createNewChat();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Save to local storage
  const saveWorkspace = (
    updatedConvs: WorkspaceConversation[],
    currentMode = mode,
    currentModel = model
  ) => {
    // Trim before writing: an unbounded history eventually exceeds the
    // localStorage quota and throws, which would lose the whole workspace.
    const trimmed = updatedConvs.slice(0, MAX_STORED_CONVERSATIONS).map(conv => ({
      ...conv,
      messages: conv.messages.slice(-MAX_STORED_MESSAGES),
    }));

    const payload = JSON.stringify({
      mode: currentMode,
      model: currentModel,
      conversations: trimmed,
    });

    try {
      if (payload.length > MAX_STORED_CHARS) {
        // Still too large: keep only the most recent conversation.
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            mode: currentMode,
            model: currentModel,
            conversations: trimmed.slice(0, 1),
          })
        );
        return;
      }
      localStorage.setItem(STORAGE_KEY, payload);
    } catch {
      // Quota exceeded or storage disabled: drop the oldest conversations and
      // retry once, then give up silently rather than breaking the chat.
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            mode: currentMode,
            model: currentModel,
            conversations: trimmed.slice(0, 1),
          })
        );
      } catch {
        /* storage unavailable — the session still works in memory */
      }
    }
  };

  const currentConv = conversations.find(c => c.id === activeId);

  const scrollToBottom = () => {
    // Scroll the message list itself. scrollIntoView would also scroll the
    // window, pushing the workspace header up under the fixed navbar.
    const el = messagesScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentConv?.messages, isGenerating]);

  // Tick a visible counter while a request is in flight so a slow provider
  // reads as "working" rather than "frozen".
  useEffect(() => {
    if (!isGenerating) {
      setElapsed(0);
      return;
    }
    const started = Date.now();
    setElapsed(0);
    const id = window.setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 500);
    return () => window.clearInterval(id);
  }, [isGenerating]);

  const createNewChat = useCallback(() => {
    const newId = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
    const newConv: WorkspaceConversation = {
      id: newId,
      title: 'New conversation',
      mode: 'general',
      persona: 'general',
      messages: [],
      created: Date.now(),
      updated: Date.now(),
    };
    setConversations(prev => {
      const updated = [newConv, ...prev];
      saveWorkspace(updated, 'general', model);
      return updated;
    });
    setActiveId(newId);
    setMode('general');
    setPersona('general');
    setFiles([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model]);

  const deleteConversation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = conversations.filter(c => c.id !== id);
    setConversations(updated);
    if (activeId === id) {
      if (updated.length > 0) {
        setActiveId(updated[0].id);
        setMode(updated[0].mode || 'general');
        setPersona(updated[0].persona || 'general');
      } else {
        createNewChat();
        return;
      }
    }
    saveWorkspace(updated);
  };

  const handleSelectConv = (c: WorkspaceConversation) => {
    setActiveId(c.id);
    setMode(c.mode || 'general');
    setPersona(c.persona || 'general');
    setIsDrawerOpen(false);
  };

  const handleModeChange = (nextMode: WorkspaceMode) => {
    setMode(nextMode);
    if (currentConv) {
      const updated = conversations.map(c =>
        c.id === activeId ? { ...c, mode: nextMode, updated: Date.now() } : c
      );
      setConversations(updated);
      saveWorkspace(updated, nextMode);
    }
  };

  const handlePersonaChange = (nextPersona: AIPersona) => {
    setPersona(nextPersona);
    if (currentConv) {
      const updated = conversations.map(c =>
        c.id === activeId ? { ...c, persona: nextPersona, updated: Date.now() } : c
      );
      setConversations(updated);
      saveWorkspace(updated);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = Array.from(e.target.files || []);
    if (!uploadedFiles.length) return;

    const newAttached: AttachedFile[] = [];

    for (const file of uploadedFiles) {
      if (file.size > 10 * 1024 * 1024) {
        alert(`${file.name} is too large. Maximum file size is 10 MB.`);
        continue;
      }

      try {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        let textContent = '';
        if (
          /^(text\/|application\/json)/i.test(file.type || '') ||
          file.name.endsWith('.txt') ||
          file.name.endsWith('.md') ||
          file.name.endsWith('.ts') ||
          file.name.endsWith('.js')
        ) {
          textContent = (await file.text()).slice(0, 20000);
        }

        newAttached.push({
          name: file.name,
          mime: file.type || 'application/octet-stream',
          data: base64,
          text: textContent,
          size: file.size,
        });
      } catch (err) {
        console.error('File reading failed', err);
      }
    }

    if (newAttached.length > 0) {
      setFiles(prev => [...prev, ...newAttached]);
      handleModeChange('documents');
    }

    e.target.value = '';
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isGenerating) return;

    let targetConv = currentConv;
    let currentConvs = [...conversations];

    if (!targetConv) {
      const newId = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
      targetConv = {
        id: newId,
        title: text.slice(0, 40),
        mode,
        persona,
        messages: [],
        created: Date.now(),
        updated: Date.now(),
      };
      currentConvs = [targetConv, ...currentConvs];
      setActiveId(newId);
    }

    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const userMessage: ChatMessage = {
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };
    const updatedMessages = [...(targetConv.messages || []), userMessage];

    const updatedTitle =
      targetConv.title === 'New conversation' ? text.slice(0, 45) : targetConv.title;

    const updatedConvs = currentConvs.map(c =>
      c.id === targetConv!.id
        ? { ...c, messages: updatedMessages, title: updatedTitle, updated: Date.now() }
        : c
    );
    setConversations(updatedConvs);
    saveWorkspace(updatedConvs);

    setIsGenerating(true);
    abortControllerRef.current = new AbortController();

    try {
      // Append an empty assistant turn and fill it in as deltas arrive, so the
      // answer renders progressively instead of appearing all at once.
      const withPlaceholder = [...updatedMessages, { role: 'assistant' as const, content: '', timestamp: Date.now() }];
      setConversations(
        updatedConvs.map(c => (c.id === targetConv!.id ? { ...c, messages: withPlaceholder } : c))
      );

      const reply = await streamChat(
        {
          messages: updatedMessages.slice(-25).map(m => ({ role: m.role, content: m.content })),
          mode,
          persona,
          model,
          files: files.map(f => ({ name: f.name, mime: f.mime, data: f.data, text: f.text })),
          signal: abortControllerRef.current.signal,
        },
        {
          onDelta: text => {
            setConversations(prev =>
              prev.map(c => {
                if (c.id !== targetConv!.id) return c;
                const msgs = [...c.messages];
                const last = msgs[msgs.length - 1];
                if (last?.role === 'assistant') {
                  msgs[msgs.length - 1] = { ...last, content: last.content + text };
                }
                return { ...c, messages: msgs };
              })
            );
          },
        }
      );

      // The placeholder already holds the streamed text, so only rewrite the
      // conversation when the stream produced nothing at all.
      if (!reply) {
        const emptyMessage: ChatMessage = {
          role: 'assistant',
          content: 'No response returned. Please try again.',
          timestamp: Date.now(),
        };
        const finalConvs = updatedConvs.map(c =>
          c.id === targetConv!.id
            ? { ...c, messages: [...updatedMessages, emptyMessage], updated: Date.now() }
            : c
        );
        setConversations(finalConvs);
        saveWorkspace(finalConvs);
        return;
      }

      saveWorkspace(
        updatedConvs.map(c =>
          c.id === targetConv!.id ? { ...c, updated: Date.now() } : c
        )
      );
      setFiles([]);
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        const detail = err?.message ? `\n\n_${err.message}_` : '';
        const errMessage: ChatMessage = {
          role: 'assistant',
          content: `I could not complete that request. Please try again in a moment.${detail}`,
          timestamp: Date.now(),
        };
        const finalMessages = [...updatedMessages, errMessage];
        const finalConvs = updatedConvs.map(c =>
          c.id === targetConv!.id ? { ...c, messages: finalMessages, updated: Date.now() } : c
        );
        setConversations(finalConvs);
        saveWorkspace(finalConvs);
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const handleRegenerate = () => {
    if (!currentConv || !currentConv.messages.length || isGenerating) return;
    const lastMsg = currentConv.messages[currentConv.messages.length - 1];
    if (lastMsg.role !== 'assistant') return;

    const trimmed = currentConv.messages.slice(0, -1);
    const lastUser = trimmed[trimmed.length - 1];
    if (lastUser && lastUser.role === 'user') {
      const promptText = lastUser.content;
      const withoutUser = trimmed.slice(0, -1);
      const updatedConvs = conversations.map(c =>
        c.id === activeId ? { ...c, messages: withoutUser } : c
      );
      setConversations(updatedConvs);
      setInput(promptText);
      handleSend(promptText);
    }
  };

  const handleCopy = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedId(idx);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleExport = () => {
    if (!currentConv || !currentConv.messages.length) return;
    const body = currentConv.messages
      .map(m => `## ${m.role === 'user' ? 'You' : 'Clarivex AI'}\n\n${m.content}`)
      .join('\n\n---\n\n');
    const blob = new Blob([`# ${currentConv.title}\n\n${body}\n`], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentConv.title.replace(/[^\w\s-]/g, '').trim().slice(0, 50) || 'conversation'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentModeMeta = MODE_META[mode] || MODE_META.general;
  const PersonaIcon = PERSONA_LABELS[persona]?.icon ?? Bot;

  const sidebar = (
    <>
      <div className="flex items-center justify-between px-1">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-dim)]">Mode</span>
        <button
          type="button"
          onClick={() => setIsDrawerOpen(false)}
          className="btn btn-quiet !p-1.5 md:hidden"
          aria-label="Close panel"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3 space-y-1">
        {(Object.keys(MODE_META) as WorkspaceMode[]).map(key => {
          const item = MODE_META[key];
          const Icon = item.icon;
          const isActive = mode === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleModeChange(key)}
              aria-pressed={isActive}
              className={`flex w-full items-center gap-3 rounded-[var(--radius)] border px-2.5 py-2 text-left transition-colors ${
                isActive
                  ? 'border-[var(--line-accent)] bg-[var(--tint-accent)] text-[var(--text)]'
                  : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[var(--accent-2)]' : ''}`} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold">{item.title}</span>
                <span className="block truncate text-[10px] text-[var(--text-dim)]">{item.desc}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-between px-1">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-dim)]">History</span>
        <span className="text-[10px] text-[var(--text-dim)]">{conversations.length}</span>
      </div>

      <div className="mt-2 flex-1 space-y-1 overflow-y-auto">
        {conversations.slice(0, 25).map(c => (
          <div
            key={c.id}
            onClick={() => handleSelectConv(c)}
            className={`group flex cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-xs transition-colors ${
              c.id === activeId
                ? 'border-[var(--line)] bg-[var(--surface-2)] font-medium text-[var(--text)]'
                : 'border-transparent text-[var(--text-muted)] hover:bg-[var(--surface-2)]'
            }`}
          >
            <span className="min-w-0 flex-1 truncate">{c.title || 'New conversation'}</span>
            <button
              type="button"
              onClick={e => deleteConversation(c.id, e)}
              className="shrink-0 rounded p-0.5 opacity-0 transition-opacity hover:text-[var(--danger)] group-hover:opacity-100 focus-visible:opacity-100"
              title="Delete conversation"
              aria-label={`Delete ${c.title || 'conversation'}`}
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      <p className="mt-3 border-t border-[var(--line-soft)] pt-3 text-[10.5px] leading-relaxed text-[var(--text-dim)]">
        Clarivex.ai with a hosted LLM fallback for general questions.
      </p>
    </>
  );

  return (
    <div className="page-top flex h-[100dvh] flex-col overflow-hidden bg-[var(--bg)] text-[var(--fg)]">
      <AudioTranscriberModal
        isOpen={isTranscribeModalOpen}
        onClose={() => setIsTranscribeModalOpen(false)}
        onApplyTranscription={text => setInput(prev => (prev ? `${prev} ${text}` : text))}
      />

      {/* Header */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--elevated)] px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (window.matchMedia('(min-width: 768px)').matches) {
                setIsSidebarCollapsed(v => !v);
              } else {
                setIsDrawerOpen(true);
              }
            }}
            className="btn btn-quiet !p-2"
            aria-label={isSidebarCollapsed ? 'Show modes and history' : 'Hide modes and history'}
            aria-expanded={!isSidebarCollapsed}
          >
            <PanelLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="hidden shrink-0 items-center gap-1.5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--text)] sm:flex"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Website
          </button>
          <div className="hidden h-4 w-px shrink-0 bg-[var(--line)] sm:block" />

          <div className="flex min-w-0 items-center gap-2">
            <div className="grid h-7 w-7 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-[var(--accent)] text-[11px] font-bold text-white">
              CX
            </div>
            <span className="truncate text-sm font-semibold tracking-tight">
              Clarivex<span className="text-[var(--accent-2)]">.AI</span>
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <select
            value={persona}
            onChange={e => handlePersonaChange(e.target.value as AIPersona)}
            className="field hidden !w-auto !py-1.5 !text-xs lg:block"
            aria-label="AI role"
          >
            <option value="general">Role: Standard AI</option>
            <option value="architect">Role: Software Architect</option>
            <option value="strategist">Role: Enterprise Strategist</option>
            <option value="auditor">Role: Security Auditor</option>
          </select>

          <button type="button" onClick={handleExport} className="btn btn-quiet !p-2" aria-label="Export conversation" title="Export as Markdown">
            <Download className="h-3.5 w-3.5" />
          </button>

          <button type="button" onClick={createNewChat} className="btn btn-ghost !px-2.5 !py-1.5 !text-xs" aria-label="New conversation" title="New conversation">
            <Plus className="h-3.5 w-3.5 text-[var(--accent-2)]" />
            <span className="hidden min-[420px]:inline">New</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="btn btn-quiet !p-2"
            title="Toggle theme"
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Desktop sidebar */}
        <aside
          className={`hidden w-60 shrink-0 flex-col border-r border-[var(--line)] bg-[var(--bg-soft)] p-3 ${
            isSidebarCollapsed ? '' : 'md:flex'
          }`}
        >
          {sidebar}
        </aside>

        {/* Mobile drawer */}
        {isDrawerOpen && (
          <div className="fixed inset-0 z-[130] md:hidden" role="dialog" aria-modal="true" aria-label="Modes and history">
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setIsDrawerOpen(false)}
            />
            <div className="absolute inset-y-0 left-0 flex w-[82%] max-w-xs flex-col border-r border-[var(--line)] bg-[var(--bg-soft)] p-3">
              {sidebar}
            </div>
          </div>
        )}

        {/* Chat */}
        <section className="flex min-w-0 flex-1 flex-col bg-[var(--bg)]">
          <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--bg-soft)] px-3 sm:px-6">
            <div className="min-w-0">
              <p className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-dim)]">
                Clarivex AI · {currentModeMeta.hint}
              </p>
              <h1 className="flex min-w-0 items-center gap-1.5 text-sm font-semibold">
                <span className="truncate">{currentModeMeta.title}</span>
                <span className="hidden shrink-0 items-center gap-1 text-[11px] font-normal text-[var(--text-muted)] sm:flex">
                  <PersonaIcon className="h-3 w-3" />
                  {PERSONA_LABELS[persona]?.name ?? 'Standard AI'}
                </span>
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <select
                value={model}
                onChange={e => {
                  const m = e.target.value as WorkspaceModel;
                  setModel(m);
                  saveWorkspace(conversations, mode, m);
                }}
                className="field !w-auto !py-1.5 !text-xs"
                aria-label="Model"
              >
                <option value="auto">Balanced</option>
                <option value="fast">Fast</option>
                <option value="deep">Deep</option>
              </select>
              <span className="hidden items-center gap-1.5 text-[10px] font-semibold tracking-wide text-[var(--accent-3)] lg:flex">
                <span className="dot-live" />
                Online
              </span>
            </div>
          </div>

          <div ref={messagesScrollRef} className="flex-1 space-y-5 overflow-y-auto px-3 py-6 sm:px-6">
            {(!currentConv?.messages || currentConv.messages.length === 0) ? (
              <div className="mx-auto my-6 max-w-xl text-center sm:my-10">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-[var(--radius-lg)] bg-[var(--accent)] text-lg font-bold text-white shadow-[0_18px_44px_-18px_rgba(139,108,255,0.9)]">
                  CX
                </div>
                <h2 className="display-3 mt-5">How can I help you today?</h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--text-muted)]">
                  Ask about our services, process, pricing or careers — or any general question.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-2 text-left sm:grid-cols-2">
                  {STARTER_PROMPTS.map((prompt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="card-flat px-3 py-2.5 text-left text-xs text-[var(--text-soft)]"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              currentConv.messages.map((msg, idx) => {
                const isLast = idx === currentConv.messages.length - 1;
                // The final assistant turn is the one being filled in while a
                // request is in flight — it owns the thinking/streaming state.
                const isPending = isGenerating && isLast && msg.role === 'assistant';
                const isWaiting = isPending && !msg.content;
                const isWriting = isPending && !!msg.content;

                return (
                  <div
                    key={idx}
                    className={`mx-auto flex max-w-3xl flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <span className="mb-1 px-1 text-[10px] font-medium text-[var(--text-dim)]">
                      {msg.role === 'user' ? 'You' : 'Clarivex AI'}
                    </span>
                    <div
                      className={`max-w-[92%] rounded-[var(--radius-lg)] px-4 py-3 text-[13px] leading-relaxed transition-colors sm:max-w-[88%] ${
                        msg.role === 'user'
                          ? 'border border-[var(--line-accent)] bg-[var(--tint-accent)] text-[var(--text)]'
                          : isPending
                            ? 'border border-[var(--line-accent)] bg-[var(--surface)] text-[var(--text-soft)] shadow-[var(--shadow-sm)]'
                            : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--text-soft)]'
                      }`}
                    >
                      {msg.role === 'assistant' ? (
                        isWaiting ? (
                          <div className="flex items-center gap-2.5">
                            <span className="thinking-dots" aria-hidden="true">
                              <span className="thinking-dot" />
                              <span className="thinking-dot" />
                              <span className="thinking-dot" />
                            </span>
                            <span className="text-[13px] text-[var(--text-muted)]">
                              {PENDING_LABELS[mode] ?? 'Thinking'}
                              <span className="animate-caret">…</span>
                            </span>
                            {elapsed > 0 && (
                              <span className="ml-auto shrink-0 text-[11px] tabular-nums text-[var(--text-dim)]">
                                {elapsed}s
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="relative">
                            <Markdown content={msg.content} />
                            {isWriting && <span className="stream-caret" aria-hidden="true" />}
                          </div>
                        )
                      ) : (
                        <div className="whitespace-pre-wrap break-anywhere">{msg.content}</div>
                      )}

                      {msg.role === 'assistant' && !isPending && (
                        <div className="mt-3 flex items-center gap-3 border-t border-[var(--line-soft)] pt-2 text-[11px] text-[var(--text-muted)]">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.content, idx)}
                            className="flex items-center gap-1 transition-colors hover:text-[var(--text)]"
                          >
                            {copiedId === idx ? (
                              <>
                                <Check className="h-3 w-3 text-[var(--accent-3)]" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={handleRegenerate}
                            className="flex items-center gap-1 transition-colors hover:text-[var(--text)]"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Regenerate
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Composer */}
          <div className="shrink-0 px-3 pb-3 pt-2 sm:px-6 sm:pb-4">
            <div className="mx-auto max-w-3xl rounded-[var(--radius-lg)] border border-[var(--line-strong)] bg-[var(--surface)] p-2.5 shadow-[var(--shadow-md)]">
              {files.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2 border-b border-[var(--line-soft)] pb-2">
                  {files.map((f, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--line-accent)] bg-[var(--tint-accent)] px-2 py-1 text-xs text-[var(--text-soft)]"
                    >
                      <span className="max-w-[140px] truncate">{f.name}</span>
                      <button
                        type="button"
                        onClick={() => removeFile(i)}
                        className="hover:text-[var(--danger)]"
                        aria-label={`Remove ${f.name}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={e => {
                  setInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Ask anything — Clarivex.AI questions or general knowledge…"
                className="max-h-40 w-full resize-none border-0 bg-transparent px-1 text-[13px] text-[var(--fg)] outline-none placeholder:text-[var(--faint)]"
                aria-label="Message"
              />

              <div className="mt-1 flex items-center justify-between gap-2 border-t border-[var(--line-soft)] pt-2">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".txt,.md,.csv,.json,.log,.xml,.html,.css,.js,.ts,.py,.java,.sql,.pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.webp,.gif"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Attach files"
                    title="Attach files"
                    className="flex items-center gap-1 rounded-[var(--radius-sm)] px-1.5 py-1 text-xs text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Attach</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsTranscribeModalOpen(true)}
                    className="flex items-center gap-1 rounded-[var(--radius-sm)] px-1.5 py-1 text-xs text-[var(--accent-soft)] transition-colors hover:bg-[var(--surface-2)]"
                    aria-label="Voice input"
                    title="Voice input using your browser's speech recognition"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Voice</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleModeChange(mode === 'research' ? 'general' : 'research')}
                    aria-pressed={mode === 'research'}
                    aria-label="Research mode"
                    title="Research mode"
                    className={`flex items-center gap-1 rounded-[var(--radius-sm)] px-1.5 py-1 text-xs transition-colors ${
                      mode === 'research'
                        ? 'bg-[var(--tint-cyan)] font-semibold text-[var(--accent-2)]'
                        : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
                    }`}
                  >
                    <Globe className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Research</span>
                  </button>

                  {files.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFiles([])}
                      className="text-[11px] text-[var(--text-dim)] hover:text-[var(--text)]"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {isGenerating ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    className="flex shrink-0 items-center gap-1 rounded-[var(--radius-sm)] border border-[rgba(255,107,107,0.3)] bg-[rgba(255,107,107,0.1)] px-2.5 py-1.5 text-xs font-medium text-[var(--danger)]"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    Stop
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSend()}
                    disabled={!input.trim() && files.length === 0}
                    aria-label="Send message"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-[var(--accent)] text-white transition-all hover:bg-[var(--accent-deep)] disabled:opacity-30"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
            <p className="mt-2 text-center text-[10px] text-[var(--text-dim)]">
              Clarivex AI can make mistakes. Verify important details.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
