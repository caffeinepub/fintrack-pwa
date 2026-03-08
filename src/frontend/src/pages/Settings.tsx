import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { exportAllData, importAllData } from "@/lib/db";
import { type Category, useFinance } from "@/lib/useFinance";
import {
  Bell,
  Download,
  Edit2,
  Info,
  ListTodo,
  Moon,
  Plus,
  Shield,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import type React from "react";
import { useRef, useState } from "react";
import { toast } from "sonner";

export default function Settings() {
  const {
    settings,
    categories,
    updateSetting,
    addCategory,
    updateCategory,
    deleteCategory,
  } = useFinance();

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editCat, setEditCat] = useState<Category | null>(null);
  const [catForm, setCatForm] = useState({
    name: "",
    type: "expense" as "income" | "expense",
  });
  const [deleteCat, setDeleteCat] = useState<Category | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const incomeCategories = categories.filter((c) => c.type === "income");
  const expenseCategories = categories.filter((c) => c.type === "expense");

  async function handleThemeToggle(isDark: boolean) {
    await updateSetting("theme", isDark ? "dark" : "light");
    toast.success(`${isDark ? "Dark" : "Light"} mode activated`);
  }

  async function handleEntryModeToggle(isDetailed: boolean) {
    await updateSetting("entryMode", isDetailed ? "detailed" : "simple");
  }

  async function handleReminderToggle(enabled: boolean) {
    if (enabled) {
      if ("Notification" in window) {
        const perm = await Notification.requestPermission();
        if (perm !== "granted") {
          toast.error("Notification permission denied");
          return;
        }
      }
    }
    await updateSetting("reminderEnabled", enabled);
  }

  async function handleReminderTimeChange(time: string) {
    await updateSetting("reminderTime", time);
  }

  async function handleSaveReminder() {
    if (!settings.reminderEnabled) {
      toast.info("Enable reminders first");
      return;
    }
    const [h, m] = settings.reminderTime.split(":").map(Number);
    const now = new Date();
    const target = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      h,
      m,
      0,
      0,
    );
    if (target <= now) target.setDate(target.getDate() + 1);
    const ms = target.getTime() - now.getTime();
    localStorage.setItem("fintrack_reminder_ms", ms.toString());
    localStorage.setItem("fintrack_reminder_time", settings.reminderTime);
    toast.success(`Reminder set for ${settings.reminderTime} daily`);
  }

  function openAddCat(type: "income" | "expense") {
    setCatForm({ name: "", type });
    setEditCat(null);
    setCatModalOpen(true);
  }

  function openEditCat(cat: Category) {
    setCatForm({ name: cat.name, type: cat.type });
    setEditCat(cat);
    setCatModalOpen(true);
  }

  async function handleSaveCat(e: React.FormEvent) {
    e.preventDefault();
    if (!catForm.name) return;
    setIsSaving(true);
    try {
      if (editCat) {
        await updateCategory({ ...editCat, name: catForm.name });
        toast.success("Category updated");
      } else {
        await addCategory({
          name: catForm.name,
          type: catForm.type,
          isDefault: false,
        });
        toast.success("Category added");
      }
      setCatModalOpen(false);
    } catch {
      toast.error("Failed to save");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDeleteCat() {
    if (!deleteCat) return;
    setIsDeleting(true);
    try {
      await deleteCategory(deleteCat.id);
      toast.success("Category deleted");
      setDeleteCat(null);
    } catch {
      toast.error("Failed to delete");
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleExportBackup() {
    try {
      const data = await exportAllData();
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `finance-backup-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Backup exported!");
    } catch {
      toast.error("Export failed");
    }
  }

  async function handleImportBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const ok = window.confirm("This will replace ALL your data. Continue?");
    if (!ok) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      await importAllData(json);
      toast.success("Backup restored! Reloading...");
      setTimeout(() => window.location.reload(), 1500);
    } catch {
      toast.error("Import failed. Invalid backup file.");
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const CategoryList = ({
    cats,
    type,
  }: { cats: Category[]; type: "income" | "expense" }) => (
    <div className="space-y-2">
      {cats.map((cat, i) => (
        <div
          key={cat.id}
          className="flex items-center justify-between p-3 rounded-xl bg-muted/40"
          data-ocid={`settings.categories.item.${i + 1}`}
        >
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{cat.name}</span>
            {cat.isDefault && (
              <Badge variant="secondary" className="text-xs px-1.5 py-0">
                Default
              </Badge>
            )}
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => openEditCat(cat)}
              className="p-1.5 rounded-lg hover:bg-background transition-colors"
              data-ocid={`settings.categories.edit_button.${i + 1}`}
            >
              <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
            {!cat.isDefault && (
              <button
                type="button"
                onClick={() => setDeleteCat(cat)}
                className="p-1.5 rounded-lg hover:bg-expense/10 transition-colors"
                data-ocid={`settings.categories.delete_button.${i + 1}`}
              >
                <Trash2 className="w-3.5 h-3.5 text-expense" />
              </button>
            )}
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        onClick={() => openAddCat(type)}
        className="w-full gap-1.5 mt-1"
        data-ocid={`settings.categories.add_${type}_button`}
      >
        <Plus className="w-3.5 h-3.5" /> Add{" "}
        {type === "income" ? "Income" : "Expense"} Category
      </Button>
    </div>
  );

  return (
    <div className="space-y-5 pb-4 fade-in">
      <div className="px-4 pt-2">
        <h1 className="text-xl font-bold">Settings</h1>
        <p className="text-xs text-muted-foreground">
          Customize your experience
        </p>
      </div>

      {/* Appearance */}
      <div className="px-4">
        <Card className="card-finance">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Sun className="w-4 h-4 text-investment" /> Appearance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Dark Mode</p>
                <p className="text-xs text-muted-foreground">
                  Switch between light and dark theme
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Sun className="w-4 h-4 text-muted-foreground" />
                <Switch
                  checked={settings.theme === "dark"}
                  onCheckedChange={handleThemeToggle}
                  data-ocid="settings.theme.toggle"
                />
                <Moon className="w-4 h-4 text-muted-foreground" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Data Entry */}
      <div className="px-4">
        <Card className="card-finance">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ListTodo className="w-4 h-4 text-primary" /> Data Entry
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Detailed Mode</p>
                <p className="text-xs text-muted-foreground">
                  {settings.entryMode === "detailed"
                    ? "Shows date, subcategory, notes fields"
                    : "Quick entry: amount, category, account only"}
                </p>
              </div>
              <Switch
                checked={settings.entryMode === "detailed"}
                onCheckedChange={handleEntryModeToggle}
                data-ocid="settings.entry_mode.toggle"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Categories */}
      <div className="px-4">
        <Card className="card-finance">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ListTodo className="w-4 h-4 text-insights" /> Categories
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="expense">
              <TabsList className="w-full mb-4">
                <TabsTrigger
                  value="expense"
                  className="flex-1"
                  data-ocid="settings.categories.expense.tab"
                >
                  Expense ({expenseCategories.length})
                </TabsTrigger>
                <TabsTrigger
                  value="income"
                  className="flex-1"
                  data-ocid="settings.categories.income.tab"
                >
                  Income ({incomeCategories.length})
                </TabsTrigger>
              </TabsList>
              <TabsContent value="expense">
                <CategoryList cats={expenseCategories} type="expense" />
              </TabsContent>
              <TabsContent value="income">
                <CategoryList cats={incomeCategories} type="income" />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* Reminders */}
      <div className="px-4">
        <Card className="card-finance">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Bell className="w-4 h-4 text-investment" /> Reminders
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Daily Expense Reminder</p>
                <p className="text-xs text-muted-foreground">
                  Get notified to record your expenses
                </p>
              </div>
              <Switch
                checked={settings.reminderEnabled}
                onCheckedChange={handleReminderToggle}
                data-ocid="settings.reminder.toggle"
              />
            </div>
            {settings.reminderEnabled && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-sm">Reminder Time</Label>
                  <Input
                    type="time"
                    value={settings.reminderTime}
                    onChange={(e) => handleReminderTimeChange(e.target.value)}
                    className="w-full"
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSaveReminder}
                  className="w-full gap-1.5"
                  data-ocid="settings.reminder.save_button"
                >
                  <Bell className="w-3.5 h-3.5" /> Save Reminder
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Backup */}
      <div className="px-4">
        <Card className="card-finance">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="w-4 h-4 text-income" /> Backup & Restore
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">
              All data is stored locally on your device. Export a backup to keep
              a copy.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={handleExportBackup}
                className="gap-2"
                data-ocid="settings.backup_export.button"
              >
                <Download className="w-4 h-4" /> Export
              </Button>
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="gap-2"
                data-ocid="settings.backup_import.upload_button"
              >
                <Upload className="w-4 h-4" /> Import
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportBackup}
              className="hidden"
            />
          </CardContent>
        </Card>
      </div>

      {/* About */}
      <div className="px-4">
        <Card className="card-finance">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Info className="w-4 h-4 text-muted-foreground" /> About
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <div className="flex justify-between">
              <span>App Version</span>
              <span className="font-medium text-foreground">1.0.0</span>
            </div>
            <div className="flex justify-between">
              <span>Storage</span>
              <span className="font-medium text-foreground">
                Local IndexedDB
              </span>
            </div>
            <p className="text-xs mt-2 pt-2 border-t border-border">
              FinTrack stores all financial data locally on your device using
              IndexedDB. No data is ever sent to any server.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Category Modal */}
      <Dialog
        open={catModalOpen}
        onOpenChange={(v) => !v && setCatModalOpen(false)}
      >
        <DialogContent data-ocid="settings.categories.modal">
          <DialogHeader>
            <DialogTitle>
              {editCat
                ? "Edit Category"
                : `Add ${catForm.type === "income" ? "Income" : "Expense"} Category`}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveCat} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input
                placeholder="Category name"
                value={catForm.name}
                onChange={(e) =>
                  setCatForm((p) => ({ ...p, name: e.target.value }))
                }
                required
                autoFocus
                data-ocid="settings.categories.name.input"
              />
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCatModalOpen(false)}
                data-ocid="settings.categories.modal.cancel_button"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                data-ocid="settings.categories.modal.submit_button"
              >
                {isSaving ? "Saving..." : editCat ? "Update" : "Add"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Category Confirm */}
      <Dialog open={!!deleteCat} onOpenChange={(v) => !v && setDeleteCat(null)}>
        <DialogContent data-ocid="settings.categories.delete.dialog">
          <DialogHeader>
            <DialogTitle>Delete Category?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Delete <strong>{deleteCat?.name}</strong>? Transactions using this
            category won't be affected.
          </p>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteCat(null)}
              data-ocid="settings.categories.delete.cancel_button"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteCat}
              disabled={isDeleting}
              data-ocid="settings.categories.delete.confirm_button"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
