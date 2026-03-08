import { Toaster } from "@/components/ui/sonner";
import {
  ArrowLeftRight,
  Building2,
  FileText,
  LayoutDashboard,
  Lightbulb,
  Settings2,
  TrendingUp,
} from "lucide-react";
import { useEffect, useState } from "react";
import { FinanceProvider, useFinance } from "./lib/useFinance";
import Accounts from "./pages/Accounts";
import Dashboard from "./pages/Dashboard";
import Insights from "./pages/Insights";
import Investments from "./pages/Investments";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Transactions from "./pages/Transactions";

type Tab =
  | "dashboard"
  | "transactions"
  | "accounts"
  | "investments"
  | "reports"
  | "insights"
  | "settings";

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "transactions", label: "Transactions", icon: ArrowLeftRight },
  { id: "accounts", label: "Accounts", icon: Building2 },
  { id: "investments", label: "Invest", icon: TrendingUp },
  { id: "reports", label: "Reports", icon: FileText },
  { id: "insights", label: "Insights", icon: Lightbulb },
  { id: "settings", label: "Settings", icon: Settings2 },
];

const NAV_OCID: Record<Tab, string> = {
  dashboard: "nav.dashboard.link",
  transactions: "nav.transactions.link",
  accounts: "nav.accounts.link",
  investments: "nav.investments.link",
  reports: "nav.reports.link",
  insights: "nav.insights.link",
  settings: "nav.settings.link",
};

// ─── Check reminder on load ───────────────────────────────
function checkReminder() {
  const reminderTime = localStorage.getItem("fintrack_reminder_time");
  const lastFired = localStorage.getItem("fintrack_reminder_last_fired");
  if (!reminderTime) return;

  const today = new Date().toISOString().split("T")[0];
  if (lastFired === today) return;

  if ("Notification" in window && Notification.permission === "granted") {
    const [h, m] = reminderTime.split(":").map(Number);
    const now = new Date();
    if (now.getHours() >= h && now.getMinutes() >= m) {
      new Notification("FinTrack Reminder 💰", {
        body: "Don't forget to record today's expenses!",
        icon: "/assets/generated/icon-512.dim_512x512.png",
      });
      localStorage.setItem("fintrack_reminder_last_fired", today);
    }
  }
}

function AppShell() {
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const { isLoading } = useFinance();

  useEffect(() => {
    // Register service worker
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("/sw.js").catch(console.error);
      });
    }

    // Check reminder
    checkReminder();
    const interval = setInterval(checkReminder, 60000);
    return () => clearInterval(interval);
  }, []);

  if (isLoading) {
    return (
      <div
        className="min-h-screen bg-background flex items-center justify-center"
        data-ocid="app.loading_state"
      >
        <div className="text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
            <TrendingUp className="w-8 h-8 text-primary animate-pulse" />
          </div>
          <p className="font-semibold text-foreground">FinTrack</p>
          <p className="text-sm text-muted-foreground">
            Loading your finances...
          </p>
        </div>
      </div>
    );
  }

  const renderPage = () => {
    switch (activeTab) {
      case "dashboard":
        return <Dashboard />;
      case "transactions":
        return <Transactions />;
      case "accounts":
        return <Accounts />;
      case "investments":
        return <Investments />;
      case "reports":
        return <Reports />;
      case "insights":
        return <Insights />;
      case "settings":
        return <Settings />;
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 bg-card/95 backdrop-blur-sm border-b border-border z-20 pt-safe">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg tracking-tight">FinTrack</span>
          </div>
          <span className="text-xs font-medium text-muted-foreground px-2 py-0.5 rounded-full bg-muted">
            Private & Local
          </span>
        </div>
      </header>

      {/* Main content */}
      <main
        className="flex-1 overflow-y-auto scrollbar-hide"
        style={{
          paddingBottom: "calc(5rem + env(safe-area-inset-bottom, 0px))",
        }}
      >
        {renderPage()}
      </main>

      {/* Bottom Navigation */}
      <nav
        className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-30"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="grid grid-cols-7 h-16">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 transition-all duration-150 ${
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                data-ocid={NAV_OCID[tab.id]}
              >
                <Icon
                  className={`w-5 h-5 transition-transform duration-150 ${isActive ? "scale-110" : ""}`}
                />
                <span
                  className={`text-[9px] font-medium leading-none ${isActive ? "font-semibold" : ""}`}
                >
                  {tab.label}
                </span>
                {isActive && (
                  <span className="absolute bottom-0 w-6 h-0.5 bg-primary rounded-t-full" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <FinanceProvider>
      <AppShell />
      <Toaster
        position="top-center"
        toastOptions={{
          className: "rounded-2xl shadow-elevated font-sans",
        }}
      />
    </FinanceProvider>
  );
}
