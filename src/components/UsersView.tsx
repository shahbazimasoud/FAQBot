import React, { useState, useEffect } from "react";
import {
  Users,
  UserPlus,
  Shield,
  Trash2,
  Lock,
  CheckCircle,
  AlertTriangle,
  Key,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { User, ClearanceLevel, SystemRole } from "../types";

interface UsersViewProps {
  currentUser: User;
  onRefreshUsers?: () => void;
}

export const UsersView: React.FC<UsersViewProps> = ({ currentUser, onRefreshUsers }) => {
  const [users, setUsers] = useState<User[]>([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<SystemRole>("Knowledge Manager");
  const [department, setDepartment] = useState("Human Resources");
  const [accessLevel, setAccessLevel] = useState<ClearanceLevel>("Internal");

  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/users", {
        headers: {
          "x-user-id": currentUser.id,
          "x-username": currentUser.username,
        },
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setUsers(data);
      } else {
        console.warn("Unexpected users response:", data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [currentUser.id]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUser.id,
          "x-username": currentUser.username,
        },
        body: JSON.stringify({
          username,
          email,
          password,
          fullName,
          role,
          department,
          accessLevel,
        }),
      });
      if (res.ok) {
        setIsCreateOpen(false);
        setUsername("");
        setEmail("");
        setPassword("");
        setFullName("");
        fetchUsers();
        onRefreshUsers?.();
      } else {
        const err = await res.json();
        alert(err.detail || "خطا در ایجاد کاربر");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm("آیا از حذف این کاربر اطمینان دارید؟")) return;
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: "DELETE",
        headers: {
          "x-user-id": currentUser.id,
          "x-username": currentUser.username,
        },
      });
      if (res.ok) {
        fetchUsers();
        onRefreshUsers?.();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto bg-slate-50 p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">کاربران و ماتریس سطوح دسترسی (RBAC & Clearance)</h2>
          <p className="text-xs text-slate-500">
            تعریف نقش‌های کاربری، کنترل دسترسی دانشی و تفکیک محرمانگی اسناد سازمان
          </p>
        </div>

        {currentUser.role === "Super Admin" && (
          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs px-4 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>افزودن کاربر جدید</span>
          </button>
        )}
      </div>

      {/* Clearance Hierarchy Matrix Info */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {[
          { level: "Public", name: "عمومی (Public)", rank: "رتبه ۱", desc: "دسترسی آزاد برای ویجت وب و کاربران مهمان", color: "border-emerald-200 bg-emerald-50 text-emerald-800" },
          { level: "Internal", name: "داخلی (Internal)", rank: "رتبه ۲", desc: "کارکنان و پرسنل رسمی سازمان", color: "border-blue-200 bg-blue-50 text-blue-800" },
          { level: "Restricted", name: "محرمانه محدود (Restricted)", rank: "رتبه ۳", desc: "مدیران دپارتمان‌ها و حسابرسان", color: "border-amber-200 bg-amber-50 text-amber-800" },
          { level: "Confidential", name: "به‌کلی سری (Confidential)", rank: "رتبه ۴", desc: "مدیر ارشد سازمان (Super Admin)", color: "border-red-200 bg-red-50 text-red-800" },
        ].map((c) => (
          <div key={c.level} className={`p-4 rounded-xl border ${c.color} space-y-1 shadow-2xs`}>
            <div className="flex items-center justify-between font-bold text-xs">
              <span>{c.name}</span>
              <span className="font-mono text-[10px] opacity-75">{c.rank}</span>
            </div>
            <p className="text-[11px] opacity-85 leading-relaxed">{c.desc}</p>
          </div>
        ))}
      </div>

      {/* Users Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
        <table className="w-full text-right text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
            <tr>
              <th className="p-4 font-semibold">کاربر و نام کاربری</th>
              <th className="p-4 font-semibold">دپارتمان</th>
              <th className="p-4 font-semibold">نقش سیستمی (Role)</th>
              <th className="p-4 font-semibold">سطح محرمانگی (Clearance)</th>
              <th className="p-4 font-semibold">وضعیت</th>
              <th className="p-4 font-semibold text-left">عملیات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {(!users || users.length === 0) ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-400">
                  هیچ کاربری در سیستم یافت نشد.
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/80 transition">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 font-bold shadow-2xs">
                        {u.username.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-slate-800">{u.fullName || u.username}</div>
                        <div className="text-[11px] text-slate-400 font-mono">@{u.username} • {u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-slate-600 font-medium">{u.department}</td>
                  <td className="p-4">
                    <span className="bg-slate-100 border border-slate-200 text-slate-700 text-[11px] px-2.5 py-1 rounded-lg font-semibold">
                      {u.role}
                    </span>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-semibold text-[11px] border ${
                        u.accessLevel === "Confidential"
                          ? "bg-red-50 text-red-700 border-red-200"
                          : u.accessLevel === "Restricted"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : u.accessLevel === "Internal"
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      }`}
                    >
                      {u.accessLevel}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className="flex items-center gap-1 text-emerald-600 text-xs font-medium">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                      <span>فعال</span>
                    </span>
                  </td>
                  <td className="p-4 text-left">
                    {currentUser.role === "Super Admin" && u.id !== currentUser.id && (
                      <button
                        onClick={() => handleDeleteUser(u.id)}
                        className="p-1.5 bg-red-50 hover:bg-red-100 border border-red-200 text-red-600 rounded-lg transition cursor-pointer"
                        title="حذف کاربر"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create User Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <UserPlus className="w-4 h-4 text-blue-600" />
                <span>تعریف کاربر جدید در سامانه</span>
              </div>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600 text-sm cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1 font-medium">نام کامل:</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="مثال: علی رضایی"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 outline-none focus:bg-white focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1 font-medium">نام کاربری:</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="مثال: ali_rezaei"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 outline-none focus:bg-white focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1 font-medium">ایمیل سازمانی:</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ali@company.local"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 outline-none focus:bg-white focus:border-blue-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1 font-medium">رمز عبور اولیه:</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="حداقل ۸ کاراکتر"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-800 outline-none focus:bg-white focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1 font-medium">نقش (Role):</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as SystemRole)}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-700 rounded-xl px-2.5 py-2 outline-none cursor-pointer focus:border-blue-500 font-medium"
                  >
                    <option value="Super Admin">Super Admin</option>
                    <option value="Knowledge Manager">Knowledge Manager</option>
                    <option value="AI Manager">AI Manager</option>
                    <option value="Auditor">Auditor</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 mb-1 font-medium">دپارتمان:</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-700 rounded-xl px-2.5 py-2 outline-none cursor-pointer focus:border-blue-500 font-medium"
                  >
                    <option value="Human Resources">منابع انسانی</option>
                    <option value="IT & Security">فناوری اطلاعات</option>
                    <option value="Finance">امور مالی</option>
                    <option value="Legal">امور حقوقی</option>
                    <option value="Management">مدیریت</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-600 mb-1 font-medium">سطح محرمانگی:</label>
                  <select
                    value={accessLevel}
                    onChange={(e) => setAccessLevel(e.target.value as ClearanceLevel)}
                    className="w-full bg-slate-50 border border-slate-300 text-slate-700 rounded-xl px-2.5 py-2 outline-none cursor-pointer focus:border-blue-500 font-medium"
                  >
                    <option value="Public">Public</option>
                    <option value="Internal">Internal</option>
                    <option value="Restricted">Restricted</option>
                    <option value="Confidential">Confidential</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium cursor-pointer shadow-xs"
                >
                  ذخیره کاربر
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
