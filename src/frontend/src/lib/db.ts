import { type IDBPDatabase, openDB } from "idb";

// ─── Types ────────────────────────────────────────────────
export type AccountType = "bank" | "cash";
export type TransactionType =
  | "income"
  | "expense"
  | "investment_purchase"
  | "investment_withdrawal"
  | "reconciliation";
export type InvestmentType =
  | "stocks"
  | "mutual_funds"
  | "fixed_deposits"
  | "crypto"
  | "other";
export type CategoryType = "income" | "expense";

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  openingBalance: number;
  currentBalance: number;
  createdAt: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  subcategory?: string;
  accountId: string;
  investmentId?: string;
  date: string;
  notes?: string;
  createdAt: string;
}

export interface Investment {
  id: string;
  name: string;
  type: InvestmentType;
  amountInvested: number;
  currentValue: number;
  accountId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  isDefault: boolean;
  createdAt: string;
}

export interface NetWorthSnapshot {
  id: string;
  date: string; // YYYY-MM
  netWorth: number;
  accountsTotal: number;
  investmentsTotal: number;
}

export interface TimelineEvent {
  id: string;
  type: string;
  title: string;
  description: string;
  date: string;
  amount?: number;
  createdAt: string;
}

export interface Setting {
  key: string;
  value: string | number | boolean;
}

// ─── DB Schema ────────────────────────────────────────────
type FinTrackDB = {
  accounts: { key: string; value: Account; indexes: { type: AccountType } };
  transactions: {
    key: string;
    value: Transaction;
    indexes: {
      date: string;
      accountId: string;
      categoryId: string;
      type: TransactionType;
    };
  };
  investments: { key: string; value: Investment };
  categories: { key: string; value: Category; indexes: { type: CategoryType } };
  netWorthSnapshots: {
    key: string;
    value: NetWorthSnapshot;
    indexes: { date: string };
  };
  timeline: { key: string; value: TimelineEvent; indexes: { date: string } };
  settings: { key: string; value: Setting };
};

let dbPromise: Promise<IDBPDatabase<FinTrackDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<FinTrackDB>> {
  if (!dbPromise) {
    dbPromise = openDB<FinTrackDB>("fintrack-db", 1, {
      upgrade(db) {
        // Accounts
        const accountStore = db.createObjectStore("accounts", {
          keyPath: "id",
        });
        accountStore.createIndex("type", "type");

        // Transactions
        const txStore = db.createObjectStore("transactions", { keyPath: "id" });
        txStore.createIndex("date", "date");
        txStore.createIndex("accountId", "accountId");
        txStore.createIndex("categoryId", "categoryId");
        txStore.createIndex("type", "type");

        // Investments
        db.createObjectStore("investments", { keyPath: "id" });

        // Categories
        const catStore = db.createObjectStore("categories", { keyPath: "id" });
        catStore.createIndex("type", "type");

        // Net worth snapshots
        const nwStore = db.createObjectStore("netWorthSnapshots", {
          keyPath: "id",
        });
        nwStore.createIndex("date", "date");

        // Timeline
        const tlStore = db.createObjectStore("timeline", { keyPath: "id" });
        tlStore.createIndex("date", "date");

        // Settings
        db.createObjectStore("settings", { keyPath: "key" });
      },
    });
  }
  return dbPromise;
}

// ─── Helpers ──────────────────────────────────────────────
function genId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function nowISO(): string {
  return new Date().toISOString();
}

// ─── Seed Default Data ────────────────────────────────────
export async function seedDefaultData(): Promise<void> {
  const db = await getDB();

  // Check if already seeded
  const existingAccounts = await db.getAll("accounts");
  if (existingAccounts.length > 0) return;

  const now = nowISO();

  // Default accounts
  const accounts: Account[] = [
    {
      id: genId(),
      name: "HDFC Bank",
      type: "bank",
      openingBalance: 50000,
      currentBalance: 50000,
      createdAt: now,
    },
    {
      id: genId(),
      name: "ICICI Bank",
      type: "bank",
      openingBalance: 30000,
      currentBalance: 30000,
      createdAt: now,
    },
    {
      id: genId(),
      name: "Axis Bank",
      type: "bank",
      openingBalance: 20000,
      currentBalance: 20000,
      createdAt: now,
    },
    {
      id: genId(),
      name: "Cash",
      type: "cash",
      openingBalance: 5000,
      currentBalance: 5000,
      createdAt: now,
    },
  ];

  // Default categories
  const incomeCategories: Category[] = [
    "Salary",
    "Wife Salary",
    "Interest",
    "Dividends",
    "Other",
  ].map((name) => ({
    id: genId(),
    name,
    type: "income" as CategoryType,
    isDefault: true,
    createdAt: now,
  }));

  const expenseCategories: Category[] = [
    "Groceries",
    "Fuel",
    "Shopping",
    "Utilities",
    "Dining",
    "Medical",
    "Entertainment",
    "Transport",
    "Education",
    "Other",
  ].map((name) => ({
    id: genId(),
    name,
    type: "expense" as CategoryType,
    isDefault: true,
    createdAt: now,
  }));

  const tx = db.transaction(["accounts", "categories"], "readwrite");
  await Promise.all([
    ...accounts.map((a) => tx.objectStore("accounts").put(a)),
    ...[...incomeCategories, ...expenseCategories].map((c) =>
      tx.objectStore("categories").put(c),
    ),
  ]);
  await tx.done;

  // Add some sample transactions to make it look populated
  await addSampleTransactions(db, accounts, [
    ...incomeCategories,
    ...expenseCategories,
  ]);
}

async function addSampleTransactions(
  db: IDBPDatabase<FinTrackDB>,
  accounts: Account[],
  categories: Category[],
): Promise<void> {
  const now = new Date();
  const hdfcId = accounts[0].id;
  const iciciId = accounts[1].id;
  const cashId = accounts[3].id;

  const salaryId = categories.find((c) => c.name === "Salary")?.id ?? "";
  const groceriesId = categories.find((c) => c.name === "Groceries")?.id ?? "";
  const diningId = categories.find((c) => c.name === "Dining")?.id ?? "";
  const fuelId = categories.find((c) => c.name === "Fuel")?.id ?? "";
  const shoppingId = categories.find((c) => c.name === "Shopping")?.id ?? "";
  const utilitiesId = categories.find((c) => c.name === "Utilities")?.id ?? "";
  const entertainId =
    categories.find((c) => c.name === "Entertainment")?.id ?? "";
  const wifeSalaryId =
    categories.find((c) => c.name === "Wife Salary")?.id ?? "";

  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const lastMonth =
    now.getMonth() === 0
      ? `${now.getFullYear() - 1}-12`
      : `${now.getFullYear()}-${String(now.getMonth()).padStart(2, "0")}`;

  const sampleTx: Transaction[] = [
    {
      id: genId(),
      type: "income",
      amount: 85000,
      categoryId: salaryId,
      accountId: hdfcId,
      date: `${thisMonth}-01`,
      notes: "Monthly salary",
      createdAt: new Date().toISOString(),
    },
    {
      id: genId(),
      type: "income",
      amount: 55000,
      categoryId: wifeSalaryId,
      accountId: iciciId,
      date: `${thisMonth}-01`,
      notes: "Monthly salary",
      createdAt: new Date().toISOString(),
    },
    {
      id: genId(),
      type: "expense",
      amount: 4800,
      categoryId: groceriesId,
      accountId: cashId,
      date: `${thisMonth}-03`,
      notes: "Weekly groceries",
      createdAt: new Date().toISOString(),
    },
    {
      id: genId(),
      type: "expense",
      amount: 2200,
      categoryId: diningId,
      accountId: cashId,
      date: `${thisMonth}-05`,
      notes: "Dinner with friends",
      createdAt: new Date().toISOString(),
    },
    {
      id: genId(),
      type: "expense",
      amount: 3500,
      categoryId: fuelId,
      accountId: hdfcId,
      date: `${thisMonth}-07`,
      notes: "Petrol",
      createdAt: new Date().toISOString(),
    },
    {
      id: genId(),
      type: "expense",
      amount: 12000,
      categoryId: shoppingId,
      accountId: hdfcId,
      date: `${thisMonth}-10`,
      notes: "Clothing",
      createdAt: new Date().toISOString(),
    },
    {
      id: genId(),
      type: "expense",
      amount: 5200,
      categoryId: utilitiesId,
      accountId: hdfcId,
      date: `${thisMonth}-12`,
      notes: "Electricity + Internet",
      createdAt: new Date().toISOString(),
    },
    {
      id: genId(),
      type: "expense",
      amount: 1800,
      categoryId: entertainId,
      accountId: cashId,
      date: `${thisMonth}-14`,
      notes: "Movie + snacks",
      createdAt: new Date().toISOString(),
    },
    // Last month
    {
      id: genId(),
      type: "income",
      amount: 85000,
      categoryId: salaryId,
      accountId: hdfcId,
      date: `${lastMonth}-01`,
      notes: "Monthly salary",
      createdAt: new Date().toISOString(),
    },
    {
      id: genId(),
      type: "expense",
      amount: 5100,
      categoryId: groceriesId,
      accountId: cashId,
      date: `${lastMonth}-05`,
      notes: "Groceries",
      createdAt: new Date().toISOString(),
    },
    {
      id: genId(),
      type: "expense",
      amount: 3200,
      categoryId: diningId,
      accountId: hdfcId,
      date: `${lastMonth}-12`,
      notes: "Restaurant",
      createdAt: new Date().toISOString(),
    },
  ];

  // Update account balances
  const accountUpdates: Record<string, number> = {};
  for (const t of sampleTx) {
    if (!accountUpdates[t.accountId]) accountUpdates[t.accountId] = 0;
    if (t.type === "income") accountUpdates[t.accountId] += t.amount;
    if (t.type === "expense") accountUpdates[t.accountId] -= t.amount;
  }

  const txn = db.transaction(["transactions", "accounts"], "readwrite");
  await Promise.all(
    sampleTx.map((t) => txn.objectStore("transactions").put(t)),
  );

  for (const acc of accounts) {
    const delta = accountUpdates[acc.id] ?? 0;
    const updated = { ...acc, currentBalance: acc.currentBalance + delta };
    txn.objectStore("accounts").put(updated);
  }
  await txn.done;

  // Add sample investments
  await addSampleInvestments(db, hdfcId, iciciId);
}

async function addSampleInvestments(
  db: IDBPDatabase<FinTrackDB>,
  hdfcId: string,
  iciciId: string,
): Promise<void> {
  const now = nowISO();
  const investments: Investment[] = [
    {
      id: genId(),
      name: "HDFC Nifty 50 Index Fund",
      type: "mutual_funds",
      amountInvested: 150000,
      currentValue: 178500,
      accountId: iciciId,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: genId(),
      name: "Reliance Industries",
      type: "stocks",
      amountInvested: 50000,
      currentValue: 58200,
      accountId: hdfcId,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: genId(),
      name: "SBI Fixed Deposit",
      type: "fixed_deposits",
      amountInvested: 100000,
      currentValue: 108000,
      accountId: hdfcId,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const txn = db.transaction("investments", "readwrite");
  await Promise.all(
    investments.map((i) => txn.objectStore("investments").put(i)),
  );
  await txn.done;
}

// ─── Account CRUD ─────────────────────────────────────────
export async function getAllAccounts(): Promise<Account[]> {
  const db = await getDB();
  return db.getAll("accounts");
}

export async function getAccount(id: string): Promise<Account | undefined> {
  const db = await getDB();
  return db.get("accounts", id);
}

export async function addAccount(
  data: Omit<Account, "id" | "createdAt">,
): Promise<Account> {
  const db = await getDB();
  const account: Account = { ...data, id: genId(), createdAt: nowISO() };
  await db.put("accounts", account);
  return account;
}

export async function updateAccount(account: Account): Promise<void> {
  const db = await getDB();
  await db.put("accounts", account);
}

export async function deleteAccount(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("accounts", id);
}

// ─── Transaction CRUD ─────────────────────────────────────
export async function getAllTransactions(): Promise<Transaction[]> {
  const db = await getDB();
  return db.getAll("transactions");
}

export async function getTransaction(
  id: string,
): Promise<Transaction | undefined> {
  const db = await getDB();
  return db.get("transactions", id);
}

export async function addTransaction(
  data: Omit<Transaction, "id" | "createdAt">,
): Promise<Transaction> {
  const db = await getDB();
  const transaction: Transaction = {
    ...data,
    id: genId(),
    createdAt: nowISO(),
  };
  await db.put("transactions", transaction);
  return transaction;
}

export async function updateTransaction(
  transaction: Transaction,
): Promise<void> {
  const db = await getDB();
  await db.put("transactions", transaction);
}

export async function deleteTransaction(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("transactions", id);
}

// ─── Investment CRUD ──────────────────────────────────────
export async function getAllInvestments(): Promise<Investment[]> {
  const db = await getDB();
  return db.getAll("investments");
}

export async function addInvestment(
  data: Omit<Investment, "id" | "createdAt" | "updatedAt">,
): Promise<Investment> {
  const db = await getDB();
  const investment: Investment = {
    ...data,
    id: genId(),
    createdAt: nowISO(),
    updatedAt: nowISO(),
  };
  await db.put("investments", investment);
  return investment;
}

export async function updateInvestment(investment: Investment): Promise<void> {
  const db = await getDB();
  await db.put("investments", { ...investment, updatedAt: nowISO() });
}

export async function deleteInvestment(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("investments", id);
}

// ─── Category CRUD ────────────────────────────────────────
export async function getAllCategories(): Promise<Category[]> {
  const db = await getDB();
  return db.getAll("categories");
}

export async function addCategory(
  data: Omit<Category, "id" | "createdAt">,
): Promise<Category> {
  const db = await getDB();
  const category: Category = { ...data, id: genId(), createdAt: nowISO() };
  await db.put("categories", category);
  return category;
}

export async function updateCategory(category: Category): Promise<void> {
  const db = await getDB();
  await db.put("categories", category);
}

export async function deleteCategory(id: string): Promise<void> {
  const db = await getDB();
  await db.delete("categories", id);
}

// ─── Net Worth Snapshots ──────────────────────────────────
export async function getAllSnapshots(): Promise<NetWorthSnapshot[]> {
  const db = await getDB();
  return db.getAll("netWorthSnapshots");
}

export async function upsertSnapshot(
  snapshot: Omit<NetWorthSnapshot, "id">,
): Promise<void> {
  const db = await getDB();
  const existing = await db.getAll("netWorthSnapshots");
  const found = existing.find((s) => s.date === snapshot.date);
  if (found) {
    await db.put("netWorthSnapshots", { ...snapshot, id: found.id });
  } else {
    await db.put("netWorthSnapshots", { ...snapshot, id: genId() });
  }
}

// ─── Timeline ─────────────────────────────────────────────
export async function getAllTimeline(): Promise<TimelineEvent[]> {
  const db = await getDB();
  return db.getAll("timeline");
}

export async function addTimelineEvent(
  data: Omit<TimelineEvent, "id" | "createdAt">,
): Promise<void> {
  const db = await getDB();
  await db.put("timeline", { ...data, id: genId(), createdAt: nowISO() });
}

// ─── Settings ─────────────────────────────────────────────
export async function getSetting(
  key: string,
): Promise<Setting["value"] | undefined> {
  const db = await getDB();
  const s = await db.get("settings", key);
  return s?.value;
}

export async function setSetting(
  key: string,
  value: Setting["value"],
): Promise<void> {
  const db = await getDB();
  await db.put("settings", { key, value });
}

// ─── Backup / Restore ─────────────────────────────────────
export async function exportAllData(): Promise<Record<string, unknown[]>> {
  const db = await getDB();
  const [
    accounts,
    transactions,
    investments,
    categories,
    netWorthSnapshots,
    timeline,
    settings,
  ] = await Promise.all([
    db.getAll("accounts"),
    db.getAll("transactions"),
    db.getAll("investments"),
    db.getAll("categories"),
    db.getAll("netWorthSnapshots"),
    db.getAll("timeline"),
    db.getAll("settings"),
  ]);
  return {
    accounts,
    transactions,
    investments,
    categories,
    netWorthSnapshots,
    timeline,
    settings,
  };
}

export async function importAllData(
  json: Record<string, unknown[]>,
): Promise<void> {
  const db = await getDB();
  const stores = [
    "accounts",
    "transactions",
    "investments",
    "categories",
    "netWorthSnapshots",
    "timeline",
    "settings",
  ] as const;
  const txn = db.transaction(stores, "readwrite");
  for (const store of stores) {
    await txn.objectStore(store).clear();
    const items = (json[store] ?? []) as Record<string, unknown>[];
    for (const item of items) {
      await txn.objectStore(store).put(item as never);
    }
  }
  await txn.done;
}
