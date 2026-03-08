import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  type Transaction,
  type TransactionType,
  formatCurrency,
  useFinance,
} from "@/lib/useFinance";
import type React from "react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  transaction?: Transaction;
  defaultType?: TransactionType;
}

const TRANSACTION_TYPES: {
  value: TransactionType;
  label: string;
  color: string;
}[] = [
  { value: "income", label: "Income", color: "text-income" },
  { value: "expense", label: "Expense", color: "text-expense" },
  {
    value: "investment_purchase",
    label: "Investment Purchase",
    color: "text-investment",
  },
  {
    value: "investment_withdrawal",
    label: "Investment Withdrawal",
    color: "text-investment",
  },
  {
    value: "reconciliation",
    label: "Reconciliation Adjustment",
    color: "text-muted-foreground",
  },
];

export default function TransactionModal({
  open,
  onClose,
  transaction,
  defaultType = "expense",
}: TransactionModalProps) {
  const {
    categories,
    accounts,
    investments,
    settings,
    addTransaction,
    updateTransaction,
  } = useFinance();

  const [type, setType] = useState<TransactionType>(
    transaction?.type ?? defaultType,
  );
  const [amount, setAmount] = useState(transaction?.amount?.toString() ?? "");
  const [categoryId, setCategoryId] = useState(transaction?.categoryId ?? "");
  const [subcategory, setSubcategory] = useState(
    transaction?.subcategory ?? "",
  );
  const [accountId, setAccountId] = useState(transaction?.accountId ?? "");
  const [investmentId, setInvestmentId] = useState(
    transaction?.investmentId ?? "",
  );
  const [date, setDate] = useState(
    transaction?.date ?? new Date().toISOString().split("T")[0],
  );
  const [notes, setNotes] = useState(transaction?.notes ?? "");
  const [isSaving, setIsSaving] = useState(false);

  const isDetailed = settings.entryMode === "detailed";
  const isInvestmentType =
    type === "investment_purchase" || type === "investment_withdrawal";

  const filteredCategories = categories.filter((c) => {
    if (type === "income") return c.type === "income";
    if (type === "expense" || type === "reconciliation")
      return c.type === "expense";
    return c.type === "expense"; // investment types use expense categories
  });

  useEffect(() => {
    if (transaction) {
      setType(transaction.type);
      setAmount(transaction.amount.toString());
      setCategoryId(transaction.categoryId);
      setSubcategory(transaction.subcategory ?? "");
      setAccountId(transaction.accountId);
      setInvestmentId(transaction.investmentId ?? "");
      setDate(transaction.date);
      setNotes(transaction.notes ?? "");
    } else {
      setType(defaultType);
      setAmount("");
      setCategoryId("");
      setSubcategory("");
      setAccountId(accounts[0]?.id ?? "");
      setInvestmentId("");
      setDate(new Date().toISOString().split("T")[0]);
      setNotes("");
    }
  }, [transaction, defaultType, accounts]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || !categoryId || !accountId) {
      toast.error("Please fill in required fields");
      return;
    }

    setIsSaving(true);
    try {
      const data = {
        type,
        amount: Number.parseFloat(amount),
        categoryId,
        subcategory: isDetailed ? subcategory : undefined,
        accountId,
        investmentId: isInvestmentType ? investmentId : undefined,
        date,
        notes: isDetailed ? notes : undefined,
      };

      if (transaction) {
        await updateTransaction(transaction, { ...transaction, ...data });
        toast.success("Transaction updated");
      } else {
        await addTransaction(data);
        toast.success("Transaction added");
      }
      onClose();
    } catch {
      toast.error("Failed to save transaction");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        className="sm:max-w-md max-h-[90vh] overflow-y-auto"
        data-ocid="transactions.modal"
      >
        <DialogHeader>
          <DialogTitle>
            {transaction ? "Edit Transaction" : "Add Transaction"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type */}
          <div className="space-y-1.5">
            <Label>Type</Label>
            <Select
              value={type}
              onValueChange={(v) => setType(v as TransactionType)}
            >
              <SelectTrigger data-ocid="transactions.type.select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TRANSACTION_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    <span className={t.color}>{t.label}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Amount */}
          <div className="space-y-1.5">
            <Label>
              Amount <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                ₹
              </span>
              <Input
                type="number"
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="pl-7 text-lg font-semibold"
                required
                min="0"
                step="0.01"
                data-ocid="transactions.amount.input"
              />
            </div>
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <Label>
              Category <span className="text-destructive">*</span>
            </Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger data-ocid="transactions.category.select">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {filteredCategories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Subcategory - detailed mode */}
          {isDetailed && (
            <div className="space-y-1.5">
              <Label>Subcategory</Label>
              <Input
                placeholder="Optional subcategory"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
              />
            </div>
          )}

          {/* Account */}
          <div className="space-y-1.5">
            <Label>
              Account <span className="text-destructive">*</span>
            </Label>
            <Select value={accountId} onValueChange={setAccountId}>
              <SelectTrigger data-ocid="transactions.account.select">
                <SelectValue placeholder="Select account" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name} — {formatCurrency(a.currentBalance)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Investment - for investment types */}
          {isInvestmentType && (
            <div className="space-y-1.5">
              <Label>Investment</Label>
              <Select value={investmentId} onValueChange={setInvestmentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select investment (optional)" />
                </SelectTrigger>
                <SelectContent>
                  {investments.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Date - detailed mode */}
          {isDetailed && (
            <div className="space-y-1.5">
              <Label>Date</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          )}

          {/* Notes - detailed mode */}
          {isDetailed && (
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Textarea
                placeholder="Optional notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                data-ocid="transactions.notes.textarea"
              />
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={onClose}
              data-ocid="transactions.modal.cancel_button"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={isSaving}
              data-ocid="transactions.modal.submit_button"
            >
              {isSaving
                ? "Saving..."
                : transaction
                  ? "Update"
                  : "Add Transaction"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
