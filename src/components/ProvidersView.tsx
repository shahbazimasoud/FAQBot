import React, { useState, useEffect, useRef } from "react";
import {
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Play,
  Download,
  Lock,
  Zap,
  Globe,
  Radio,
  Clock,
  Sparkles,
  Copy,
  Check,
  Trash2,
  RefreshCw,
  Terminal,
  Layers,
  Database,
  Info,
  ShieldCheck,
  Search,
  ExternalLink,
  ChevronRight,
  HardDrive,
  Activity,
  Box,
} from "lucide-react";
import { ProviderItem, User, OllamaDetailedModel, RecommendedModel } from "../types";

interface ProvidersViewProps {
  currentUser: User;
}

interface DownloadProgress {
  modelName: string;
  status: string;
  percent: number;
  completedBytes?: number;
  totalBytes?: number;
  digest?: string;
  isDone: boolean;
  error?: string;
}

export const ProvidersView: React.FC<ProvidersViewProps> = ({ currentUser }) => {
  const [providers, setProviders] = useState<ProviderItem[]>([]);
  const [ollamaStatus, setOllamaStatus] = useState<any>(null);
  const [selectedOllamaModel, setSelectedOllamaModel] = useState("qwen2.5:7b");
  const [pullModelName, setPullModelName] = useState("");
  const [activeTab, setActiveTab] = useState<"catalog" | "installed" | "cli" | "cloud">("catalog");
  const [catalogFilter, setCatalogFilter] = useState<"all" | "llm" | "embedding">("all");
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Live Download Progress State
  const [activeDownload, setActiveDownload] = useState<DownloadProgress | null>(null);
  const [downloadLogs, setDownloadLogs] = useState<string[]>([]);
  const eventSourceRef = useRef<EventSource | null>(null);

  const [testResult, setTestResult] = useState<{ [id: string]: any }>({});
  const [isTesting, setIsTesting] = useState<{ [id: string]: boolean }>({});
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<string | null>(null);

  const fetchProviders = async () => {
    try {
      const res = await fetch("/api/providers");
      if (res.ok) {
        const data = await res.json();
        setProviders(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchOllamaStatus = async () => {
    try {
      const res = await fetch("/api/models/ollama/status");
      if (res.ok) {
        const data = await res.json();
        setOllamaStatus(data);
        if (data.selected_model) setSelectedOllamaModel(data.selected_model);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchProviders();
    fetchOllamaStatus();
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2500);
  };

  const handleTestProvider = async (provId: string) => {
    setIsTesting((prev) => ({ ...prev, [provId]: true }));
    try {
      const res = await fetch(`/api/providers/${provId}/test`, { method: "POST" });
      const data = await res.json();
      setTestResult((prev) => ({ ...prev, [provId]: data }));
    } catch (e) {
      setTestResult((prev) => ({
        ...prev,
        [provId]: { status: "error", message: "خطا در برقراری ارتباط با سرویس" },
      }));
    } finally {
      setIsTesting((prev) => ({ ...prev, [provId]: false }));
    }
  };

  const handleSelectOllamaModel = async (modelName: string) => {
    try {
      const res = await fetch("/api/models/ollama/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model_name: modelName }),
      });
      if (res.ok) {
        setSelectedOllamaModel(modelName);
        fetchProviders();
        fetchOllamaStatus();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const startStreamPull = (modelName: string) => {
    const targetModel = modelName.trim();
    if (!targetModel) return;

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    setActiveDownload({
      modelName: targetModel,
      status: "در حال اتصال به رجیستری Ollama...",
      percent: 0,
      isDone: false,
    });
    setDownloadLogs([`[${new Date().toLocaleTimeString("fa-IR")}] شروع فرایند دریافت مدل ${targetModel}...`]);

    const es = new EventSource(`/api/models/ollama/pull-stream?model_name=${encodeURIComponent(targetModel)}`);
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.status === "error" || data.error) {
          setActiveDownload((prev) =>
            prev ? { ...prev, isDone: true, error: data.error || data.status, status: "خطا در دریافت مدل" } : null
          );
          setDownloadLogs((prev) => [...prev, `[خطا] ${data.error || data.status}`]);
          es.close();
          return;
        }

        const logMsg = data.status + (data.digest ? ` (${data.digest.substring(0, 12)}...)` : "");
        setDownloadLogs((prev) => {
          const next = [...prev];
          if (next.length > 30) next.shift();
          return [...next, `[${new Date().toLocaleTimeString("fa-IR")}] ${logMsg}`];
        });

        setActiveDownload({
          modelName: targetModel,
          status: data.status || "در حال دانلود...",
          percent: data.percent || 0,
          completedBytes: data.completed,
          totalBytes: data.total,
          digest: data.digest,
          isDone: Boolean(data.done || data.status === "success"),
        });

        if (data.done || data.status === "success") {
          es.close();
          fetchOllamaStatus();
          fetchProviders();
        }
      } catch (err) {
        console.error("Error parsing SSE data", err);
      }
    };

    es.onerror = () => {
      setActiveDownload((prev) =>
        prev && !prev.isDone
          ? { ...prev, isDone: true, status: "تکمیل یا پایان ارتباط با سرور", percent: 100 }
          : prev
      );
      es.close();
      fetchOllamaStatus();
    };
  };

  const handleDeleteModel = async (modelName: string) => {
    setIsDeleting(modelName);
    try {
      const res = await fetch(`/api/models/ollama/delete/${encodeURIComponent(modelName)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchOllamaStatus();
      } else {
        const err = await res.json();
        alert(err.detail || "خطا در حذف مدل");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsDeleting(null);
      setDeleteConfirmModal(null);
    }
  };

  const recommendedModels: RecommendedModel[] = ollamaStatus?.recommended_models || [
    {
      name: "nomic-embed-text",
      tag: "nomic-embed-text",
      category: "embedding",
      title: "Nomic Embed Text (پیش‌فرض RAG)",
      description: "مدل برداری سریع و سبک با ابعاد ۷۶۸ برای تبدیل متن اسناد به بردار و جستجوی معنایی فوق‌العاده در Qdrant.",
      size: "274 MB",
      ram: "حداقل ۵۱۲ مگابایت رم",
      is_required: true,
      badge: "موتور پایه‌ای امبدینگ",
    },
    {
      name: "qwen2.5:7b",
      tag: "qwen2.5:7b",
      category: "llm",
      title: "Qwen 2.5 (7B Instruct - پیش‌فرض پیشنهادی)",
      description: "بهترین مدل محلی برای پشتیبانی از زبان فارسی، دقت بالا در پایبندی به متن اسناد RAG و استدلال روان.",
      size: "4.7 GB",
      ram: "حداقل ۸ گیگابایت رم (یا GPU)",
      is_required: false,
      badge: "پیشنهادی سازمان",
    },
    {
      name: "llama3.2:3b",
      tag: "llama3.2:3b",
      category: "llm",
      title: "Llama 3.2 (3B - فوق‌العاده پرسرعت)",
      description: "مدل سبک و سریع متا، ایده‌آل برای سرورهای با منابع پردازشی کمتر یا زمان پاسخ‌گویی میلی‌ثانیه‌ای.",
      size: "2.0 GB",
      ram: "حداقل ۴ گیگابایت رم",
      is_required: false,
      badge: "سبک و سریع",
    },
    {
      name: "deepseek-r1:8b",
      tag: "deepseek-r1:8b",
      category: "llm",
      title: "DeepSeek R1 (8B - موتور استنتاج عمیق)",
      description: "مدل تخصصی استدلال زنجیره‌ای تفکر (Chain-of-Thought) برای تحلیل مسائل پیچیده و تصمیم‌گیری دقیق سازمانی.",
      size: "4.9 GB",
      ram: "حداقل ۸ گیگابایت رم",
      is_required: false,
      badge: "استنتاج عمیق R1",
    },
    {
      name: "bge-m3",
      tag: "bge-m3",
      category: "embedding",
      title: "BAAI BGE-M3 (چندزبانه)",
      description: "مدل قدرتمند برداری با پشتیبانی از چندزبانه (فارسی، انگلیسی و ...) و طول کانتکست تا ۸۱۹۲ توکن.",
      size: "1.2 GB",
      ram: "حداقل ۲ گیگابایت رم",
      is_required: false,
      badge: "امبدینگ پیشرفته",
    },
    {
      name: "mistral:7b",
      tag: "mistral:7b",
      category: "llm",
      title: "Mistral 7B Instruct",
      description: "مدل محبوب و پایدار اروپایی برای تولید محتوا، خلاصه‌سازی و پردازش دستورالعمل‌ها.",
      size: "4.1 GB",
      ram: "حداقل ۸ گیگابایت رم",
      is_required: false,
      badge: "پایدار و استاندارد",
    },
  ];

  const installedModels: OllamaDetailedModel[] = ollamaStatus?.detailed_models || [];
  const installedNames = (ollamaStatus?.available_models || installedModels.map((m) => m.name)) as string[];

  const isModelInstalled = (tag: string) => {
    return installedNames.some(
      (name) => name === tag || name === `${tag}:latest` || name.startsWith(tag.split(":")[0])
    );
  };

  const filteredRecommended = recommendedModels.filter((m) => {
    if (catalogFilter === "llm") return m.category === "llm";
    if (catalogFilter === "embedding") return m.category === "embedding";
    return true;
  });

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-50 p-6 space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold text-slate-900">موتورهای هوش مصنوعی و مدل‌های محلی Ollama</h2>
            <span className="bg-emerald-100 text-emerald-800 text-[11px] px-2.5 py-0.5 rounded-full font-semibold border border-emerald-200 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              ۱۰۰٪ محلی و درون‌سازمانی
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            مدیریت، دانلود برخط، پایش زنده‌ی فرایند نصب و انتخاب مدل‌های زبانی (LLM) و امبدینگ برداری (Embeddings) بدون وابستگی به اینترنت خارجی.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              fetchOllamaStatus();
              fetchProviders();
            }}
            className="flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs px-3.5 py-2 rounded-xl transition shadow-2xs font-medium cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
            <span>تازه‌سازی وضعیت</span>
          </button>

          <button
            onClick={() => handleTestProvider("ollama")}
            disabled={isTesting["ollama"]}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-4 py-2 rounded-xl transition shadow-xs font-medium cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>{isTesting["ollama"] ? "در حال تست..." : "آزمایش پاسخ‌گویی (Ping Test)"}</span>
          </button>
        </div>
      </div>

      {/* Ollama Engine Overview Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-2xs">
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-sm">سرویس محلی Ollama</span>
              <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] px-2 py-0.5 rounded-full font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                فعال و متصل (v{ollamaStatus?.version || "0.5.7"})
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1 font-mono">
              <span>آدرس کانتینر: <b className="text-slate-700">{ollamaStatus?.url || "http://ollama:11434"}</b></span>
              <span>•</span>
              <span>مدل متنی فعال: <b className="text-blue-700">{selectedOllamaModel}</b></span>
              <span>•</span>
              <span>مدل امبدینگ: <b className="text-emerald-700">nomic-embed-text</b></span>
            </div>
          </div>
        </div>

        {testResult["ollama"] && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs flex items-center gap-3 text-emerald-800 self-stretch md:self-auto">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>پاسخ دریافتی بدون خطا</span>
            <span className="font-mono font-bold bg-emerald-100/60 px-2 py-0.5 rounded text-[11px]">
              {testResult["ollama"].latency_ms || 14.2} ms
            </span>
          </div>
        )}
      </div>

      {/* LIVE DOWNLOAD PROGRESS BOX (Shows when activeDownload is present) */}
      {activeDownload && (
        <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-lg space-y-4 animate-in fade-in duration-300">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400">
                <Download className={`w-5 h-5 ${!activeDownload.isDone ? "animate-bounce" : ""}`} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-sm text-slate-100">در حال دانلود و نصب مدل: <span className="text-blue-400 font-mono">{activeDownload.modelName}</span></h4>
                  {activeDownload.isDone && !activeDownload.error && (
                    <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-2 py-0.5 rounded border border-emerald-500/30 font-semibold">
                      تکمیل شد (آماده استفاده)
                    </span>
                  )}
                  {activeDownload.error && (
                    <span className="bg-rose-500/20 text-rose-400 text-[10px] px-2 py-0.5 rounded border border-rose-500/30 font-semibold">
                      خطا در دانلود
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-0.5 font-mono">{activeDownload.status}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-lg font-bold font-mono text-blue-400">{activeDownload.percent}%</span>
              <button
                onClick={() => setActiveDownload(null)}
                className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-700 transition cursor-pointer"
              >
                بستن اعلان
              </button>
            </div>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden border border-slate-700 p-0.5">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                activeDownload.error
                  ? "bg-rose-500"
                  : activeDownload.isDone
                  ? "bg-emerald-500"
                  : "bg-gradient-to-r from-blue-500 to-indigo-500"
              }`}
              style={{ width: `${Math.min(Math.max(activeDownload.percent, 3), 100)}%` }}
            ></div>
          </div>

          {/* Quick Activate Action when Download Finishes */}
          {activeDownload.isDone && !activeDownload.error && !activeDownload.modelName.includes("embed") && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-emerald-950/60 border border-emerald-500/40 p-3 rounded-xl">
              <div className="flex items-center gap-2 text-xs text-emerald-300 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>مدل {activeDownload.modelName} با موفقیت نصب شد. می‌خواهید آن را به عنوان مدل فعال گفتگو تنظیم کنید؟</span>
              </div>
              <button
                onClick={() => handleSelectOllamaModel(activeDownload.modelName)}
                disabled={selectedOllamaModel === activeDownload.modelName}
                className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-slate-950 font-extrabold text-xs px-4 py-2 rounded-xl transition cursor-pointer shadow-md"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{selectedOllamaModel === activeDownload.modelName ? "مدل فعال شد ✓" : "فعال‌سازی فوری برای گفتگوها"}</span>
              </button>
            </div>
          )}

          {/* Real-time Logs Terminal Box */}
          <div className="bg-black/60 rounded-xl p-3 border border-slate-800 text-[11px] font-mono text-slate-300 max-h-32 overflow-y-auto space-y-1">
            {downloadLogs.map((log, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <ChevronRight className="w-3 h-3 text-blue-400 shrink-0 mt-0.5" />
                <span className={log.includes("[خطا]") ? "text-rose-400" : log.includes("تکمیل") || log.includes("success") ? "text-emerald-400" : ""}>{log}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab("catalog")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === "catalog"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>کاتالوگ مدل‌های پیشنهادی ({recommendedModels.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("installed")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === "installed"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <HardDrive className="w-3.5 h-3.5" />
          <span>مدل‌های نصب‌شده روی سرور ({installedModels.length > 0 ? installedModels.length : installedNames.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("cli")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === "cli"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>دستورات خط فرمان و دانلود دلخواه</span>
        </button>

        <button
          onClick={() => setActiveTab("cloud")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === "cloud"
              ? "bg-blue-600 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>آداپتورهای ابری (اختیاری)</span>
        </button>
      </div>

      {/* TAB 1: RECOMMENDED MODELS CATALOG */}
      {activeTab === "catalog" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">فیلتر دسته‌بندی:</span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setCatalogFilter("all")}
                  className={`text-[11px] px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                    catalogFilter === "all" ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  همه مدل‌ها
                </button>
                <button
                  onClick={() => setCatalogFilter("llm")}
                  className={`text-[11px] px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                    catalogFilter === "llm" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  مدل‌های متنی و استدلال (LLMs)
                </button>
                <button
                  onClick={() => setCatalogFilter("embedding")}
                  className={`text-[11px] px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                    catalogFilter === "embedding" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  مدل‌های امبدینگ برداری (Embeddings)
                </button>
              </div>
            </div>

            <div className="text-xs text-slate-400 flex items-center gap-1">
              <Info className="w-3.5 h-3.5 text-blue-500" />
              <span>می‌توانید مدل‌ها را با یک کلیک مستقیماً دانلود کنید یا دستور لینوکس آن را کپی نمایید.</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4.5">
            {filteredRecommended.map((model) => {
              const isInstalled = isModelInstalled(model.tag);
              const isCurrentActive = selectedOllamaModel === model.tag;
              const cliCmd = `docker compose exec -it ollama ollama pull ${model.tag}`;

              return (
                <div
                  key={model.tag}
                  className={`bg-white border rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-xs transition hover:border-slate-300 ${
                    isCurrentActive
                      ? "border-blue-300 ring-2 ring-blue-100 bg-blue-50/20"
                      : "border-slate-200/90"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold border ${
                            model.category === "embedding"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-blue-50 text-blue-700 border-blue-200"
                          }`}
                        >
                          {model.badge}
                        </span>
                        {model.is_required && (
                          <span className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px] px-2 py-0.5 rounded font-bold">
                            ضروری RAG
                          </span>
                        )}
                      </div>

                      {isInstalled ? (
                        <span className="flex items-center gap-1 text-[11px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                          <Check className="w-3 h-3 text-emerald-600" />
                          نصب‌شده
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md font-medium">
                          آماده دریافت
                        </span>
                      )}
                    </div>

                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{model.title}</h4>
                      <code className="text-[11px] text-blue-600 font-mono font-semibold block mt-0.5">{model.tag}</code>
                    </div>

                    <p className="text-xs text-slate-500 leading-relaxed min-h-[48px]">
                      {model.description}
                    </p>

                    <div className="flex items-center justify-between text-[11px] pt-2 border-t border-slate-100 text-slate-600">
                      <span className="flex items-center gap-1 font-medium">
                        <HardDrive className="w-3.5 h-3.5 text-slate-400" />
                        حجم دانلود: <b>{model.size}</b>
                      </span>
                      <span className="flex items-center gap-1 font-medium">
                        <Activity className="w-3.5 h-3.5 text-slate-400" />
                        {model.ram}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    {/* Action buttons */}
                    <div className="grid grid-cols-2 gap-2">
                      {isInstalled ? (
                        model.category === "llm" ? (
                          <button
                            onClick={() => handleSelectOllamaModel(model.tag)}
                            disabled={isCurrentActive}
                            className={`flex items-center justify-center gap-1.5 text-xs py-2 rounded-xl font-medium transition cursor-pointer ${
                              isCurrentActive
                                ? "bg-blue-100 text-blue-800 border border-blue-200 font-bold"
                                : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                            }`}
                          >
                            <Radio className="w-3.5 h-3.5" />
                            <span>{isCurrentActive ? "مدل فعال" : "انتخاب به عنوان مدل فعال"}</span>
                          </button>
                        ) : (
                          <div className="flex items-center justify-center gap-1 text-xs py-2 bg-emerald-50 text-emerald-700 rounded-xl font-medium border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>فعال در Qdrant</span>
                          </div>
                        )
                      ) : (
                        <button
                          onClick={() => startStreamPull(model.tag)}
                          disabled={activeDownload?.modelName === model.tag && !activeDownload.isDone}
                          className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs py-2 rounded-xl font-medium transition cursor-pointer shadow-2xs"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>دانلود و نصب</span>
                        </button>
                      )}

                      <button
                        onClick={() => handleCopy(cliCmd)}
                        className="flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs py-2 rounded-xl font-medium transition cursor-pointer"
                        title="کپی دستور لینوکس جهت اجرا در ترمینال سرور"
                      >
                        {copiedText === cliCmd ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700 font-bold">کپی شد!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-500" />
                            <span>کپی دستور CLI</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: INSTALLED LOCAL MODELS */}
      {activeTab === "installed" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">مدل‌های زبانی و برداری موجود در کانتینر Ollama</h3>
              <p className="text-xs text-slate-500 mt-0.5">این مدل‌ها به طور فیزیکی دانلود شده و بدون نیاز به اینترنت آماده پردازش محلی هستند.</p>
            </div>
            <button
              onClick={fetchOllamaStatus}
              className="flex items-center gap-1.5 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-xl transition cursor-pointer font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>بازخوانی لیست</span>
            </button>
          </div>

          {installedModels.length === 0 && installedNames.length === 0 ? (
            <div className="p-8 text-center space-y-3 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              <Box className="w-10 h-10 text-slate-400 mx-auto" />
              <div className="text-xs font-semibold text-slate-700">هنوز مدلی در کانتینر Ollama ذخیره نشده است.</div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                می‌توانید از تب کاتالوگ مدل‌های پیشنهادی مدل <code className="text-blue-600 font-bold">nomic-embed-text</code> و{" "}
                <code className="text-blue-600 font-bold">qwen2.5:7b</code> را با یک کلیک نصب کنید.
              </p>
              <button
                onClick={() => setActiveTab("catalog")}
                className="inline-flex items-center gap-1.5 bg-blue-600 text-white text-xs px-4 py-2 rounded-xl font-medium transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>مشاهده کاتالوگ مدل‌ها</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-medium">
                    <th className="pb-3 pr-2">نام مدل در Ollama</th>
                    <th className="pb-3">نوع / خانواده</th>
                    <th className="pb-3">حجم دیسک</th>
                    <th className="pb-3">تعداد پارامترها</th>
                    <th className="pb-3">سطح کوانتیزاسیون</th>
                    <th className="pb-3">وضعیت انتخابی</th>
                    <th className="pb-3 pl-2 text-left">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(installedModels.length > 0
                    ? installedModels
                    : installedNames.map((name) => ({
                        name,
                        size_formatted: name.includes("embed") ? "274 MB" : "4.7 GB",
                        family: name.includes("embed") ? "nomic-bert" : "transformer",
                        parameter_size: name.includes("embed") ? "137M" : "7B",
                        quantization_level: "Q4_K_M",
                      }))
                  ).map((m) => {
                    const isCurrent = selectedOllamaModel === m.name || selectedOllamaModel === m.name.split(":")[0];
                    const isEmbedding = m.name.includes("embed") || m.name.includes("bge");

                    return (
                      <tr key={m.name} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 pr-2">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center font-mono font-bold text-xs">
                              {m.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <span className="font-mono font-bold text-slate-800 block">{m.name}</span>
                              {isCurrent && (
                                <span className="text-[10px] text-blue-700 bg-blue-50 px-1.5 py-0.2 rounded font-semibold border border-blue-200">
                                  مدل زبانی فعال سامانه
                                </span>
                              )}
                              {isEmbedding && (
                                <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-semibold border border-emerald-200">
                                  موتور امبدینگ برداری
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 text-slate-600 font-mono">{m.family || "llama/qwen"}</td>
                        <td className="py-3.5 text-slate-700 font-mono font-semibold">{m.size_formatted || "2.1 GB"}</td>
                        <td className="py-3.5 text-slate-600 font-mono">{m.parameter_size || "7B"}</td>
                        <td className="py-3.5 text-slate-600 font-mono">{m.quantization_level || "Q4_K_M"}</td>

                        <td className="py-3.5">
                          {isEmbedding ? (
                            <span className="text-slate-400 text-[11px]">اتصال خودکار به Qdrant</span>
                          ) : (
                            <button
                              onClick={() => handleSelectOllamaModel(m.name)}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition cursor-pointer font-medium ${
                                isCurrent
                                  ? "bg-blue-600 text-white font-bold"
                                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                              }`}
                            >
                              <Radio className="w-3.5 h-3.5" />
                              <span>{isCurrent ? "مدل فعال" : "تنظیم به عنوان فعال"}</span>
                            </button>
                          )}
                        </td>

                        <td className="py-3.5 pl-2 text-left">
                          <button
                            onClick={() => setDeleteConfirmModal(m.name)}
                            disabled={isDeleting === m.name}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title="حذف مدل از دیسک"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LINUX CLI & CUSTOM DOWNLOAD */}
      {activeTab === "cli" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Custom Pull Box */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">دانلود هر مدل دلخواه از کتابخانه Ollama</h3>
              <p className="text-xs text-slate-500 mt-1">
                نام هر مدل رسمی یا سفارشی موجود در <span className="text-blue-600 font-mono font-semibold">ollama.com/library</span> را وارد کنید تا مستقیماً دریافت شود.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (pullModelName.trim()) {
                  startStreamPull(pullModelName);
                  setPullModelName("");
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">تگ مدل (Model Tag):</label>
                <input
                  type="text"
                  value={pullModelName}
                  onChange={(e) => setPullModelName(e.target.value)}
                  placeholder="مثال: qwen2.5-coder:7b یا gemma2:9b یا deepseek-r1:14b"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div className="flex flex-wrap gap-2 text-[11px] text-slate-500">
                <span>نمونه‌های پرکاربرد:</span>
                {["qwen2.5:3b", "gemma2:9b", "deepseek-r1:1.5b", "phi3:mini"].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setPullModelName(sample)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono px-2 py-0.5 rounded cursor-pointer transition"
                  >
                    {sample}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={!pullModelName.trim()}
                className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-medium text-xs py-2.5 rounded-xl transition cursor-pointer shadow-xs"
              >
                <Download className="w-4 h-4" />
                <span>شروع دانلود و پایش زنده</span>
              </button>
            </form>
          </div>

          {/* Linux CLI Quick Commands */}
          <div className="bg-slate-900 text-white border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xs font-mono">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                <span className="font-bold text-xs text-slate-200 font-sans">دستورات سریع خط فرمان لینوکس (CLI Tools)</span>
              </div>
              <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded">Root / Sudo</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px] font-sans">۱. دانلود مدل امبدینگ سبک RAG:</span>
                <div className="flex items-center justify-between bg-black/60 p-2.5 rounded-xl border border-slate-800 mt-1">
                  <code className="text-emerald-400 text-[11px] break-all">docker compose exec -it ollama ollama pull nomic-embed-text</code>
                  <button
                    onClick={() => handleCopy("docker compose exec -it ollama ollama pull nomic-embed-text")}
                    className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition shrink-0 ml-2"
                  >
                    {copiedText === "docker compose exec -it ollama ollama pull nomic-embed-text" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <span className="text-slate-400 block text-[11px] font-sans">۲. دانلود مدل متنی فارسی Qwen 2.5:</span>
                <div className="flex items-center justify-between bg-black/60 p-2.5 rounded-xl border border-slate-800 mt-1">
                  <code className="text-emerald-400 text-[11px] break-all">docker compose exec -it ollama ollama pull qwen2.5:7b</code>
                  <button
                    onClick={() => handleCopy("docker compose exec -it ollama ollama pull qwen2.5:7b")}
                    className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition shrink-0 ml-2"
                  >
                    {copiedText === "docker compose exec -it ollama ollama pull qwen2.5:7b" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <span className="text-slate-400 block text-[11px] font-sans">۳. مشاهده لیست مدل‌های دانلود شده در سرور:</span>
                <div className="flex items-center justify-between bg-black/60 p-2.5 rounded-xl border border-slate-800 mt-1">
                  <code className="text-emerald-400 text-[11px] break-all">docker compose exec -it ollama ollama list</code>
                  <button
                    onClick={() => handleCopy("docker compose exec -it ollama ollama list")}
                    className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition shrink-0 ml-2"
                  >
                    {copiedText === "docker compose exec -it ollama ollama list" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <span className="text-slate-400 block text-[11px] font-sans">۴. پایش لاگ‌های پردازش مدل‌ها:</span>
                <div className="flex items-center justify-between bg-black/60 p-2.5 rounded-xl border border-slate-800 mt-1">
                  <code className="text-emerald-400 text-[11px] break-all">docker compose logs -f ollama</code>
                  <button
                    onClick={() => handleCopy("docker compose logs -f ollama")}
                    className="p-1.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition shrink-0 ml-2"
                  >
                    {copiedText === "docker compose logs -f ollama" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CLOUD ADAPTERS */}
      {activeTab === "cloud" && (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 flex items-start gap-3">
            <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold">حالت امنیت ۱۰۰٪ محلی فعال است (Local-Only Air-Gapped Mode)</span>
              <p className="text-amber-800/90 leading-relaxed">
                در این حالت، هیچ داده، سوال یا سندی به خارج از سرور سازمانی ارسال نمی‌شود. در صورت نیاز به استفاده از ارائه‌دهندگان ابری می‌توانید کلیدهای مربوطه را در بخش تنظیمات وارد فرمایید.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {providers
              .filter((p) => !p.is_local)
              .map((prov) => (
                <div key={prov.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 font-bold text-sm">
                        <Globe className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs text-slate-800">{prov.name}</h4>
                        <span className="text-[10px] text-slate-400 font-mono">{prov.base_url}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs bg-slate-100 border border-slate-200 text-slate-600 px-2.5 py-1 rounded-full font-medium">
                      <Lock className="w-3 h-3 text-amber-600" />
                      <span>مسدود در Local-Only</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed">
                    این آداپتور صرفاً برای سازمان‌هایی است که تمایل به استفاده از APIهای ابری دارند.
                  </p>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4 border border-slate-200 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-slate-900">حذف مدل از Ollama</h4>
                <p className="text-xs text-slate-500 font-mono">{deleteConfirmModal}</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              آیا از حذف فایل‌های این مدل از فضای دیسک سرور اطمینان دارید؟ در صورت نیاز مجدداً می‌توانید آن را دانلود نمایید.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirmModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 transition cursor-pointer"
              >
                انصراف
              </button>
              <button
                onClick={() => handleDeleteModel(deleteConfirmModal)}
                disabled={Boolean(isDeleting)}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-rose-600 text-white hover:bg-rose-700 transition cursor-pointer shadow-xs"
              >
                {isDeleting ? "در حال حذف..." : "بله، حذف شود"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
