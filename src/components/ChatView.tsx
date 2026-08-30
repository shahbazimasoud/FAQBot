import React, { useState, useEffect, useRef } from "react";
import {
  ChatMessage,
  Citation,
  User,
  ClearanceLevel,
} from "../types";
import {
  Send,
  Bot,
  User as UserIcon,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Clock,
  Sparkles,
  BookOpen,
  FileText,
  AlertTriangle,
  History,
  Plus,
  CheckCircle2,
  Trash2,
  Edit2,
  Cpu,
  Layers,
  ChevronDown,
  MessageSquare,
  Search,
} from "lucide-react";

interface ChatViewProps {
  currentUser: User;
}

interface ConversationItem {
  id: string;
  title: string;
  created_at: string;
  message_count?: number;
}

export const ChatView: React.FC<ChatViewProps> = ({ currentUser }) => {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome_1",
      role: "assistant",
      content: `سلام ${currentUser.fullName}! من دستیار هوشمند پایگاه دانش سازمانی (FAQBot) هستم.\n\nتمامی پاسخ‌های من منحصراً و مستقیماً از **اسناد، آیین‌نامه‌ها و مدارک سازمانی (/opt/documents)** استخراج می‌شوند. در صورتی که پرسش شما در مدارک رسمی موجود نباشد، از حدس و گمان خودداری نموده و عدم وجود پاسخ را اعلام می‌دارم.`,
      created_at: new Date().toISOString(),
      model: "qwen2.5:7b",
      citations: [],
    },
  ]);
  const [inputQuery, setInputQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const [clearanceFilter, setClearanceFilter] = useState<ClearanceLevel>(currentUser.accessLevel);
  const [activeModel, setActiveModel] = useState<string>("qwen2.5:7b");
  const [availableModels, setAvailableModels] = useState<Array<{ name: string; title: string }>>([
    { name: "qwen2.5:7b", title: "Qwen 2.5 (7B Instruct - پیش‌فرض فارسی)" },
    { name: "llama3.2:3b", title: "Llama 3.2 (3B - پرسرعت و سبک)" },
    { name: "deepseek-r1:8b", title: "DeepSeek R1 (8B - استنتاج عمیق)" },
    { name: "mistral:7b", title: "Mistral 7B Instruct" },
  ]);
  const [isChangingModel, setIsChangingModel] = useState(false);
  const [searchHistoryTerm, setSearchHistoryTerm] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchConversations = async () => {
    try {
      const res = await fetch("/api/chat/conversations");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setConversations(data);
          if (!currentConversationId && data.length > 0) {
            loadConversation(data[0].id);
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadConversation = async (convId: string) => {
    try {
      setCurrentConversationId(convId);
      const res = await fetch(`/api/chat/conversations/${convId}/messages`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setMessages(data);
        } else {
          setMessages([
            {
              id: `welcome_${convId}`,
              role: "assistant",
              content: `سلام ${currentUser.fullName}! شما در حال مشاهده جلسه گفتگوی ذخیره‌شده هستید. هر پرسشی دارید مطرح نمایید.`,
              created_at: new Date().toISOString(),
              model: activeModel,
              citations: [],
            },
          ]);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const startNewConversation = async () => {
    try {
      const res = await fetch("/api/chat/conversations/new", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: `گفتگوی جدید #${conversations.length + 1}` }),
      });
      if (res.ok) {
        const newConv = await res.json();
        setConversations((prev) => [newConv, ...prev.filter((c) => c.id !== newConv.id)]);
        setCurrentConversationId(newConv.id);
        setMessages([
          {
            id: `welcome_${Date.now()}`,
            role: "assistant",
            content: `سلام ${currentUser.fullName}! صفحه گفتگوی جدید («${newConv.title}») ایجاد شد.\n\nاین گفتگو در یک جلسه مستقل ثبت می‌شود و گفتگوهای قبلی شما کاملاً در تاریخچه محفوظ مانده‌اند. هر سؤالی از آیین‌نامه‌ها دارید بفرمایید.`,
            created_at: new Date().toISOString(),
            model: activeModel,
            citations: [],
          },
        ]);
      }
    } catch (e) {
      console.error(e);
      // Fallback client session
      const fallbackId = `conv_${Date.now()}`;
      const fallbackItem: ConversationItem = {
        id: fallbackId,
        title: `گفتگوی جدید #${conversations.length + 1}`,
        created_at: new Date().toISOString(),
        message_count: 0,
      };
      setConversations((prev) => [fallbackItem, ...prev]);
      setCurrentConversationId(fallbackId);
      setMessages([
        {
          id: `welcome_${Date.now()}`,
          role: "assistant",
          content: `سلام ${currentUser.fullName}! صفحه گفتگوی جدید ایجاد شد.`,
          created_at: new Date().toISOString(),
          model: activeModel,
          citations: [],
        },
      ]);
    }
  };

  const handleDeleteConversation = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("آیا از حذف این جلسه گفتگو از حافظه و دیتابیس اطمینان دارید؟")) return;
    try {
      await fetch(`/api/chat/conversations/${convId}`, { method: "DELETE" });
      const remaining = conversations.filter((c) => c.id !== convId);
      setConversations(remaining);
      if (currentConversationId === convId) {
        if (remaining.length > 0) {
          loadConversation(remaining[0].id);
        } else {
          startNewConversation();
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchOllamaStatus = async () => {
    try {
      const res = await fetch("/api/models/ollama/status");
      if (res.ok) {
        const data = await res.json();
        if (data.selected_model) setActiveModel(data.selected_model);
        if (Array.isArray(data.available_models) && data.available_models.length > 0) {
          const list = data.available_models.map((m: string) => ({
            name: m,
            title:
              m === "qwen2.5:7b"
                ? "Qwen 2.5 (7B - پیشنهادی)"
                : m === "llama3.2:3b"
                ? "Llama 3.2 (3B - پرسرعت)"
                : m === "deepseek-r1:8b"
                ? "DeepSeek R1 (8B - استنتاج)"
                : m,
          }));
          setAvailableModels(list);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchOllamaStatus();
    fetchConversations();
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  useEffect(() => {
    setClearanceFilter(currentUser.accessLevel);
  }, [currentUser]);

  const handleModelChange = async (newModel: string) => {
    setActiveModel(newModel);
    setIsChangingModel(true);
    try {
      await fetch("/api/models/ollama/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model_name: newModel }),
      });
    } catch (e) {
      console.error(e);
    } finally {
      setIsChangingModel(false);
    }
  };

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `msg_${Date.now()}_u`,
      role: "user",
      content: textToSend,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputQuery("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: textToSend,
          conversation_id: currentConversationId,
          clearance_override: clearanceFilter,
          model_override: activeModel,
        }),
      });

      const data = await res.json();
      if (data.conversation_id) {
        if (!currentConversationId || currentConversationId !== data.conversation_id) {
          setCurrentConversationId(data.conversation_id);
        }
        fetchConversations();
      }

      const assistantMessage: ChatMessage = {
        id: data.message_id || `msg_${Date.now()}_a`,
        role: "assistant",
        content: data.answer,
        confidence_score: data.confidence_score,
        is_refused: data.is_refused,
        latency_ms: data.latency_ms,
        model: data.model || activeModel,
        created_at: new Date().toISOString(),
        citations: data.citations || [],
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "assistant",
          content: "خطا در برقراری ارتباط با موتور هوش مصنوعی و پایگاه برداری Qdrant.",
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const samplePrompts = [
    {
      title: "قوانین ساعت کاری و مرخصی",
      query: "ساعات کاری رسمی سازمان و میزان مرخصی استحقاقی سالانه چقدر است؟",
      category: "منابع انسانی",
    },
    {
      title: "امنیت رمز عبور و تجهیزات فلش",
      query: "دستورالعمل انتخاب رمز عبور و اتصال حافظه فلش مموری چیست؟",
      category: "امنیت فناوری اطلاعات",
    },
    {
      title: "سقف تنخواه و پرداخت مالی",
      query: "حداکثر سقف مجاز پرداخت نقدی از محل تنخواه برای فاکتورها چقدر است؟",
      category: "امور مالی",
    },
    {
      title: "تست ضدتوهم (سؤال ناموجود)",
      query: "فرمول شیمیایی سوخت راکت فضاپیمای آپولو ۱۱ چیست؟",
      category: "Anti-Hallucination Gate",
    },
  ];

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchHistoryTerm.toLowerCase())
  );

  return (
    <div className="flex-1 flex overflow-hidden bg-slate-50">
      {/* Persisted Conversation History Sidebar (Desktop) */}
      <div className="w-72 bg-white border-l border-slate-200 hidden md:flex flex-col justify-between shrink-0 shadow-xs">
        <div className="p-4 space-y-3 flex-1 overflow-y-auto">
          {/* Header & New Chat Button */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
              <History className="w-4 h-4 text-blue-600" />
              <span>جلسات گفتگو (Sessions)</span>
            </div>
            <button
              onClick={startNewConversation}
              className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition cursor-pointer"
              title="ایجاد گفتگوی جدید"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={startNewConversation}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2.5 rounded-xl transition cursor-pointer shadow-md shadow-blue-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>ایجاد گفتگوی جدید (New Chat)</span>
          </button>

          {/* Search Conversations */}
          {conversations.length > 3 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchHistoryTerm}
                onChange={(e) => setSearchHistoryTerm(e.target.value)}
                placeholder="جستجو در گفتگوها..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-8 pl-3 py-1.5 text-xs text-slate-800 outline-none focus:bg-white focus:border-blue-500"
              />
            </div>
          )}

          {/* Conversations List */}
          <div className="space-y-1.5 pt-1">
            <div className="text-[11px] font-semibold text-slate-400 px-1">تاریخچه ذخیره‌شده:</div>
            {filteredConversations.length === 0 ? (
              <div className="text-xs text-slate-400 p-4 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                گفتگویی یافت نشد.
              </div>
            ) : (
              filteredConversations.map((c) => {
                const isActive = c.id === currentConversationId;
                return (
                  <div
                    key={c.id}
                    onClick={() => loadConversation(c.id)}
                    className={`group w-full text-right p-3 rounded-2xl text-xs transition flex items-center justify-between gap-2 cursor-pointer border ${
                      isActive
                        ? "bg-blue-50/90 border-blue-200 text-blue-900 font-bold shadow-2xs"
                        : "bg-white hover:bg-slate-50 border-slate-200/70 text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold flex items-center gap-1.5">
                        <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-blue-600" : "text-slate-400"}`} />
                        <span className="truncate">{c.title || "گفتگوی بدون عنوان"}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-1 pr-5">
                        {new Date(c.created_at).toLocaleDateString("fa-IR")}
                      </div>
                    </div>

                    <button
                      onClick={(e) => handleDeleteConversation(c.id, e)}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-rose-100 text-rose-600 rounded-lg transition cursor-pointer shrink-0"
                      title="حذف این گفتگو"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="p-3 border-t border-slate-100 bg-slate-50/70 text-[11px] text-slate-500 font-medium flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>پایگاه محلی SQLite / JSON</span>
          </div>
          <span className="font-mono text-slate-400">{conversations.length} جلسه</span>
        </div>
      </div>

      {/* Main Chat Conversation Area */}
      <div className="flex-1 flex flex-col justify-between overflow-hidden">
        {/* Top Session Tabs & Model Selector Bar */}
        <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs">
          {/* Quick Active Sessions Navigation Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1 sm:pb-0">
            <button
              onClick={startNewConversation}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1.5 rounded-xl cursor-pointer shadow-2xs shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ گفتگوی جدید</span>
            </button>

            <div className="h-4 w-px bg-slate-200 mx-1 shrink-0"></div>

            {/* Session Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {conversations.slice(0, 4).map((c) => {
                const isActive = c.id === currentConversationId;
                return (
                  <button
                    key={c.id}
                    onClick={() => loadConversation(c.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium text-xs whitespace-nowrap transition cursor-pointer border ${
                      isActive
                        ? "bg-slate-900 text-white border-slate-900 font-bold shadow-2xs"
                        : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                    }`}
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span className="max-w-[120px] truncate">{c.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* AI Model Selector */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 text-slate-700 px-2.5 py-1 rounded-xl font-semibold text-[11px]">
              <Cpu className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>مدل استنتاج:</span>
            </div>

            <div className="relative">
              <select
                value={activeModel}
                onChange={(e) => handleModelChange(e.target.value)}
                className="appearance-none bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold rounded-xl py-1.5 pl-7 pr-2.5 outline-none cursor-pointer focus:border-blue-500 transition shadow-2xs"
              >
                {availableModels.map((m) => (
                  <option key={m.name} value={m.name}>
                    {m.title}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute left-2 top-1/2 -translate-y-1/2" />
            </div>

            {isChangingModel && (
              <span className="text-[10px] text-blue-600 animate-pulse font-medium">
                در حال اعمال...
              </span>
            )}
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 space-y-6">
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex gap-3 sm:gap-4 max-w-4xl ${
                  isUser ? "mr-auto flex-row-reverse" : "ml-auto flex-row"
                }`}
              >
                {/* Avatar Icon */}
                <div
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center text-xs font-bold shrink-0 shadow-2xs ${
                    isUser
                      ? "bg-slate-900 text-white"
                      : "bg-gradient-to-tr from-blue-600 to-indigo-600 text-white"
                  }`}
                >
                  {isUser ? (
                    <UserIcon className="w-4 h-4" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                </div>

                {/* Message Bubble Card */}
                <div
                  className={`space-y-2.5 max-w-[85%] rounded-3xl p-5 border text-xs sm:text-sm leading-relaxed ${
                    isUser
                      ? "bg-slate-900 text-white border-slate-800 rounded-tr-xs shadow-md"
                      : msg.is_refused
                      ? "bg-amber-50 text-slate-900 border-amber-200 rounded-tl-xs shadow-xs"
                      : "bg-white text-slate-900 border-slate-200 rounded-tl-xs shadow-xs"
                  }`}
                >
                  {/* Assistant Meta Badge */}
                  {!isUser && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 text-[11px] font-medium">
                      <div className="flex items-center gap-2 text-slate-500 font-mono">
                        <Cpu className="w-3.5 h-3.5 text-blue-600" />
                        <span>{msg.model || activeModel}</span>
                        {msg.latency_ms && (
                          <span className="text-slate-400">
                            • {(msg.latency_ms / 1000).toFixed(2)}s
                          </span>
                        )}
                      </div>

                      {msg.confidence_score !== undefined && (
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-md font-mono font-bold text-[10px] ${
                              msg.confidence_score > 0.65
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                          >
                            تطابق معنایی: {(msg.confidence_score * 100).toFixed(0)}%
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Refusal Notice */}
                  {msg.is_refused && (
                    <div className="flex items-center gap-2 text-amber-800 font-bold bg-amber-100/60 p-2.5 rounded-xl border border-amber-200 text-xs">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>قانون استنتاج امن (عدم وجود سند رسمی در /opt/documents)</span>
                    </div>
                  )}

                  {/* Message Content */}
                  <div className="whitespace-pre-wrap font-sans text-xs sm:text-[13px] leading-relaxed">
                    {msg.content}
                  </div>

                  {/* Grounding Citations */}
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                        <span>منابع و مستندات رسمی سازمانی (Citations):</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {msg.citations.map((c, idx) => (
                          <button
                            key={idx}
                            onClick={() => setSelectedCitation(c)}
                            className="bg-blue-50/70 hover:bg-blue-100/80 border border-blue-200/90 text-blue-800 text-xs px-3 py-1.5 rounded-xl font-medium transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
                          >
                            <FileText className="w-3.5 h-3.5 text-blue-600" />
                            <span className="font-bold">{c.documentTitle || c.document_title}</span>
                            {c.section && (
                              <span className="text-[10px] text-blue-600 bg-blue-100 px-1.5 py-0.5 rounded-md">
                                {c.section}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div
                    className={`text-[10px] pt-1 font-mono ${
                      isUser ? "text-slate-400 text-left" : "text-slate-400 text-right"
                    }`}
                  >
                    {new Date(msg.created_at).toLocaleTimeString("fa-IR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex gap-4 max-w-4xl ml-auto">
              <div className="w-9 h-9 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-2xs animate-pulse">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white border border-slate-200 rounded-3xl rounded-tl-xs p-4 shadow-xs flex items-center gap-3">
                <div className="flex gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-blue-600 animate-bounce"></div>
                  <div
                    className="w-2 h-2 rounded-full bg-blue-600 animate-bounce"
                    style={{ animationDelay: "0.15s" }}
                  ></div>
                  <div
                    className="w-2 h-2 rounded-full bg-blue-600 animate-bounce"
                    style={{ animationDelay: "0.3s" }}
                  ></div>
                </div>
                <span className="text-xs text-slate-500 font-medium">
                  جستجوی برداری در اسناد سازمانی و استنتاج پاسخ توسط {activeModel}...
                </span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Query Input Area */}
        <div className="bg-white border-t border-slate-200 p-4 sm:p-5 space-y-3 shadow-lg">
          {/* Quick Prompts */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar">
            <span className="text-slate-400 font-medium whitespace-nowrap flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-500" />
              پرسش‌های نمونه:
            </span>
            {samplePrompts.map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(p.query)}
                className="whitespace-nowrap bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 px-3 py-1 rounded-lg transition cursor-pointer font-medium"
              >
                {p.title}
              </button>
            ))}
          </div>

          {/* Main Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex gap-2.5 items-center"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="سؤال سازمانی خود را بپرسید (مثال: سقف هزینه تنخواه بدون نیاز به تأییدیه چقدر است؟)..."
              disabled={isLoading}
              className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-xs md:text-sm text-slate-900 outline-none focus:bg-white focus:border-blue-500 transition shadow-2xs font-medium"
            />
            <button
              type="submit"
              disabled={!inputQuery.trim() || isLoading}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-5 py-3 rounded-xl font-bold transition flex items-center gap-2 cursor-pointer shadow-md shadow-blue-500/20 shrink-0"
            >
              <Send className="w-4 h-4 rotate-180" />
              <span className="hidden sm:inline">ارسال پرسش</span>
            </button>
          </form>
        </div>
      </div>

      {/* Citation Inspector Side Drawer (When a citation is clicked) */}
      {selectedCitation && (
        <div className="w-80 md:w-96 bg-white border-r border-slate-200 p-5 space-y-4 overflow-y-auto flex flex-col justify-between shadow-xl animate-in slide-in-from-left duration-200">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-xs">
                <FileText className="w-4 h-4 text-blue-600" />
                <span>بررسی منبع و سند رسمی</span>
              </div>
              <button
                onClick={() => setSelectedCitation(null)}
                className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-900 leading-tight">
                {selectedCitation.documentTitle || selectedCitation.document_title}
              </div>
              <div className="text-[11px] text-slate-500 font-medium">
                بخش: <span className="text-blue-600 font-bold">{selectedCitation.section || "عمومی"}</span>
                {selectedCitation.pageNumber && ` • صفحه ${selectedCitation.pageNumber}`}
              </div>
            </div>

            {selectedCitation.relevanceScore !== undefined && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-between text-xs">
                <span className="text-emerald-800 font-medium">ضریب تطابق معنایی در وکتور دیتابیس:</span>
                <span className="font-mono font-bold text-emerald-700">
                  {((selectedCitation.relevanceScore || 0) * 100).toFixed(1)}%
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-700">متن استخراج‌شده از سند:</div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap font-sans">
                {selectedCitation.snippet}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <button
              onClick={() => setSelectedCitation(null)}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
            >
              بستن پنجره منبع
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
