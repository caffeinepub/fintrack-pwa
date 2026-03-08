import type React from "react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  type Account,
  type AccountType,
  type Category,
  type CategoryType,
  type Investment,
  type InvestmentType,
  type NetWorthSnapshot,
  type TimelineEvent,
  type Transaction,
  type TransactionType,
  addTimelineEvent,
  addAccount as dbAddAccount,
  addCategory as dbAddCategory,
  addInvestment as dbAddInvestment,
  addTransaction as dbAddTransaction,
  deleteAccount as dbDeleteAccount,
  deleteCategory as dbDeleteCategory,
  deleteInvestment as dbDeleteInvestment,
  deleteTransaction as dbDeleteTransaction,
  updateAccount as dbUpdateAccount,
  updateCategory as dbUpdateCategory,
  updateInvestment as dbUpdateInvestment,
  updateTransaction as dbUpdateTransaction,
  getAllAccounts,
  getAllCategories,
  getAllInvestments,
  getAllSnapshots,
  getAllTimeline,
  getAllTransactions,
  getSetting,
  seedDefaultData,
  setSetting,
  upsertSnapshot,
} from "./db";

export type {
  Account,
  Transaction,
  Investment,
  Category,
  NetWorthSnapshot,
  TimelineEvent,
};
export type { AccountType, TransactionType, InvestmentType, CategoryType };

// ─── Settings Interface ───────────────────────────────────
interface AppSettings {
  theme: "light" | "dark";
  entryMode: "simple" | "detailed";
  reminderEnabled: boolean;
  reminderTime: string; // "HH:MM"
  currency: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: "light",
  entryMode: "simple",
  reminderEnabled: false,
  reminderTime: "20:00",
  currency: "₹",
};

// ─── Context Type ─────────────────────────────────────────
interface FinanceContextType {
  // Data
  accounts: Account[];
  transactions: Transaction[];
  investments: Investment[];
  categories: Category[];
  netWorthSnapshots: NetWorthSnapshot[];
  timeline: TimelineEvent[];
  settings: AppSettings;
  isLoading: boolean;

  // Account mutations
  addAccount: (data: Omit<Account, "id" | "createdAt">) => Promise<Account>;
  updateAccount: (account: Account) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;

  // Transaction mutations
  addTransaction: (
    data: Omit<Transaction, "id" | "createdAt">,
  ) => Promise<Transaction>;
  updateTransaction: (txOld: Transaction, txNew: Transaction) => Promise<void>;
  deleteTransaction: (transaction: Transaction) => Promise<void>;

  // Investment mutations
  addInvestment: (
    data: Omit<Investment, "id" | "createdAt" | "updatedAt">,
  ) => Promise<Investment>;
  updateInvestment: (investment: Investment) => Promise<void>;
  deleteInvestment: (id: string) => Promise<void>;
  updateInvestmentPrice: (id: string, newValue: number) => Promise<void>;

  // Category mutations
  addCategory: (data: Omit<Category, "id" | "createdAt">) => Promise<Category>;
  updateCategory: (category: Category) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;

  // Settings
  updateSetting: <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K],
  ) => Promise<void>;

  // Net worth snapshot
  takeNetWorthSnapshot: () => Promise<void>;

  // Refresh
  refresh: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextType | null>(null);

export function useFinance(): FinanceContextType {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance must be used within FinanceProvider");
  return ctx;
}

// ─── Provider ─────────────────────────────────────────────
export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [netWorthSnapshots, setNetWorthSnapshots] = useState<
    NetWorthSnapshot[]
  >([]);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [settings, setSettingsState] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  const loadAllData = useCallback(async () => {
    await seedDefaultData();
    const [accs, txs, invs, cats, snaps, tl] = await Promise.all([
      getAllAccounts(),
      getAllTransactions(),
      getAllInvestments(),
      getAllCategories(),
      getAllSnapshots(),
      getAllTimeline(),
    ]);

    // Load settings
    const [theme, entryMode, reminderEnabled, reminderTime] = await Promise.all(
      [
        getSetting("theme"),
        getSetting("entryMode"),
        getSetting("reminderEnabled"),
        getSetting("reminderTime"),
      ],
    );

    setAccounts(accs.sort((a, b) => a.name.localeCompare(b.name)));
    setTransactions(txs.sort((a, b) => b.date.localeCompare(a.date)));
    setInvestments(invs);
    setCategories(cats.sort((a, b) => a.name.localeCompare(b.name)));
    setNetWorthSnapshots(snaps.sort((a, b) => a.date.localeCompare(b.date)));
    setTimeline(tl.sort((a, b) => b.date.localeCompare(a.date)));
    setSettingsState({
      theme: (theme as "light" | "dark") ?? "light",
      entryMode: (entryMode as "simple" | "detailed") ?? "simple",
      reminderEnabled: (reminderEnabled as boolean) ?? false,
      reminderTime: (reminderTime as string) ?? "20:00",
      currency: "₹",
    });
  }, []);

  const refresh = useCallback(async () => {
    const [accs, txs, invs, cats, snaps, tl] = await Promise.all([
      getAllAccounts(),
      getAllTransactions(),
      getAllInvestments(),
      getAllCategories(),
      getAllSnapshots(),
      getAllTimeline(),
    ]);
    setAccounts(accs.sort((a, b) => a.name.localeCompare(b.name)));
    setTransactions(txs.sort((a, b) => b.date.localeCompare(a.date)));
    setInvestments(invs);
    setCategories(cats.sort((a, b) => a.name.localeCompare(b.name)));
    setNetWorthSnapshots(snaps.sort((a, b) => a.date.localeCompare(b.date)));
    setTimeline(tl.sort((a, b) => b.date.localeCompare(a.date)));
  }, []);

  useEffect(() => {
    loadAllData().finally(() => setIsLoading(false));
  }, [loadAllData]);

  // Apply theme
  useEffect(() => {
    if (settings.theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [settings.theme]);

  // ─── Net Worth Snapshot ─────────────────────────────────
  const takeNetWorthSnapshot = useCallback(async () => {
    const [accs, invs] = await Promise.all([
      getAllAccounts(),
      getAllInvestments(),
    ]);
    const accountsTotal = accs.reduce((sum, a) => sum + a.currentBalance, 0);
    const investmentsTotal = invs.reduce((sum, i) => sum + i.currentValue, 0);
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    await upsertSnapshot({
      date,
      netWorth: accountsTotal + investmentsTotal,
      accountsTotal,
      investmentsTotal,
    });
    const snaps = await getAllSnapshots();
    setNetWorthSnapshots(snaps.sort((a, b) => a.date.localeCompare(b.date)));
  }, []);

  // ─── Account Mutations ───────────────────────────────────
  const addAccount = useCallback(
    async (data: Omit<Account, "id" | "createdAt">) => {
      const account = await dbAddAccount(data);
      setAccounts((prev) =>
        [...prev, account].sort((a, b) => a.name.localeCompare(b.name)),
      );
      return account;
    },
    [],
  );

  const updateAccount = useCallback(async (account: Account) => {
    await dbUpdateAccount(account);
    setAccounts((prev) => prev.map((a) => (a.id === account.id ? account : a)));
  }, []);

  const deleteAccount = useCallback(async (id: string) => {
    await dbDeleteAccount(id);
    setAccounts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  // ─── Transaction Mutations ───────────────────────────────
  const applyTransactionToAccount = useCallback(
    async (tx: Transaction, reverse = false) => {
      const account = accounts.find((a) => a.id === tx.accountId);
      if (!account) return;

      let delta = 0;
      if (tx.type === "income") delta = tx.amount;
      else if (tx.type === "expense") delta = -tx.amount;
      else if (tx.type === "investment_purchase") delta = -tx.amount;
      else if (tx.type === "investment_withdrawal") delta = tx.amount;
      else if (tx.type === "reconciliation") delta = tx.amount;

      if (reverse) delta = -delta;

      const updated = {
        ...account,
        currentBalance: account.currentBalance + delta,
      };
      await dbUpdateAccount(updated);
      setAccounts((prev) =>
        prev.map((a) => (a.id === updated.id ? updated : a)),
      );
    },
    [accounts],
  );

  const applyTransactionToInvestment = useCallback(
    async (tx: Transaction, reverse = false) => {
      if (!tx.investmentId) return;
      const inv = investments.find((i) => i.id === tx.investmentId);
      if (!inv) return;

      let delta = 0;
      if (tx.type === "investment_purchase") delta = tx.amount;
      else if (tx.type === "investment_withdrawal") delta = -tx.amount;

      if (reverse) delta = -delta;

      const updated = {
        ...inv,
        amountInvested: inv.amountInvested + delta,
        currentValue: inv.currentValue + delta,
        updatedAt: new Date().toISOString(),
      };
      await dbUpdateInvestment(updated);
      setInvestments((prev) =>
        prev.map((i) => (i.id === updated.id ? updated : i)),
      );
    },
    [investments],
  );

  const addTransaction = useCallback(
    async (data: Omit<Transaction, "id" | "createdAt">) => {
      const tx = await dbAddTransaction(data);
      setTransactions((prev) =>
        [tx, ...prev].sort((a, b) => b.date.localeCompare(a.date)),
      );

      // Update account balance
      const account = accounts.find((a) => a.id === tx.accountId);
      if (account) {
        let delta = 0;
        if (tx.type === "income") delta = tx.amount;
        else if (tx.type === "expense") delta = -tx.amount;
        else if (tx.type === "investment_purchase") delta = -tx.amount;
        else if (tx.type === "investment_withdrawal") delta = tx.amount;
        else if (tx.type === "reconciliation") delta = tx.amount;

        const updated = {
          ...account,
          currentBalance: account.currentBalance + delta,
        };
        await dbUpdateAccount(updated);
        setAccounts((prev) =>
          prev.map((a) => (a.id === updated.id ? updated : a)),
        );
      }

      // Update investment if applicable
      if (tx.investmentId) {
        const inv = investments.find((i) => i.id === tx.investmentId);
        if (inv) {
          let delta = 0;
          if (tx.type === "investment_purchase") delta = tx.amount;
          else if (tx.type === "investment_withdrawal") delta = -tx.amount;
          const updated = {
            ...inv,
            amountInvested: inv.amountInvested + delta,
            currentValue: inv.currentValue + delta,
            updatedAt: new Date().toISOString(),
          };
          await dbUpdateInvestment(updated);
          setInvestments((prev) =>
            prev.map((i) => (i.id === updated.id ? updated : i)),
          );
        }
      }

      await takeNetWorthSnapshot();
      return tx;
    },
    [accounts, investments, takeNetWorthSnapshot],
  );

  const updateTransaction = useCallback(
    async (txOld: Transaction, txNew: Transaction) => {
      // Reverse old, apply new
      await applyTransactionToAccount(txOld, true);
      await applyTransactionToInvestment(txOld, true);
      await dbUpdateTransaction(txNew);
      setTransactions((prev) =>
        prev
          .map((t) => (t.id === txNew.id ? txNew : t))
          .sort((a, b) => b.date.localeCompare(a.date)),
      );
      await applyTransactionToAccount(txNew, false);
      await applyTransactionToInvestment(txNew, false);
      await takeNetWorthSnapshot();
    },
    [
      applyTransactionToAccount,
      applyTransactionToInvestment,
      takeNetWorthSnapshot,
    ],
  );

  const deleteTransaction = useCallback(
    async (transaction: Transaction) => {
      await applyTransactionToAccount(transaction, true);
      await applyTransactionToInvestment(transaction, true);
      await dbDeleteTransaction(transaction.id);
      setTransactions((prev) => prev.filter((t) => t.id !== transaction.id));
      await takeNetWorthSnapshot();
    },
    [
      applyTransactionToAccount,
      applyTransactionToInvestment,
      takeNetWorthSnapshot,
    ],
  );

  // ─── Investment Mutations ────────────────────────────────
  const addInvestment = useCallback(
    async (data: Omit<Investment, "id" | "createdAt" | "updatedAt">) => {
      const inv = await dbAddInvestment(data);
      setInvestments((prev) => [...prev, inv]);
      await takeNetWorthSnapshot();
      return inv;
    },
    [takeNetWorthSnapshot],
  );

  const updateInvestment = useCallback(
    async (investment: Investment) => {
      await dbUpdateInvestment(investment);
      setInvestments((prev) =>
        prev.map((i) => (i.id === investment.id ? investment : i)),
      );
      await takeNetWorthSnapshot();
    },
    [takeNetWorthSnapshot],
  );

  const deleteInvestment = useCallback(
    async (id: string) => {
      await dbDeleteInvestment(id);
      setInvestments((prev) => prev.filter((i) => i.id !== id));
      await takeNetWorthSnapshot();
    },
    [takeNetWorthSnapshot],
  );

  const updateInvestmentPrice = useCallback(
    async (id: string, newValue: number) => {
      const inv = investments.find((i) => i.id === id);
      if (!inv) return;
      const updated = {
        ...inv,
        currentValue: newValue,
        updatedAt: new Date().toISOString(),
      };
      await dbUpdateInvestment(updated);
      setInvestments((prev) => prev.map((i) => (i.id === id ? updated : i)));
      await takeNetWorthSnapshot();
    },
    [investments, takeNetWorthSnapshot],
  );

  // ─── Category Mutations ──────────────────────────────────
  const addCategory = useCallback(
    async (data: Omit<Category, "id" | "createdAt">) => {
      const cat = await dbAddCategory(data);
      setCategories((prev) =>
        [...prev, cat].sort((a, b) => a.name.localeCompare(b.name)),
      );
      return cat;
    },
    [],
  );

  const updateCategory = useCallback(async (category: Category) => {
    await dbUpdateCategory(category);
    setCategories((prev) =>
      prev.map((c) => (c.id === category.id ? category : c)),
    );
  }, []);

  const deleteCategory = useCallback(async (id: string) => {
    await dbDeleteCategory(id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
  }, []);

  // ─── Settings ────────────────────────────────────────────
  const updateSetting = useCallback(
    async <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
      await setSetting(key, value as string | number | boolean);
      setSettingsState((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  return (
    <FinanceContext.Provider
      value={{
        accounts,
        transactions,
        investments,
        categories,
        netWorthSnapshots,
        timeline,
        settings,
        isLoading,
        addAccount,
        updateAccount,
        deleteAccount,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addInvestment,
        updateInvestment,
        deleteInvestment,
        updateInvestmentPrice,
        addCategory,
        updateCategory,
        deleteCategory,
        updateSetting,
        takeNetWorthSnapshot,
        refresh,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

// ─── Utility hooks ────────────────────────────────────────
export function useCategoryName(id: string): string {
  const { categories } = useFinance();
  return categories.find((c) => c.id === id)?.name ?? "Unknown";
}

export function useAccountName(id: string): string {
  const { accounts } = useFinance();
  return accounts.find((a) => a.id === id)?.name ?? "Unknown";
}

export function formatCurrency(amount: number, currency = "₹"): string {
  return `${currency}${Math.abs(amount).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

export function getCurrentMonthTransactions(
  transactions: Transaction[],
): Transaction[] {
  const now = new Date();
  const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  return transactions.filter((t) => t.date.startsWith(prefix));
}
