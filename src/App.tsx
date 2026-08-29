import React, { useState, useEffect } from "react";
import { Header } from "./components/Header";
import { Sidebar, NavTab } from "./components/Sidebar";
import { ChatView } from "./components/ChatView";
import { DocumentsView } from "./components/DocumentsView";
import { ProvidersView } from "./components/ProvidersView";
import { UsersView } from "./components/UsersView";
import { SettingsView } from "./components/SettingsView";
import { AnalyticsView } from "./components/AnalyticsView";
import { UnansweredView } from "./components/UnansweredView";
import { AuditView } from "./components/AuditView";
import { BenchmarkView } from "./components/BenchmarkView";
import { WidgetPreview } from "./components/WidgetPreview";
import { DiagnosticsModal } from "./components/DiagnosticsModal";
import { User } from "./types";

export function App() {
  const [currentUser, setCurrentUser] = useState<User>({
    id: "usr_admin_1",
    username: "admin",
    email: "admin@company.local",
    fullName: "مدیر ارشد سازمان (Super Admin)",
    role: "Super Admin",
    department: "Management",
    accessLevel: "Confidential",
    isActive: true,
  });

  const [availableUsers, setAvailableUsers] = useState<User[]>([
    {
      id: "usr_admin_1",
      username: "admin",
      email: "admin@company.local",
      fullName: "مدیر ارشد سازمان (Super Admin)",
      role: "Super Admin",
      department: "Management",
      accessLevel: "Confidential",
      isActive: true,
    },
    {
      id: "usr_km_1",
      username: "km_user",
      email: "km@company.local",
      fullName: "سارا احمدی (Knowledge Manager)",
      role: "Knowledge Manager",
      department: "Human Resources",
      accessLevel: "Internal",
      isActive: true,
    },
    {
      id: "usr_ai_1",
      username: "ai_lead",
      email: "ai@company.local",
      fullName: "مهدی تهرانی (AI Manager)",
      role: "AI Manager",
      department: "IT & AI Lab",
      accessLevel: "Restricted",
      isActive: true,
    },
  ]);

  const [currentTab, setCurrentTab] = useState<NavTab>("chat");
  const [unansweredCount, setUnansweredCount] = useState(1);
  const [localOnlyMode, setLocalOnlyMode] = useState(true);
  const [isDiagnosticsOpen, setIsDiagnosticsOpen] = useState(false);

  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setAvailableUsers(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchSummary = async () => {
    try {
      const res = await fetch("/api/analytics/dashboard");
      const data = await res.json();
      if (data.unanswered_questions_count !== undefined) {
        setUnansweredCount(data.unanswered_questions_count);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchSummary();
  }, []);

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-50 text-slate-800 font-['Vazirmatn',sans-serif] overflow-hidden select-none">
      {/* Top Enterprise Header */}
      <Header
        currentUser={currentUser}
        onSelectUser={setCurrentUser}
        availableUsers={availableUsers}
        onOpenDiagnostics={() => setIsDiagnosticsOpen(true)}
        localOnlyMode={localOnlyMode}
      />

      {/* Main Layout Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Right-aligned Navigation Sidebar (RTL) */}
        <Sidebar
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          userRole={currentUser.role}
          unansweredCount={unansweredCount}
        />

        {/* Dynamic Content Views */}
        <main className="flex-1 flex flex-col overflow-hidden bg-slate-50">
          {currentTab === "chat" && <ChatView currentUser={currentUser} />}
          {currentTab === "documents" && <DocumentsView currentUser={currentUser} />}
          {currentTab === "providers" && <ProvidersView currentUser={currentUser} />}
          {currentTab === "users" && <UsersView currentUser={currentUser} onRefreshUsers={fetchUsers} />}
          {currentTab === "settings" && <SettingsView currentUser={currentUser} onSettingsSaved={fetchSummary} />}
          {currentTab === "analytics" && <AnalyticsView />}
          {currentTab === "unanswered" && <UnansweredView currentUser={currentUser} onOpenUploadDocument={() => setCurrentTab("documents")} />}
          {currentTab === "eval" && <BenchmarkView />}
          {currentTab === "audit" && <AuditView />}
          {currentTab === "widget" && <WidgetPreview />}
        </main>
      </div>

      {/* Subsystem Health Diagnostics Modal */}
      <DiagnosticsModal
        isOpen={isDiagnosticsOpen}
        onClose={() => setIsDiagnosticsOpen(false)}
      />
    </div>
  );
}

export default App;
