import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  formatCurrency,
  getCurrentMonthTransactions,
  useFinance,
} from "@/lib/useFinance";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Percent,
  PiggyBank,
  Star,
  TrendingDown,
  TrendingUp,
  Trophy,
  Wallet,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type React from "react";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

const PIE_COLORS = [
  "#2563eb",
  "#16a34a",
  "#ea580c",
  "#7c3aed",
  "#dc2626",
  "#0891b2",
  "#d97706",
  "#65a30d",
];

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function formatDate(): string {
  return new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function Dashboard() {
  const {
    accounts,
    transactions,
    investments,
    categories,
    netWorthSnapshots,
    settings,
    timeline,
    addTransaction,
  } = useFinance();
  const [quickAmount, setQuickAmount] = useState("");
  const [quickCategory, setQuickCategory] = useState("");
  const [quickAccount, setQuickAccount] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [showMilestones, setShowMilestones] = useState(false);

  const expenseCategories = categories.filter((c) => c.type === "expense");

  // Current month data
  const currentMonthTx = useMemo(
    () => getCurrentMonthTransactions(transactions),
    [transactions],
  );

  const monthlyIncome = useMemo(
    () =>
      currentMonthTx
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + t.amount, 0),
    [currentMonthTx],
  );

  const monthlyExpenses = useMemo(
    () =>
      currentMonthTx
        .filter((t) => t.type === "expense")
        .reduce((s, t) => s + t.amount, 0),
    [currentMonthTx],
  );

  const savings = monthlyIncome - monthlyExpenses;
  const savingsRate = monthlyIncome > 0 ? (savings / monthlyIncome) * 100 : 0;

  const totalAccountBalance = accounts.reduce(
    (s, a) => s + a.currentBalance,
    0,
  );
  const totalInvestments = investments.reduce((s, i) => s + i.currentValue, 0);
  const netWorth = totalAccountBalance + totalInvestments;

  // Pie chart data
  const pieData = useMemo(() => {
    const byCat: Record<string, number> = {};
    for (const t of currentMonthTx.filter((t) => t.type === "expense")) {
      const cat =
        categories.find((c) => c.id === t.categoryId)?.name ?? "Other";
      byCat[cat] = (byCat[cat] ?? 0) + t.amount;
    }
    return Object.entries(byCat)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [currentMonthTx, categories]);

  // Bar chart: last 6 months spending
  const barData = useMemo(() => {
    const months: { month: string; Expenses: number; Income: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const monthTx = transactions.filter((t) => t.date.startsWith(prefix));
      months.push({
        month: d.toLocaleDateString("en-IN", { month: "short" }),
        Expenses: monthTx
          .filter((t) => t.type === "expense")
          .reduce((s, t) => s + t.amount, 0),
        Income: monthTx
          .filter((t) => t.type === "income")
          .reduce((s, t) => s + t.amount, 0),
      });
    }
    return months;
  }, [transactions]);

  // Line chart: net worth over time
  const lineData = useMemo(
    () =>
      netWorthSnapshots.slice(-12).map((s) => ({
        month: s.date.slice(5),
        "Net Worth": s.netWorth,
      })),
    [netWorthSnapshots],
  );

  async function handleQuickExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!quickAmount || !quickCategory || !quickAccount) {
      toast.error("Fill in all fields");
      return;
    }
    setIsSaving(true);
    try {
      await addTransaction({
        type: "expense",
        amount: Number.parseFloat(quickAmount),
        categoryId: quickCategory,
        accountId: quickAccount,
        date: new Date().toISOString().split("T")[0],
      });
      setQuickAmount("");
      setQuickCategory("");
      toast.success("Expense added!");
    } catch {
      toast.error("Failed to add expense");
    } finally {
      setIsSaving(false);
    }
  }

  const summaryCards = [
    {
      label: "Net Worth",
      value: formatCurrency(netWorth, settings.currency),
      icon: Wallet,
      color: "text-primary",
      bg: "bg-primary/5",
      trend: "+2.4%",
      trendUp: true,
    },
    {
      label: "Monthly Income",
      value: formatCurrency(monthlyIncome, settings.currency),
      icon: TrendingUp,
      color: "text-income",
      bg: "bg-income/10",
      trend: null,
      trendUp: true,
    },
    {
      label: "Monthly Expenses",
      value: formatCurrency(monthlyExpenses, settings.currency),
      icon: TrendingDown,
      color: "text-expense",
      bg: "bg-expense/10",
      trend: null,
      trendUp: false,
    },
    {
      label: "Monthly Savings",
      value: formatCurrency(savings, settings.currency),
      icon: PiggyBank,
      color: savings >= 0 ? "text-income" : "text-expense",
      bg: savings >= 0 ? "bg-income/10" : "bg-expense/10",
      trend: null,
      trendUp: savings >= 0,
    },
    {
      label: "Savings Rate",
      value: `${savingsRate.toFixed(1)}%`,
      icon: Percent,
      color: "text-insights",
      bg: "bg-insights/10",
      trend: null,
      trendUp: savingsRate > 20,
    },
  ];

  return (
    <div className="space-y-5 pb-4 fade-in">
      {/* Header */}
      <div className="px-4 pt-2">
        <p className="text-sm text-muted-foreground">{getGreeting()} 👋</p>
        <h1 className="text-xl font-bold text-foreground">{formatDate()}</h1>
      </div>

      {/* Summary Cards */}
      <div className="px-4 grid grid-cols-2 gap-3">
        {summaryCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.35, ease: "easeOut" }}
              className={i === 0 ? "col-span-2" : ""}
            >
              <Card
                className={`card-finance ${i === 0 ? "bg-primary text-primary-foreground" : ""}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p
                        className={`text-xs font-medium ${i === 0 ? "text-primary-foreground/70" : "text-muted-foreground"} mb-1`}
                      >
                        {card.label}
                      </p>
                      <p
                        className={`font-bold tabular-nums ${i === 0 ? "text-2xl text-primary-foreground" : "text-lg text-foreground"}`}
                      >
                        {card.value}
                      </p>
                      {card.trend && (
                        <span
                          className={`text-xs font-medium flex items-center gap-0.5 mt-0.5 ${i === 0 ? "text-primary-foreground/80" : ""}`}
                        >
                          <ArrowUpRight className="w-3 h-3" /> {card.trend} this
                          month
                        </span>
                      )}
                    </div>
                    <div
                      className={`p-2 rounded-xl ${i === 0 ? "bg-white/20" : card.bg}`}
                    >
                      <Icon
                        className={`w-5 h-5 ${i === 0 ? "text-primary-foreground" : card.color}`}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Quick Expense */}
      <div className="px-4">
        <Card className="card-finance border-primary/20 bg-gradient-to-br from-card to-primary/5">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Zap className="w-4 h-4 text-primary" />
              Quick Add Expense
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleQuickExpense} className="space-y-3">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold">
                  ₹
                </span>
                <Input
                  type="number"
                  placeholder="Amount"
                  value={quickAmount}
                  onChange={(e) => setQuickAmount(e.target.value)}
                  className="pl-7 h-11 text-lg font-semibold"
                  required
                  data-ocid="dashboard.quick_expense.input"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Select value={quickCategory} onValueChange={setQuickCategory}>
                  <SelectTrigger
                    className="h-11"
                    data-ocid="dashboard.quick_expense.select"
                  >
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {expenseCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={quickAccount} onValueChange={setQuickAccount}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Account" />
                  </SelectTrigger>
                  <SelectContent>
                    {accounts.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="submit"
                className="w-full h-11"
                disabled={isSaving}
                data-ocid="dashboard.quick_expense.submit_button"
              >
                {isSaving ? "Saving..." : "Save Expense"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Expense Pie Chart */}
      {pieData.length > 0 && (
        <div className="px-4">
          <Card className="card-finance">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Expense Breakdown</CardTitle>
              <p className="text-xs text-muted-foreground">Current month</p>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    dataKey="value"
                    paddingAngle={2}
                  >
                    {pieData.map((entry, i) => (
                      <Cell
                        key={entry.name}
                        fill={PIE_COLORS[i % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: number) =>
                      formatCurrency(v, settings.currency)
                    }
                  />
                  <Legend
                    formatter={(value) => (
                      <span className="text-xs">{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Monthly Trend Bar Chart */}
      <div className="px-4">
        <Card className="card-finance">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Spending Trend</CardTitle>
            <p className="text-xs text-muted-foreground">Last 6 months</p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={barData} margin={{ left: -20, right: 5 }}>
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(v: number) =>
                    formatCurrency(v, settings.currency)
                  }
                />
                <Bar dataKey="Income" fill="#16a34a" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Expenses" fill="#dc2626" radius={[3, 3, 0, 0]} />
                <Legend />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Net Worth Line Chart */}
      {lineData.length > 1 && (
        <div className="px-4">
          <Card className="card-finance">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Net Worth Growth</CardTitle>
              <p className="text-xs text-muted-foreground">Monthly snapshots</p>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={lineData} margin={{ left: -20, right: 5 }}>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis
                    tick={{ fontSize: 10 }}
                    tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(v: number) =>
                      formatCurrency(v, settings.currency)
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="Net Worth"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Milestones */}
      {timeline.length > 0 && (
        <div className="px-4">
          <Card className="card-finance">
            <CardHeader className="pb-0">
              <button
                type="button"
                onClick={() => setShowMilestones((p) => !p)}
                className="flex items-center justify-between w-full text-left"
              >
                <CardTitle className="text-base flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-investment" />
                  Milestones
                </CardTitle>
                {showMilestones ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </CardHeader>
            <AnimatePresence>
              {showMilestones && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <CardContent className="pt-3 space-y-3">
                    {timeline.slice(0, 5).map((event) => (
                      <div key={event.id} className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-investment/10 flex items-center justify-center flex-shrink-0">
                          <Star className="w-4 h-4 text-investment" />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{event.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {event.description}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {event.date}
                          </p>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>
        </div>
      )}
    </div>
  );
}
