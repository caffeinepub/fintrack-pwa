import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type Transaction, formatCurrency, useFinance } from "@/lib/useFinance";
import { jsPDF } from "jspdf";
import { Download, FileText, Table2 } from "lucide-react";
import Papa from "papaparse";
import React, { useState, useMemo } from "react";
import { toast } from "sonner";

export default function Reports() {
  const { transactions, categories, accounts, investments, settings } =
    useFinance();

  const now = new Date();
  const defaultFrom = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  const defaultTo = now.toISOString().split("T")[0];

  const [dateFrom, setDateFrom] = useState(defaultFrom);
  const [dateTo, setDateTo] = useState(defaultTo);
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [isExportingCSV, setIsExportingCSV] = useState(false);

  const filtered = useMemo(
    () => transactions.filter((t) => t.date >= dateFrom && t.date <= dateTo),
    [transactions, dateFrom, dateTo],
  );

  const income = useMemo(
    () =>
      filtered
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + t.amount, 0),
    [filtered],
  );

  const expenses = useMemo(
    () =>
      filtered
        .filter((t) => t.type === "expense")
        .reduce((s, t) => s + t.amount, 0),
    [filtered],
  );

  const expenseByCategory = useMemo(() => {
    const byCat: Record<string, number> = {};
    for (const t of filtered.filter((t) => t.type === "expense")) {
      const catName =
        categories.find((c) => c.id === t.categoryId)?.name ?? "Other";
      byCat[catName] = (byCat[catName] ?? 0) + t.amount;
    }
    return Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  }, [filtered, categories]);

  const top10 = useMemo(
    () => [...filtered].sort((a, b) => b.amount - a.amount).slice(0, 10),
    [filtered],
  );

  const totalNetWorth =
    accounts.reduce((s, a) => s + a.currentBalance, 0) +
    investments.reduce((s, i) => s + i.currentValue, 0);

  function getCatName(id: string) {
    return categories.find((c) => c.id === id)?.name ?? "Unknown";
  }
  function getAccName(id: string) {
    return accounts.find((a) => a.id === id)?.name ?? "Unknown";
  }

  function getTxTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      income: "Income",
      expense: "Expense",
      investment_purchase: "Inv. Purchase",
      investment_withdrawal: "Inv. Withdrawal",
      reconciliation: "Reconciliation",
    };
    return labels[type] ?? type;
  }

  async function exportCSV() {
    setIsExportingCSV(true);
    try {
      const rows = filtered.map((t) => ({
        Date: t.date,
        Type: getTxTypeLabel(t.type),
        Category: getCatName(t.categoryId),
        Subcategory: t.subcategory ?? "",
        Account: getAccName(t.accountId),
        Amount:
          t.type === "expense" || t.type === "investment_purchase"
            ? -t.amount
            : t.amount,
        Notes: t.notes ?? "",
      }));

      const csv = Papa.unparse(rows);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fintrack-report-${dateFrom}-to-${dateTo}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("CSV exported!");
    } catch {
      toast.error("CSV export failed");
    } finally {
      setIsExportingCSV(false);
    }
  }

  async function exportPDF() {
    setIsExportingPDF(true);
    try {
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();
      let y = 20;

      // Header
      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      doc.text("FinTrack — Financial Report", pageW / 2, y, {
        align: "center",
      });
      y += 8;

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100);
      doc.text(`Period: ${dateFrom} to ${dateTo}`, pageW / 2, y, {
        align: "center",
      });
      y += 10;

      // Summary
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(0);
      doc.text("Summary", 20, y);
      y += 6;

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      const summaryRows: [string, string][] = [
        ["Total Income", formatCurrency(income, settings.currency)],
        ["Total Expenses", formatCurrency(expenses, settings.currency)],
        ["Net Savings", formatCurrency(income - expenses, settings.currency)],
        ["Net Worth", formatCurrency(totalNetWorth, settings.currency)],
      ];
      for (const [label, value] of summaryRows) {
        doc.text(label, 20, y);
        doc.text(value, pageW - 20, y, { align: "right" });
        y += 6;
      }
      y += 8;

      // Expense Breakdown
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Expense Breakdown", 20, y);
      y += 6;

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");

      // Header row
      doc.setFillColor(240, 240, 240);
      doc.rect(20, y - 4, pageW - 40, 6, "F");
      doc.text("Category", 22, y);
      doc.text("Amount", 100, y);
      doc.text("%", pageW - 20, y, { align: "right" });
      y += 6;

      for (const [cat, amt] of expenseByCategory) {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        doc.text(cat, 22, y);
        doc.text(formatCurrency(amt, settings.currency), 100, y);
        doc.text(
          `${expenses > 0 ? ((amt / expenses) * 100).toFixed(1) : 0}%`,
          pageW - 20,
          y,
          { align: "right" },
        );
        y += 5;
      }
      y += 8;

      // Top Transactions
      if (y > 220) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text("Top 10 Transactions", 20, y);
      y += 6;

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setFillColor(240, 240, 240);
      doc.rect(20, y - 4, pageW - 40, 6, "F");
      doc.text("Date", 22, y);
      doc.text("Category", 50, y);
      doc.text("Account", 100, y);
      doc.text("Amount", pageW - 20, y, { align: "right" });
      y += 6;

      for (const tx of top10) {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        doc.text(tx.date, 22, y);
        doc.text(getCatName(tx.categoryId), 50, y);
        doc.text(getAccName(tx.accountId), 100, y);
        doc.text(formatCurrency(tx.amount, settings.currency), pageW - 20, y, {
          align: "right",
        });
        y += 5;
      }

      // Footer
      const totalPages = doc.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(
          `Generated by FinTrack · Page ${i} of ${totalPages}`,
          pageW / 2,
          290,
          { align: "center" },
        );
      }

      doc.save(`fintrack-report-${dateFrom}-to-${dateTo}.pdf`);
      toast.success("PDF exported!");
    } catch (err) {
      console.error(err);
      toast.error("PDF export failed");
    } finally {
      setIsExportingPDF(false);
    }
  }

  return (
    <div className="space-y-4 pb-4 fade-in">
      <div className="px-4 pt-2">
        <h1 className="text-xl font-bold">Reports</h1>
        <p className="text-xs text-muted-foreground">
          Export your financial data
        </p>
      </div>

      {/* Date Range */}
      <div className="px-4">
        <Card className="card-finance">
          <CardContent className="p-4 space-y-3">
            <p className="text-sm font-medium">Date Range</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs mb-1">From</Label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-9"
                />
              </div>
              <div>
                <Label className="text-xs mb-1">To</Label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-9"
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {filtered.length} transactions in range
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Export buttons */}
      <div className="px-4 grid grid-cols-2 gap-3">
        <Button
          onClick={exportPDF}
          disabled={isExportingPDF}
          className="gap-2 h-12"
          data-ocid="reports.export_pdf.button"
        >
          <FileText className="w-4 h-4" />
          {isExportingPDF ? "Generating..." : "Export PDF"}
        </Button>
        <Button
          variant="outline"
          onClick={exportCSV}
          disabled={isExportingCSV}
          className="gap-2 h-12"
          data-ocid="reports.export_csv.button"
        >
          <Table2 className="w-4 h-4" />
          {isExportingCSV ? "Exporting..." : "Export CSV"}
        </Button>
      </div>

      {/* Income Summary */}
      <div className="px-4">
        <Card className="card-finance">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Download className="w-4 h-4 text-income" />
              Income Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-2">
              {filtered
                .filter((t) => t.type === "income")
                .reduce((acc: { cat: string; amt: number }[], t) => {
                  const cat = getCatName(t.categoryId);
                  const existing = acc.find((x) => x.cat === cat);
                  if (existing) existing.amt += t.amount;
                  else acc.push({ cat, amt: t.amount });
                  return acc;
                }, [])
                .sort((a, b) => b.amt - a.amt)
                .map((row) => (
                  <div
                    key={row.cat}
                    className="flex justify-between items-center py-1.5 border-b border-border last:border-0"
                  >
                    <span className="text-sm">{row.cat}</span>
                    <span className="text-sm font-semibold tabular-nums text-income">
                      {formatCurrency(row.amt, settings.currency)}
                    </span>
                  </div>
                ))}
              <div className="flex justify-between items-center pt-1 font-semibold">
                <span>Total Income</span>
                <span className="tabular-nums text-income">
                  {formatCurrency(income, settings.currency)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Expense Breakdown */}
      <div className="px-4">
        <Card className="card-finance">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Download className="w-4 h-4 text-expense" />
              Expense Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-2">
              {expenseByCategory.map(([cat, amt]) => (
                <div
                  key={cat}
                  className="flex items-center justify-between py-1.5 border-b border-border last:border-0"
                >
                  <div className="flex-1">
                    <div className="flex justify-between mb-1">
                      <span className="text-sm">{cat}</span>
                      <span className="text-sm font-semibold tabular-nums text-expense">
                        {formatCurrency(amt, settings.currency)}
                      </span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-expense rounded-full"
                        style={{
                          width: `${expenses > 0 ? (amt / expenses) * 100 : 0}%`,
                        }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {expenses > 0 ? ((amt / expenses) * 100).toFixed(1) : 0}%
                      of total
                    </p>
                  </div>
                </div>
              ))}
              <div className="flex justify-between items-center pt-1 font-semibold">
                <span>Total Expenses</span>
                <span className="tabular-nums text-expense">
                  {formatCurrency(expenses, settings.currency)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Transactions */}
      <div className="px-4">
        <Card className="card-finance">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Top 10 Transactions</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="space-y-2">
              {top10.map((tx) => (
                <div
                  key={tx.id}
                  className="flex justify-between items-center py-1.5 border-b border-border last:border-0"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {getCatName(tx.categoryId)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {tx.date} · {getAccName(tx.accountId)}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-bold tabular-nums ${tx.type === "income" ? "text-income" : "text-expense"}`}
                  >
                    {formatCurrency(tx.amount, settings.currency)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Net Worth Summary */}
      <div className="px-4">
        <Card className="card-finance bg-primary text-primary-foreground">
          <CardContent className="p-4 space-y-3">
            <p className="font-semibold">Net Worth Summary</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-primary-foreground/70">
                  Accounts Total
                </p>
                <p className="font-bold tabular-nums">
                  {formatCurrency(
                    accounts.reduce((s, a) => s + a.currentBalance, 0),
                    settings.currency,
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs text-primary-foreground/70">
                  Investments Total
                </p>
                <p className="font-bold tabular-nums">
                  {formatCurrency(
                    investments.reduce((s, i) => s + i.currentValue, 0),
                    settings.currency,
                  )}
                </p>
              </div>
              <div className="col-span-2 border-t border-primary-foreground/20 pt-3">
                <p className="text-xs text-primary-foreground/70">Net Worth</p>
                <p className="text-2xl font-bold tabular-nums">
                  {formatCurrency(totalNetWorth, settings.currency)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
