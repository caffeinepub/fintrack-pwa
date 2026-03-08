import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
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
import {
  type Investment,
  type InvestmentType,
  formatCurrency,
  useFinance,
} from "@/lib/useFinance";
import {
  Edit2,
  Plus,
  RefreshCw,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

const INV_TYPES: { value: InvestmentType; label: string; color: string }[] = [
  { value: "stocks", label: "Stocks", color: "bg-primary/10 text-primary" },
  {
    value: "mutual_funds",
    label: "Mutual Funds",
    color: "bg-income/10 text-income",
  },
  {
    value: "fixed_deposits",
    label: "Fixed Deposits",
    color: "bg-insights/10 text-insights",
  },
  {
    value: "crypto",
    label: "Crypto",
    color: "bg-investment/10 text-investment",
  },
  { value: "other", label: "Other", color: "bg-muted text-muted-foreground" },
];

const EMPTY_FORM = {
  name: "",
  type: "stocks" as InvestmentType,
  amountInvested: "",
  currentValue: "",
  accountId: "",
};

export default function Investments() {
  const {
    investments,
    accounts,
    addInvestment,
    updateInvestment,
    deleteInvestment,
    updateInvestmentPrice,
    settings,
  } = useFinance();

  const [addOpen, setAddOpen] = useState(false);
  const [editInv, setEditInv] = useState<Investment | null>(null);
  const [deleteInv, setDeleteInv] = useState<Investment | null>(null);
  const [priceUpdateInv, setPriceUpdateInv] = useState<Investment | null>(null);
  const [newPrice, setNewPrice] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const totalInvested = investments.reduce((s, i) => s + i.amountInvested, 0);
  const totalCurrent = investments.reduce((s, i) => s + i.currentValue, 0);
  const totalPnL = totalCurrent - totalInvested;
  const pnlPct = totalInvested > 0 ? (totalPnL / totalInvested) * 100 : 0;

  const byType = useMemo(() => {
    const groups: Record<string, Investment[]> = {};
    for (const inv of investments) {
      if (!groups[inv.type]) groups[inv.type] = [];
      groups[inv.type].push(inv);
    }
    return groups;
  }, [investments]);

  function openAdd() {
    setForm({ ...EMPTY_FORM, accountId: accounts[0]?.id ?? "" });
    setEditInv(null);
    setAddOpen(true);
  }

  function openEdit(inv: Investment) {
    setForm({
      name: inv.name,
      type: inv.type,
      amountInvested: inv.amountInvested.toString(),
      currentValue: inv.currentValue.toString(),
      accountId: inv.accountId,
    });
    setEditInv(inv);
    setAddOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || !form.amountInvested) return;
    setIsSaving(true);
    try {
      if (editInv) {
        await updateInvestment({
          ...editInv,
          name: form.name,
          type: form.type,
          amountInvested: Number.parseFloat(form.amountInvested),
          currentValue: Number.parseFloat(
            form.currentValue || form.amountInvested,
          ),
          accountId: form.accountId,
        });
        toast.success("Investment updated");
      } else {
        await addInvestment({
          name: form.name,
          type: form.type,
          amountInvested: Number.parseFloat(form.amountInvested),
          currentValue: Number.parseFloat(
            form.currentValue || form.amountInvested,
          ),
          accountId: form.accountId,
        });
        toast.success("Investment added");
      }
      setAddOpen(false);
    } catch {
      toast.error("Failed to save");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteInv) return;
    setIsDeleting(true);
    try {
      await deleteInvestment(deleteInv.id);
      toast.success("Investment deleted");
      setDeleteInv(null);
    } catch {
      toast.error("Failed to delete");
    } finally {
      setIsDeleting(false);
    }
  }

  async function handlePriceUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!priceUpdateInv || !newPrice) return;
    setIsSaving(true);
    try {
      await updateInvestmentPrice(
        priceUpdateInv.id,
        Number.parseFloat(newPrice),
      );
      toast.success("Price updated");
      setPriceUpdateInv(null);
      setNewPrice("");
    } catch {
      toast.error("Failed to update price");
    } finally {
      setIsSaving(false);
    }
  }

  function getInvTypeInfo(type: InvestmentType) {
    return INV_TYPES.find((t) => t.value === type) ?? INV_TYPES[4];
  }

  return (
    <div className="space-y-4 pb-4 fade-in">
      <div className="px-4 pt-2 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Investments</h1>
          <p className="text-xs text-muted-foreground">
            {investments.length} holdings
          </p>
        </div>
        <Button
          size="sm"
          onClick={openAdd}
          className="gap-1.5"
          data-ocid="investments.add.open_modal_button"
        >
          <Plus className="w-3.5 h-3.5" /> Add
        </Button>
      </div>

      {/* Summary */}
      <div className="px-4 grid grid-cols-2 gap-3">
        <Card className="card-finance bg-primary text-primary-foreground col-span-2">
          <CardContent className="p-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-primary-foreground/70 mb-1">
                  Invested
                </p>
                <p className="font-bold tabular-nums">
                  {formatCurrency(totalInvested, settings.currency)}
                </p>
              </div>
              <div>
                <p className="text-xs text-primary-foreground/70 mb-1">
                  Current
                </p>
                <p className="font-bold tabular-nums">
                  {formatCurrency(totalCurrent, settings.currency)}
                </p>
              </div>
              <div>
                <p className="text-xs text-primary-foreground/70 mb-1">P&L</p>
                <p
                  className={`font-bold tabular-nums ${totalPnL >= 0 ? "text-green-300" : "text-red-300"}`}
                >
                  {totalPnL >= 0 ? "+" : ""}
                  {formatCurrency(totalPnL, settings.currency)}
                </p>
                <p
                  className={`text-xs ${pnlPct >= 0 ? "text-green-300" : "text-red-300"}`}
                >
                  {pnlPct >= 0 ? "+" : ""}
                  {pnlPct.toFixed(2)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Investments by type */}
      <div className="px-4 space-y-4" data-ocid="investments.list.table">
        {investments.length === 0 ? (
          <div
            className="text-center py-12 text-muted-foreground"
            data-ocid="investments.list.empty_state"
          >
            <TrendingUp className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No investments yet</p>
            <p className="text-sm">Track your stocks, mutual funds, and more</p>
          </div>
        ) : (
          Object.entries(byType).map(([type, invs]) => {
            const typeInfo = getInvTypeInfo(type as InvestmentType);
            return (
              <div key={type}>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                  {typeInfo.label}
                </p>
                <div className="space-y-2">
                  {invs.map((inv, i) => {
                    const pnl = inv.currentValue - inv.amountInvested;
                    const pnlP =
                      inv.amountInvested > 0
                        ? (pnl / inv.amountInvested) * 100
                        : 0;
                    const acc = accounts.find((a) => a.id === inv.accountId);
                    return (
                      <Card
                        key={inv.id}
                        className="card-finance"
                        data-ocid={`investments.list.item.${i + 1}`}
                      >
                        <CardHeader className="p-4 pb-2">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-2">
                              <Badge className={`text-xs ${typeInfo.color}`}>
                                {typeInfo.label}
                              </Badge>
                            </div>
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setPriceUpdateInv(inv);
                                  setNewPrice(inv.currentValue.toString());
                                }}
                                className="p-1.5 rounded-lg hover:bg-muted transition-colors"
                                data-ocid={`investments.list.update_price_button.${i + 1}`}
                              >
                                <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEdit(inv)}
                                className="p-1.5 rounded-lg hover:bg-muted transition-colors"
                                data-ocid={`investments.list.edit_button.${i + 1}`}
                              >
                                <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteInv(inv)}
                                className="p-1.5 rounded-lg hover:bg-expense/10 transition-colors"
                                data-ocid={`investments.list.delete_button.${i + 1}`}
                              >
                                <Trash2 className="w-3.5 h-3.5 text-expense" />
                              </button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="px-4 pb-4 pt-1">
                          <p className="font-semibold text-base mb-2">
                            {inv.name}
                          </p>
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <p className="text-xs text-muted-foreground">
                                Invested
                              </p>
                              <p className="text-sm font-semibold tabular-nums">
                                {formatCurrency(
                                  inv.amountInvested,
                                  settings.currency,
                                )}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">
                                Current
                              </p>
                              <p className="text-sm font-semibold tabular-nums">
                                {formatCurrency(
                                  inv.currentValue,
                                  settings.currency,
                                )}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">
                                P&L
                              </p>
                              <div className="flex items-center gap-0.5">
                                {pnl >= 0 ? (
                                  <TrendingUp className="w-3 h-3 text-income" />
                                ) : (
                                  <TrendingDown className="w-3 h-3 text-expense" />
                                )}
                                <p
                                  className={`text-sm font-semibold tabular-nums ${pnl >= 0 ? "text-income" : "text-expense"}`}
                                >
                                  {pnl >= 0 ? "+" : ""}
                                  {formatCurrency(pnl, settings.currency)}
                                </p>
                              </div>
                              <p
                                className={`text-xs ${pnlP >= 0 ? "text-income" : "text-expense"}`}
                              >
                                {pnlP >= 0 ? "+" : ""}
                                {pnlP.toFixed(2)}%
                              </p>
                            </div>
                          </div>
                          {acc && (
                            <p className="text-xs text-muted-foreground mt-2">
                              Via {acc.name}
                            </p>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add/Edit Modal */}
      <Dialog open={addOpen} onOpenChange={(v) => !v && setAddOpen(false)}>
        <DialogContent data-ocid="investments.modal">
          <DialogHeader>
            <DialogTitle>
              {editInv ? "Edit Investment" : "Add Investment"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Investment Name *</Label>
              <Input
                placeholder="e.g., HDFC Nifty 50 Fund"
                value={form.name}
                onChange={(e) =>
                  setForm((p) => ({ ...p, name: e.target.value }))
                }
                required
                data-ocid="investments.name.input"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select
                value={form.type}
                onValueChange={(v) =>
                  setForm((p) => ({ ...p, type: v as InvestmentType }))
                }
              >
                <SelectTrigger data-ocid="investments.type.select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INV_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Amount Invested *</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    ₹
                  </span>
                  <Input
                    type="number"
                    placeholder="0"
                    value={form.amountInvested}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, amountInvested: e.target.value }))
                    }
                    className="pl-7"
                    required
                    min="0"
                    data-ocid="investments.amount.input"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Current Value</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    ₹
                  </span>
                  <Input
                    type="number"
                    placeholder="Same as invested"
                    value={form.currentValue}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, currentValue: e.target.value }))
                    }
                    className="pl-7"
                    min="0"
                  />
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Account Used</Label>
              <Select
                value={form.accountId}
                onValueChange={(v) => setForm((p) => ({ ...p, accountId: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select account" />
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
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
                data-ocid="investments.modal.cancel_button"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                data-ocid="investments.modal.submit_button"
              >
                {isSaving ? "Saving..." : editInv ? "Update" : "Add"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Price Update Modal */}
      <Dialog
        open={!!priceUpdateInv}
        onOpenChange={(v) => !v && setPriceUpdateInv(null)}
      >
        <DialogContent data-ocid="investments.price_update.dialog">
          <DialogHeader>
            <DialogTitle>Update Price — {priceUpdateInv?.name}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Updating the price will NOT affect your account balance. It only
            changes the investment's current value.
          </p>
          <form onSubmit={handlePriceUpdate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Current Market Value</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  ₹
                </span>
                <Input
                  type="number"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  className="pl-7 text-lg font-semibold"
                  required
                  min="0"
                  autoFocus
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPriceUpdateInv(null)}
                data-ocid="investments.price_update.cancel_button"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                data-ocid="investments.price_update.confirm_button"
              >
                {isSaving ? "Updating..." : "Update Price"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <Dialog open={!!deleteInv} onOpenChange={(v) => !v && setDeleteInv(null)}>
        <DialogContent data-ocid="investments.delete.dialog">
          <DialogHeader>
            <DialogTitle>Delete Investment?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Delete <strong>{deleteInv?.name}</strong>? This action cannot be
            undone.
          </p>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteInv(null)}
              data-ocid="investments.delete.cancel_button"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
              data-ocid="investments.delete.confirm_button"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
