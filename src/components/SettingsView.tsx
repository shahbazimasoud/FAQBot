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
} from "lucide-react";
import { SystemSettings, User } from "../types";

interface SettingsViewProps {
  currentUser: User;
  onSettingsSaved?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ currentUser, onSettingsSaved }) => {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [threshold, setThreshold] = useState(0.50);
  const [topK, setTopK] = useState(4);
  const [chunkSize, setChunkSize] = useState(512);
  const [chunkOverlap, setChunkOverlap] = useState(64);
  const [refusalMessage, setRefusalMessage] = useState("پاسخ این سؤال در بانک اطلاعاتی سازمان موجود نیست.");
  const [localOnlyMode, setLocalOnlyMode] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      setSettings(data);
      setThreshold(data.rag.similarity_threshold);
      setTopK(data.rag.top_k);
      setChunkSize(data.rag.chunk_size);
      setChunkOverlap(data.rag.chunk_overlap);
      setRefusalMessage(data.rag.refusal_message);
      setLocalOnlyMode(data.security.local_only_mode);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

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
        }),
      });
      if (res.ok) {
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
          <h2 className="text-xl font-bold text-slate-900">تنظیمات RAG، آستانه ضدتوهم و امنیت شبکه</h2>
          <p className="text-xs text-slate-500">
            پیکربندی استراتژی بازیابی اسناد، شرایط امتناع از پاسخ‌گویی در صورت فقدان مدرک معتبر و ایزولاسیون شبکه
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
