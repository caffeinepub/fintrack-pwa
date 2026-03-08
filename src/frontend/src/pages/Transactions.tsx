import TransactionModal from "@/components/finance/TransactionModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type Transaction, formatCurrency, useFinance } from "@/lib/useFinance";
import {
  CalendarDays,
  Edit2,
  Filter,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import React, { useState, useMemo } from "react";
import { toast } from "sonner";

const TX_TYPE_LABELS: Record<string, string> = {
  income: "Income",
  expense: "Expense",
  investment_purchase: "Inv. Purchase",
  investment_withdrawal: "Inv. Withdrawal",
  reconciliation: "Reconciliation",
};

const TX_TYPE_COLORS: Record<string, string> = {
  income: "bg-income/10 text-income",
  expense: "bg-expense/10 text-expense",
  investment_purchase: "bg-investment/10 text-investment",
  investment_withdrawal: "bg-investment/10 text-investment",
  reconciliation: "bg-muted text-muted-foreground",
};

const PAGE_SIZE = 20;

export default function Transactions() {
  const { transactions, accounts, categories, deleteTransaction, settings } =
    useFinance();

  // Filters
  const [search, setSearch] = useState("");
  const [filterAccount, setFilterAccount] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);

  // Modals
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editTx, setEditTx] = useState<Transaction | null>(null);
  const [deleteTx, setDeleteTx] = useState<Transaction | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (filterAccount !== "all" && t.accountId !== filterAccount)
        return false;
      if (filterCategory !== "all" && t.categoryId !== filterCategory)
        return false;
      if (filterType !== "all" && t.type !== filterType) return false;
      if (filterDateFrom && t.date < filterDateFrom) return false;
      if (filterDateTo && t.date > filterDateTo) return false;
      if (search) {
        const q = search.toLowerCase();
        const catName =
          categories.find((c) => c.id === t.categoryId)?.name ?? "";
        const accName = accounts.find((a) => a.id === t.accountId)?.name ?? "";
        if (
          !catName.toLowerCase().includes(q) &&
          !accName.toLowerCase().includes(q) &&
          !(t.notes ?? "").toLowerCase().includes(q) &&
          !t.amount.toString().includes(q)
        )
          return false;
      }
      return true;
    });
  }, [
    transactions,
    filterAccount,
    filterCategory,
    filterType,
    filterDateFrom,
    filterDateTo,
    search,
    categories,
    accounts,
  ]);

  const visible = filtered.slice(0, page * PAGE_SIZE);
  const hasMore = visible.length < filtered.length;

  async function handleDelete() {
    if (!deleteTx) return;
    setIsDeleting(true);
    try {
      await deleteTransaction(deleteTx);
      toast.success("Transaction deleted");
      setDeleteTx(null);
    } catch {
      toast.error("Failed to delete");
    } finally {
      setIsDeleting(false);
    }
  }

  function getAmountColor(type: string): string {
    if (type === "income") return "text-income";
    if (type === "expense") return "text-expense";
    if (type === "investment_purchase" || type === "investment_withdrawal")
      return "text-investment";
    return "text-muted-foreground";
  }

  function getAmountPrefix(type: string): string {
    if (type === "income" || type === "investment_withdrawal") return "+";
    if (type === "expense" || type === "investment_purchase") return "-";
    return "";
  }

  return (
    <div className="space-y-4 pb-4 fade-in">
      {/* Header */}
      <div className="px-4 pt-2 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Transactions</h1>
          <p className="text-xs text-muted-foreground">
            {filtered.length} records
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowFilters((p) => !p)}
          className="gap-1.5"
        >
          <Filter className="w-3.5 h-3.5" />
          Filters
        </Button>
      </div>

      {/* Search */}
      <div className="px-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search transactions..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
            data-ocid="transactions.filter.search_input"
          />
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="px-4 space-y-2 bg-muted/40 mx-4 rounded-2xl p-3">
          <div className="grid grid-cols-2 gap-2">
            <Select
              value={filterAccount}
              onValueChange={(v) => {
                setFilterAccount(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="Account" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Accounts</SelectItem>
                {accounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={filterCategory}
              onValueChange={(v) => {
                setFilterCategory(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={filterType}
              onValueChange={(v) => {
                setFilterType(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="income">Income</SelectItem>
                <SelectItem value="expense">Expense</SelectItem>
                <SelectItem value="investment_purchase">
                  Inv. Purchase
                </SelectItem>
                <SelectItem value="investment_withdrawal">
                  Inv. Withdrawal
                </SelectItem>
                <SelectItem value="reconciliation">Reconciliation</SelectItem>
              </SelectContent>
            </Select>
            <div className="space-y-1">
              <Input
                type="date"
                value={filterDateFrom}
                onChange={(e) => {
                  setFilterDateFrom(e.target.value);
                  setPage(1);
                }}
                className="h-9 text-sm"
                placeholder="From"
              />
            </div>
          </div>
          <Input
            type="date"
            value={filterDateTo}
            onChange={(e) => {
              setFilterDateTo(e.target.value);
              setPage(1);
            }}
            className="h-9 text-sm"
            placeholder="To"
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setFilterAccount("all");
              setFilterCategory("all");
              setFilterType("all");
              setFilterDateFrom("");
              setFilterDateTo("");
              setSearch("");
            }}
            className="text-xs h-7 text-muted-foreground"
          >
            Clear filters
          </Button>
        </div>
      )}

      {/* Transaction List */}
      <div className="px-4 space-y-2" data-ocid="transactions.list.table">
        {visible.length === 0 ? (
          <div
            className="text-center py-12 text-muted-foreground"
            data-ocid="transactions.list.empty_state"
          >
            <CalendarDays className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No transactions found</p>
            <p className="text-sm">Add your first transaction to get started</p>
          </div>
        ) : (
          visible.map((tx, i) => {
            const cat = categories.find((c) => c.id === tx.categoryId);
            const acc = accounts.find((a) => a.id === tx.accountId);
            return (
              <Card
                key={tx.id}
                className="card-finance"
                data-ocid={`transactions.list.item.${i + 1}`}
              >
                <CardContent className="p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <Badge
                          variant="secondary"
                          className={`text-xs px-1.5 py-0 ${TX_TYPE_COLORS[tx.type]}`}
                        >
                          {TX_TYPE_LABELS[tx.type]}
                        </Badge>
                      </div>
                      <p className="font-semibold text-sm truncate">
                        {cat?.name ?? "Unknown"}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className="text-xs text-muted-foreground">
                          {acc?.name}
                        </span>
                        <span className="text-muted-foreground/40">·</span>
                        <span className="text-xs text-muted-foreground">
                          {tx.date}
                        </span>
                      </div>
                      {tx.notes && (
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {tx.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <p
                        className={`font-bold tabular-nums text-base ${getAmountColor(tx.type)}`}
                      >
                        {getAmountPrefix(tx.type)}
                        {formatCurrency(tx.amount, settings.currency)}
                      </p>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setEditTx(tx)}
                          className="p-1.5 rounded-lg hover:bg-muted transition-colors"
                          data-ocid={`transactions.list.edit_button.${i + 1}`}
                        >
                          <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTx(tx)}
                          className="p-1.5 rounded-lg hover:bg-expense/10 transition-colors"
                          data-ocid={`transactions.list.delete_button.${i + 1}`}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-expense" />
                        </button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}

        {hasMore && (
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setPage((p) => p + 1)}
            data-ocid="transactions.pagination_next"
          >
            Load more ({filtered.length - visible.length} remaining)
          </Button>
        )}
      </div>

      {/* FAB */}
      <button
        type="button"
        onClick={() => setAddModalOpen(true)}
        className="fixed bottom-24 right-4 w-14 h-14 rounded-full bg-primary shadow-fab flex items-center justify-center transition-transform active:scale-95 z-10"
        style={{ bottom: "calc(5rem + env(safe-area-inset-bottom, 0px))" }}
        data-ocid="transactions.add.open_modal_button"
      >
        <Plus className="w-6 h-6 text-primary-foreground" />
      </button>

      {/* Add Modal */}
      <TransactionModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
      />

      {/* Edit Modal */}
      {editTx && (
        <TransactionModal
          open={!!editTx}
          onClose={() => setEditTx(null)}
          transaction={editTx}
        />
      )}

      {/* Delete Confirm */}
      <Dialog open={!!deleteTx} onOpenChange={(v) => !v && setDeleteTx(null)}>
        <DialogContent data-ocid="transactions.delete.dialog">
          <DialogHeader>
            <DialogTitle>Delete Transaction?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will permanently delete the transaction and reverse its effect
            on account balances.
          </p>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteTx(null)}
              data-ocid="transactions.delete.cancel_button"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
              data-ocid="transactions.delete.confirm_button"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
