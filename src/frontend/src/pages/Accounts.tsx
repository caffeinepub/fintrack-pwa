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
import { type Account, formatCurrency, useFinance } from "@/lib/useFinance";
import {
  AlertCircle,
  Building2,
  Edit2,
  Plus,
  RefreshCw,
  Trash2,
  Wallet,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { toast } from "sonner";

export default function Accounts() {
  const {
    accounts,
    transactions,
    categories,
    addAccount,
    updateAccount,
    deleteAccount,
    addTransaction,
    settings,
  } = useFinance();

  const [addOpen, setAddOpen] = useState(false);
  const [editAccount, setEditAccount] = useState<Account | null>(null);
  const [deleteAcc, setDeleteAcc] = useState<Account | null>(null);
  const [reconcileAcc, setReconcileAcc] = useState<Account | null>(null);
  const [reconcileBalance, setReconcileBalance] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Form state
  const [form, setForm] = useState({
    name: "",
    type: "bank" as "bank" | "cash",
    openingBalance: "",
  });

  function openAdd() {
    setForm({ name: "", type: "bank", openingBalance: "" });
    setEditAccount(null);
    setAddOpen(true);
  }

  function openEdit(acc: Account) {
    setForm({
      name: acc.name,
      type: acc.type,
      openingBalance: acc.openingBalance.toString(),
    });
    setEditAccount(acc);
    setAddOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name) return;
    setIsSaving(true);
    try {
      if (editAccount) {
        const delta =
          Number.parseFloat(form.openingBalance) - editAccount.openingBalance;
        await updateAccount({
          ...editAccount,
          name: form.name,
          type: form.type,
          openingBalance: Number.parseFloat(form.openingBalance),
          currentBalance: editAccount.currentBalance + delta,
        });
        toast.success("Account updated");
      } else {
        const bal = Number.parseFloat(form.openingBalance) || 0;
        await addAccount({
          name: form.name,
          type: form.type,
          openingBalance: bal,
          currentBalance: bal,
        });
        toast.success("Account added");
      }
      setAddOpen(false);
    } catch {
      toast.error("Failed to save account");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteAcc) return;
    setIsDeleting(true);
    try {
      await deleteAccount(deleteAcc.id);
      toast.success("Account deleted");
      setDeleteAcc(null);
    } catch {
      toast.error("Failed to delete");
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleReconcile(e: React.FormEvent) {
    e.preventDefault();
    if (!reconcileAcc || !reconcileBalance) return;
    const actualBalance = Number.parseFloat(reconcileBalance);
    const variance = actualBalance - reconcileAcc.currentBalance;

    if (Math.abs(variance) < 0.01) {
      toast.success("Account is already balanced!");
      setReconcileAcc(null);
      return;
    }

    setIsSaving(true);
    try {
      // Find a reconciliation category
      const recat =
        categories.find((c) => c.type === "expense") ?? categories[0];
      await addTransaction({
        type: "reconciliation",
        amount: variance,
        categoryId: recat?.id ?? "",
        accountId: reconcileAcc.id,
        date: new Date().toISOString().split("T")[0],
        notes: `Reconciliation adjustment: variance of ${formatCurrency(Math.abs(variance), settings.currency)}`,
      });
      toast.success(
        `Reconciliation adjustment of ${formatCurrency(Math.abs(variance), settings.currency)} added`,
      );
      setReconcileAcc(null);
      setReconcileBalance("");
    } catch {
      toast.error("Failed to reconcile");
    } finally {
      setIsSaving(false);
    }
  }

  const txCountByAccount = (id: string) =>
    transactions.filter((t) => t.accountId === id).length;

  return (
    <div className="space-y-4 pb-4 fade-in">
      <div className="px-4 pt-2 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Accounts</h1>
          <p className="text-xs text-muted-foreground">
            {accounts.length} accounts
          </p>
        </div>
        <Button
          size="sm"
          onClick={openAdd}
          className="gap-1.5"
          data-ocid="accounts.add.open_modal_button"
        >
          <Plus className="w-3.5 h-3.5" /> Add Account
        </Button>
      </div>

      {/* Total */}
      <div className="px-4">
        <Card className="card-finance bg-primary text-primary-foreground">
          <CardContent className="p-4">
            <p className="text-primary-foreground/70 text-sm mb-1">
              Total Balance
            </p>
            <p className="text-3xl font-bold tabular-nums">
              {formatCurrency(
                accounts.reduce((s, a) => s + a.currentBalance, 0),
                settings.currency,
              )}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Account List */}
      <div className="px-4 space-y-3" data-ocid="accounts.list.table">
        {accounts.length === 0 ? (
          <div
            className="text-center py-12 text-muted-foreground"
            data-ocid="accounts.list.empty_state"
          >
            <Building2 className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No accounts yet</p>
          </div>
        ) : (
          accounts.map((acc, i) => (
            <Card
              key={acc.id}
              className="card-finance"
              data-ocid={`accounts.list.item.${i + 1}`}
            >
              <CardHeader className="p-4 pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${acc.type === "bank" ? "bg-primary/10" : "bg-income/10"}`}
                    >
                      {acc.type === "bank" ? (
                        <Building2 className="w-5 h-5 text-primary" />
                      ) : (
                        <Wallet className="w-5 h-5 text-income" />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold">{acc.name}</p>
                      <Badge
                        variant="secondary"
                        className="text-xs px-1.5 py-0 mt-0.5 capitalize"
                      >
                        {acc.type === "bank" ? "Bank Account" : "Cash"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(acc)}
                      className="p-1.5 rounded-lg hover:bg-muted transition-colors"
                      data-ocid={`accounts.list.edit_button.${i + 1}`}
                    >
                      <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteAcc(acc)}
                      className="p-1.5 rounded-lg hover:bg-expense/10 transition-colors"
                      data-ocid={`accounts.list.delete_button.${i + 1}`}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-expense" />
                    </button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-4 pb-4 pt-0">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Current Balance
                    </p>
                    <p
                      className={`text-2xl font-bold tabular-nums ${acc.currentBalance < 0 ? "text-expense" : "text-foreground"}`}
                    >
                      {formatCurrency(acc.currentBalance, settings.currency)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Opening</p>
                    <p className="text-sm font-medium tabular-nums text-muted-foreground">
                      {formatCurrency(acc.openingBalance, settings.currency)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                  <span className="text-xs text-muted-foreground">
                    {txCountByAccount(acc.id)} transactions
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setReconcileAcc(acc);
                      setReconcileBalance(acc.currentBalance.toString());
                    }}
                    className="h-7 text-xs gap-1"
                    data-ocid={`accounts.list.reconcile_button.${i + 1}`}
                  >
                    <RefreshCw className="w-3 h-3" /> Reconcile
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Add/Edit Modal */}
      <Dialog open={addOpen} onOpenChange={(v) => !v && setAddOpen(false)}>
        <DialogContent data-ocid="accounts.modal">
          <DialogHeader>
            <DialogTitle>
              {editAccount ? "Edit Account" : "Add Account"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Account Name *</Label>
              <Input
                placeholder="e.g., HDFC Savings"
                value={form.name}
                onChange={(e) =>
                  setForm((p) => ({ ...p, name: e.target.value }))
                }
                required
                data-ocid="accounts.name.input"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Account Type</Label>
              <Select
                value={form.type}
                onValueChange={(v) =>
                  setForm((p) => ({ ...p, type: v as "bank" | "cash" }))
                }
              >
                <SelectTrigger data-ocid="accounts.type.select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank">Bank Account</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Opening Balance</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  ₹
                </span>
                <Input
                  type="number"
                  placeholder="0"
                  value={form.openingBalance}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, openingBalance: e.target.value }))
                  }
                  className="pl-7"
                  min="0"
                  data-ocid="accounts.balance.input"
                />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
                data-ocid="accounts.modal.cancel_button"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                data-ocid="accounts.modal.submit_button"
              >
                {isSaving
                  ? "Saving..."
                  : editAccount
                    ? "Update"
                    : "Add Account"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reconcile Modal */}
      {reconcileAcc && (
        <Dialog
          open={!!reconcileAcc}
          onOpenChange={(v) => !v && setReconcileAcc(null)}
        >
          <DialogContent data-ocid="accounts.reconcile.dialog">
            <DialogHeader>
              <DialogTitle>Reconcile — {reconcileAcc.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-muted/50 rounded-xl p-3 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">App Balance</span>
                  <span className="font-semibold tabular-nums">
                    {formatCurrency(
                      reconcileAcc.currentBalance,
                      settings.currency,
                    )}
                  </span>
                </div>
              </div>

              <form onSubmit={handleReconcile} className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Actual Balance (from bank statement)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                      ₹
                    </span>
                    <Input
                      type="number"
                      value={reconcileBalance}
                      onChange={(e) => setReconcileBalance(e.target.value)}
                      className="pl-7"
                      required
                    />
                  </div>
                </div>

                {reconcileBalance && (
                  <div
                    className={`flex items-center gap-2 p-3 rounded-xl ${
                      Number.parseFloat(reconcileBalance) !==
                      reconcileAcc.currentBalance
                        ? "bg-expense/10"
                        : "bg-income/10"
                    }`}
                  >
                    <AlertCircle className="w-4 h-4" />
                    <div>
                      <p className="text-sm font-medium">
                        Variance:{" "}
                        {formatCurrency(
                          Math.abs(
                            Number.parseFloat(reconcileBalance) -
                              reconcileAcc.currentBalance,
                          ),
                          settings.currency,
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {Number.parseFloat(reconcileBalance) >
                        reconcileAcc.currentBalance
                          ? "Bank has more — will add income adjustment"
                          : Number.parseFloat(reconcileBalance) <
                              reconcileAcc.currentBalance
                            ? "App has more — will add expense adjustment"
                            : "Balanced!"}
                      </p>
                    </div>
                  </div>
                )}

                <DialogFooter className="gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setReconcileAcc(null)}
                    data-ocid="accounts.reconcile.cancel_button"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSaving}
                    data-ocid="accounts.reconcile.confirm_button"
                  >
                    {isSaving ? "Processing..." : "Create Adjustment"}
                  </Button>
                </DialogFooter>
              </form>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Confirm */}
      <Dialog open={!!deleteAcc} onOpenChange={(v) => !v && setDeleteAcc(null)}>
        <DialogContent data-ocid="accounts.delete.dialog">
          <DialogHeader>
            <DialogTitle>Delete Account?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Deleting <strong>{deleteAcc?.name}</strong> will remove the account.
            {txCountByAccount(deleteAcc?.id ?? "") > 0 && (
              <span className="text-expense">
                {" "}
                This account has {txCountByAccount(deleteAcc?.id ?? "")}{" "}
                transactions.
              </span>
            )}
          </p>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteAcc(null)}
              data-ocid="accounts.delete.cancel_button"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
              data-ocid="accounts.delete.confirm_button"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
