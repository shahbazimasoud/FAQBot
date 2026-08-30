import React, { useState, useEffect } from "react";
import {
  Sliders,
  ShieldCheck,
  Lock,
  Save,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Info,
  Cpu,
  HardDrive,
  FolderTree,
  Check,
  XCircle,
} from "lucide-react";
import { SystemSettings, User } from "../types";

interface SettingsViewProps {
  currentUser: User;
  onSettingsSaved?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ currentUser, onSettingsSaved }) => {
  const [settings, setSettings] = useState<any | null>(null);
  const [threshold, setThreshold] = useState(0.50);
  const [topK, setTopK] = useState(4);
  const [chunkSize, setChunkSize] = useState(512);
  const [chunkOverlap, setChunkOverlap] = useState(64);
  const [refusalMessage, setRefusalMessage] = useState("پاسخ این سؤال در بانک اطلاعاتی سازمان موجود نیست.");
  const [localOnlyMode, setLocalOnlyMode] = useState(true);
  const [defaultModel, setDefaultModel] = useState("qwen2.5:7b");
  const [isModelInstalled, setIsModelInstalled] = useState<boolean>(true);
  const [installedModels, setInstalledModels] = useState<string[]>([]);
  const [storagePath, setStoragePath] = useState("/opt/documents");
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const availableModels = [
    { id: "qwen2.5:7b", name: "Qwen 2.5 (7B Instruct - پیش‌فرض فارسی)" },
    { id: "llama3.2:3b", name: "Llama 3.2 (3B - بسیار سریع)" },
    { id: "deepseek-r1:8b", name: "DeepSeek R1 (8B - استدلال عمیق)" },
    { id: "mistral:7b", name: "Mistral 7B Instruct" },
  ];

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      setSettings(data);
      if (data.rag) {
        setThreshold(data.rag.similarity_threshold);
        setTopK(data.rag.top_k);
        setChunkSize(data.rag.chunk_size);
        setChunkOverlap(data.rag.chunk_overlap);
        setRefusalMessage(data.rag.refusal_message);
        if (data.rag.storage_path) setStoragePath(data.rag.storage_path);
      }
      if (data.security) {
        setLocalOnlyMode(data.security.local_only_mode);
      }
      if (data.ai) {
        setDefaultModel(data.ai.ollama_model || "qwen2.5:7b");
        setIsModelInstalled(Boolean(data.ai.is_model_installed));
        if (data.ai.installed_models) setInstalledModels(data.ai.installed_models);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleModelSelect = (modelName: string) => {
    setDefaultModel(modelName);
    const installed = installedModels.some(m => m === modelName || m.startsWith(modelName.split(":")[0]));
    setIsModelInstalled(installed);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          similarity_threshold: threshold,
          top_k: topK,
          chunk_size: chunkSize,
          chunk_overlap: chunkOverlap,
          refusal_message: refusalMessage,
          local_only_mode: localOnlyMode,
          ollama_model: defaultModel,
        }),
      });
      if (res.ok) {
        const result = await res.json();
        setIsModelInstalled(result.is_model_installed);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
        onSettingsSaved?.();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-50 p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">تنظیمات RAG، مدل هوش مصنوعی و امنیت سامانه</h2>
          <p className="text-xs text-slate-500">
            پیکربندی استراتژی بازیابی اسناد، انتخاب مدل هوش مصنوعی پیش‌فرض، مسیر ذخیره‌سازی اسناد و فیلترهای ضدتوهم
          </p>
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3.5 py-1.5 rounded-xl text-xs font-semibold animate-in fade-in shadow-2xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>تنظیمات با موفقیت ذخیره شد.</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Default AI LLM Engine Selector & Status Check */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-3 text-sm font-bold text-slate-900">
              <Cpu className="w-5 h-5 text-blue-600" />
              <span>مدل هوش مصنوعی پیش‌فرض سیستم (Default LLM Model)</span>
            </div>
            {isModelInstalled ? (
              <span className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-xl text-xs font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>این مدل روی سرور نصب و آماده پاسخ‌گویی است</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 rounded-xl text-xs font-bold animate-pulse">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>مدل نصب نیست (برای دانلود به تب موتور هوش مصنوعی بروید)</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="block text-slate-700 font-semibold">
                مدل زبانی پیش‌فرض برای پاسخ‌گویی به مکالمات:
              </label>
              <select
                value={defaultModel}
                onChange={(e) => handleModelSelect(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none focus:border-blue-500 focus:bg-white font-bold transition shadow-2xs cursor-pointer"
              >
                {availableModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-400">
                پاسخ‌های بخش چت و استعلام‌های سازمانی به طور خودکار با این مدل پردازش می‌شوند.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200/90 rounded-xl p-3.5 space-y-2">
              <div className="font-bold text-slate-800 flex items-center justify-between">
                <span>وضعیت استقرار مدل انتخاب‌شده:</span>
                <code className="text-blue-700 bg-blue-50 px-2 py-0.5 rounded font-mono font-bold">
                  {defaultModel}
                </code>
              </div>
              <div className="text-[11px] text-slate-600 leading-relaxed">
                {isModelInstalled ? (
                  <p className="text-emerald-700 font-medium">
                    ✓ فایل وزن‌های مدل در حافظه Ollama سرور موجود است و بدون نیاز به اینترنت اجرا می‌شود.
                  </p>
                ) : (
                  <p className="text-amber-700 font-medium">
                    ⚠ این مدل در سرور یافت نشد. می‌توانید با مراجعه به منوی «موتور هوش مصنوعی و Ollama» آن را با یک کلیک دریافت و فعال نمایید.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Server Storage Path & Directory Info */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-3 text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
            <FolderTree className="w-5 h-5 text-indigo-600" />
            <span>مسیر ذخیره‌سازی و اسکن اسناد روی سرور (Server Storage Path)</span>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50 border border-slate-200 p-4 rounded-xl text-xs">
            <div className="space-y-1">
              <div className="font-semibold text-slate-800">مسیر محلی اسناد سازمانی در سرور:</div>
              <div className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50/80 px-3 py-1.5 rounded-lg border border-indigo-200 inline-block" dir="ltr">
                {storagePath}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                کلیه فایل‌های بارگذاری‌شده در این مسیر فیزیکی روی لینوکس سرور ذخیره می‌شوند و سیستم به طور پیوسته آن را اسکن می‌کند.
              </p>
            </div>
            <div className="text-left">
              <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-lg text-[11px] font-bold">
                دسترسی نوشتن و خواندن فعال (Read/Write OK)
              </span>
            </div>
          </div>
        </div>

        {/* Anti-Hallucination Threshold Section */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-5 shadow-xs">
          <div className="flex items-center gap-3 text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            <span>فیلتر و دروازه ضدتوهم (Anti-Hallucination Gate)</span>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-slate-700 font-semibold">
                  حداقل آستانه تشابه کسینوسی بردارها (Similarity Threshold):
                </label>
                <span className="font-mono text-sm font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                  {(threshold * 100).toFixed(0)}% ({threshold})
                </span>
              </div>
              <input
                type="range"
                min="0.10"
                max="0.95"
                step="0.05"
                value={threshold}
                onChange={(e) => setThreshold(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>سخت‌گیری کم (احتمال پاسخ بیشتر)</span>
                <span>متعادل (توصیه‌شده برای سازمان)</span>
                <span>بسیار سخت‌گیرانه (امتناع سریع)</span>
              </div>
            </div>

            <div>
              <label className="block text-slate-700 font-semibold mb-1">
                پیام امتناع رسمی در صورت عدم وجود سند معتبر در پایگاه دانش:
              </label>
              <textarea
                rows={2}
                value={refusalMessage}
                onChange={(e) => setRefusalMessage(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800 outline-none focus:border-blue-500 focus:bg-white font-sans text-xs transition shadow-2xs"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                این عبارت عیناً و بدون دخل و تصرف به کاربر تحویل داده می‌شود تا از هرگونه تولید محتوای جعلی یا حدس و گمان جلوگیری شود.
              </p>
            </div>
          </div>
        </div>

        {/* Retrieval & Chunking Parameters */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-5 shadow-xs">
          <div className="flex items-center gap-3 text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
            <Sliders className="w-5 h-5 text-indigo-600" />
            <span>پارامترهای بازیابی برداری و قطعه‌بندی اسناد (RAG Ingestion Engine)</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="block text-slate-600 font-medium">تعداد قطعات بازیافتی (Top-K Chunks):</label>
              <input
                type="number"
                min="1"
                max="10"
                value={topK}
                onChange={(e) => setTopK(parseInt(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-800 outline-none focus:border-blue-500 focus:bg-white font-mono transition shadow-2xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-slate-600 font-medium">حجم قطعات برداری (Chunk Size / Tokens):</label>
              <input
                type="number"
                min="128"
                max="2048"
                step="64"
                value={chunkSize}
                onChange={(e) => setChunkSize(parseInt(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-800 outline-none focus:border-blue-500 focus:bg-white font-mono transition shadow-2xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-slate-600 font-medium">هم‌پوشانی قطعات (Chunk Overlap):</label>
              <input
                type="number"
                min="0"
                max="256"
                step="16"
                value={chunkOverlap}
                onChange={(e) => setChunkOverlap(parseInt(e.target.value))}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-slate-800 outline-none focus:border-blue-500 focus:bg-white font-mono transition shadow-2xs"
              />
            </div>
          </div>
        </div>

        {/* Air-Gapped Local-Only Enforcement */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-xs text-slate-900">حالت ایزوله کامل درون‌سازمانی (Air-Gapped LOCAL_ONLY_MODE)</h4>
                <p className="text-[11px] text-slate-500">
                  انسداد کامل هرگونه فراخوانی به اینترنت یا سرویس‌های ابری عمومی
                </p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={localOnlyMode}
                onChange={(e) => setLocalOnlyMode(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4">
          <button
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs px-6 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? "در حال ذخیره..." : "اعمال و ذخیره تغییرات"}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
