import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  formatCurrency,
  getCurrentMonthTransactions,
  useFinance,
} from "@/lib/useFinance";
import {
  AlertCircle,
  BarChart3,
  Lightbulb,
  PiggyBank,
  Star,
  TrendingDown,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type React from "react";
import { useCallback, useState } from "react";

interface Insight {
  id: string;
  icon: React.ElementType;
  title: string;
  description: string;
  badge: string;
  badgeVariant: "positive" | "negative" | "neutral" | "info";
}

function getBadgeClass(variant: Insight["badgeVariant"]): string {
  switch (variant) {
    case "positive":
      return "bg-income/10 text-income";
    case "negative":
      return "bg-expense/10 text-expense";
    case "info":
      return "bg-primary/10 text-primary";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export default function Insights() {
  const { transactions, categories, investments, accounts, settings } =
    useFinance();
  const [insights, setInsights] = useState<Insight[]>([]);
  const [generated, setGenerated] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateInsights = useCallback(() => {
    setIsGenerating(true);

    setTimeout(() => {
      const now = new Date();
      const thisMonthTx = getCurrentMonthTransactions(transactions);

      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastMonthPrefix = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, "0")}`;
      const lastMonthTx = transactions.filter((t) =>
        t.date.startsWith(lastMonthPrefix),
      );

      const thisExpenses = thisMonthTx.filter((t) => t.type === "expense");
      const lastExpenses = lastMonthTx.filter((t) => t.type === "expense");
      const thisIncome = thisMonthTx
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + t.amount, 0);
      const lastIncome = lastMonthTx
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + t.amount, 0);
      const thisTotalExp = thisExpenses.reduce((s, t) => s + t.amount, 0);
      const lastTotalExp = lastExpenses.reduce((s, t) => s + t.amount, 0);
      const thisSavings = thisIncome - thisTotalExp;
      const lastSavings = lastIncome - lastTotalExp;
      const thisSavingsRate =
        thisIncome > 0 ? (thisSavings / thisIncome) * 100 : 0;
      const lastSavingsRate =
        lastIncome > 0 ? (lastSavings / lastIncome) * 100 : 0;

      // Category-wise changes
      const byCatThis: Record<string, number> = {};
      const byCatLast: Record<string, number> = {};
      for (const t of thisExpenses) {
        byCatThis[t.categoryId] = (byCatThis[t.categoryId] ?? 0) + t.amount;
      }
      for (const t of lastExpenses) {
        byCatLast[t.categoryId] = (byCatLast[t.categoryId] ?? 0) + t.amount;
      }

      const topCats = Object.entries(byCatThis)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);
      const biggestIncrease = Object.entries(byCatThis)
        .map(([id, amt]) => ({
          id,
          delta: amt - (byCatLast[id] ?? 0),
          pct: byCatLast[id]
            ? ((amt - byCatLast[id]) / byCatLast[id]) * 100
            : 100,
        }))
        .sort((a, b) => b.delta - a.delta)[0];

      const biggestDecrease = Object.entries(byCatLast)
        .filter(([id]) => byCatThis[id] !== undefined)
        .map(([id, lastAmt]) => ({
          id,
          delta: (byCatThis[id] ?? 0) - lastAmt,
          pct: (((byCatThis[id] ?? 0) - lastAmt) / lastAmt) * 100,
        }))
        .sort((a, b) => a.delta - b.delta)[0];

      const largestExpense = thisExpenses.sort(
        (a, b) => b.amount - a.amount,
      )[0];
      const netWorth =
        accounts.reduce((s, a) => s + a.currentBalance, 0) +
        investments.reduce((s, i) => s + i.currentValue, 0);

      const newInsights: Insight[] = [];

      // Top expense categories
      if (topCats.length > 0) {
        newInsights.push({
          id: "top-cats",
          icon: BarChart3,
          title: "Top Expense Categories",
          description: topCats
            .map(
              ([id, amt]) =>
                `${categories.find((c) => c.id === id)?.name ?? "Unknown"}: ${formatCurrency(amt, settings.currency)}`,
            )
            .join(" · "),
          badge: `${topCats.length} categories`,
          badgeVariant: "info",
        });
      }

      // Spending change
      if (lastTotalExp > 0) {
        const pct = ((thisTotalExp - lastTotalExp) / lastTotalExp) * 100;
        newInsights.push({
          id: "total-spending",
          icon: pct > 0 ? TrendingUp : TrendingDown,
          title: "Total Spending vs Last Month",
          description: `You spent ${formatCurrency(thisTotalExp, settings.currency)} this month vs ${formatCurrency(lastTotalExp, settings.currency)} last month.`,
          badge: `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`,
          badgeVariant: pct > 0 ? "negative" : "positive",
        });
      }

      // Biggest category increase
      if (biggestIncrease && byCatThis[biggestIncrease.id] > 1000) {
        newInsights.push({
          id: "biggest-increase",
          icon: AlertCircle,
          title: "Biggest Spending Spike",
          description: `${categories.find((c) => c.id === biggestIncrease.id)?.name ?? "Unknown"} increased by ${formatCurrency(biggestIncrease.delta, settings.currency)} (+${biggestIncrease.pct.toFixed(0)}%) vs last month.`,
          badge: `+${biggestIncrease.pct.toFixed(0)}%`,
          badgeVariant: "negative",
        });
      }

      // Biggest decrease
      if (biggestDecrease && biggestDecrease.delta < -1000) {
        newInsights.push({
          id: "biggest-decrease",
          icon: TrendingDown,
          title: "Best Category Improvement",
          description: `${categories.find((c) => c.id === biggestDecrease.id)?.name ?? "Unknown"} dropped by ${formatCurrency(Math.abs(biggestDecrease.delta), settings.currency)} (${biggestDecrease.pct.toFixed(0)}%).`,
          badge: `${biggestDecrease.pct.toFixed(0)}%`,
          badgeVariant: "positive",
        });
      }

      // Savings rate
      newInsights.push({
        id: "savings-rate",
        icon: PiggyBank,
        title: "Savings Rate",
        description: `Your savings rate this month is ${thisSavingsRate.toFixed(1)}%${lastSavingsRate > 0 ? ` vs ${lastSavingsRate.toFixed(1)}% last month` : ""}.${thisSavingsRate < 20 ? " Consider reducing discretionary spending." : " Great job!"}`,
        badge: `${thisSavingsRate.toFixed(1)}%`,
        badgeVariant:
          thisSavingsRate >= 20
            ? "positive"
            : thisSavingsRate >= 10
              ? "neutral"
              : "negative",
      });

      // Largest expense
      if (largestExpense) {
        newInsights.push({
          id: "largest-expense",
          icon: Zap,
          title: "Largest Single Expense",
          description: `Your biggest expense this month was ${formatCurrency(largestExpense.amount, settings.currency)} on ${categories.find((c) => c.id === largestExpense.categoryId)?.name ?? "Unknown"}.`,
          badge: formatCurrency(largestExpense.amount, settings.currency),
          badgeVariant: "negative",
        });
      }

      // Net worth
      newInsights.push({
        id: "net-worth",
        icon: Wallet,
        title: "Current Net Worth",
        description: `Your total net worth is ${formatCurrency(netWorth, settings.currency)}, combining ${formatCurrency(
          accounts.reduce((s, a) => s + a.currentBalance, 0),
          settings.currency,
        )} in accounts and ${formatCurrency(
          investments.reduce((s, i) => s + i.currentValue, 0),
          settings.currency,
        )} in investments.`,
        badge: formatCurrency(netWorth, settings.currency),
        badgeVariant: "info",
      });

      // Investment P&L
      if (investments.length > 0) {
        const totalInv = investments.reduce((s, i) => s + i.amountInvested, 0);
        const totalCur = investments.reduce((s, i) => s + i.currentValue, 0);
        const pnl = totalCur - totalInv;
        const pnlPct = totalInv > 0 ? (pnl / totalInv) * 100 : 0;
        newInsights.push({
          id: "investment-pnl",
          icon: Star,
          title: "Investment Performance",
          description: `Your portfolio is at ${formatCurrency(totalCur, settings.currency)} (${pnlPct >= 0 ? "+" : ""}${pnlPct.toFixed(2)}% overall). ${pnl >= 0 ? `You're up ${formatCurrency(pnl, settings.currency)} 🎉` : `You're down ${formatCurrency(Math.abs(pnl), settings.currency)}.`}`,
          badge: `${pnlPct >= 0 ? "+" : ""}${pnlPct.toFixed(2)}%`,
          badgeVariant: pnlPct >= 0 ? "positive" : "negative",
        });
      }

      setInsights(newInsights);
      setGenerated(true);
      setIsGenerating(false);
    }, 800);
  }, [transactions, categories, investments, accounts, settings]);

  return (
    <div className="space-y-4 pb-4 fade-in">
      <div className="px-4 pt-2">
        <h1 className="text-xl font-bold">Smart Insights</h1>
        <p className="text-xs text-muted-foreground">
          AI-powered analysis of your finances
        </p>
      </div>

      <div className="px-4">
        <Card className="card-finance bg-gradient-to-br from-insights/5 to-primary/5 border-insights/20">
          <CardContent className="p-5 text-center">
            <div className="w-12 h-12 rounded-2xl bg-insights/10 flex items-center justify-center mx-auto mb-3">
              <Lightbulb className="w-6 h-6 text-insights" />
            </div>
            <p className="font-semibold mb-1">Generate Financial Insights</p>
            <p className="text-sm text-muted-foreground mb-4">
              Analyzes your spending patterns, savings rate, and investment
              performance on demand.
            </p>
            <Button
              onClick={generateInsights}
              disabled={isGenerating}
              className="gap-2"
              data-ocid="insights.generate.button"
            >
              <Lightbulb className="w-4 h-4" />
              {isGenerating
                ? "Analyzing..."
                : generated
                  ? "Refresh Insights"
                  : "Generate Insights"}
            </Button>
          </CardContent>
        </Card>
      </div>

      <AnimatePresence>
        {generated && insights.length > 0 && (
          <div className="px-4 space-y-3">
            {insights.map((insight, i) => {
              const Icon = insight.icon;
              return (
                <motion.div
                  key={insight.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08, duration: 0.3 }}
                >
                  <Card className="card-finance">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${getBadgeClass(insight.badgeVariant).replace("text-", "text-").replace("bg-", "bg-")}`}
                        >
                          <Icon
                            className={`w-5 h-5 ${insight.badgeVariant === "positive" ? "text-income" : insight.badgeVariant === "negative" ? "text-expense" : insight.badgeVariant === "info" ? "text-primary" : "text-muted-foreground"}`}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <p className="font-semibold text-sm">
                              {insight.title}
                            </p>
                            <Badge
                              className={`text-xs flex-shrink-0 ${getBadgeClass(insight.badgeVariant)}`}
                            >
                              {insight.badge}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {insight.description}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </AnimatePresence>

      {generated && insights.length === 0 && (
        <div className="px-4 text-center text-muted-foreground py-8">
          <p>Not enough data yet. Add more transactions to get insights!</p>
        </div>
      )}
    </div>
  );
}
