import AsyncStorage from "@react-native-async-storage/async-storage";

type MockRow = Record<string, any>;

type QueryResult = {
  data: any[];
  error: null;
  count: number;
};

type SingleQueryResult = {
  data: any;
  error: null;
  count: number;
};

const DEMO_USER = {
  id: "demo-user",
  email: "demo@quickspends.app",
  username: "Alex Morgan",
  avatar: "",
};

const isoDaysAgo = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
};

const isoDateInDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const stitchTripSeeds = [
  { id: "trip-coorg-stitch", user_id: DEMO_USER.id, name: "Coorg Weekend Trip", start_date: isoDateInDays(-2), end_date: isoDateInDays(1), budget_amount: 15000, base_currency: "INR", locations: JSON.stringify(["Karnataka"]), trip_mode: "single", image_url: "", created_at: isoDaysAgo(8) },
  { id: "trip-jaipur-stitch", user_id: DEMO_USER.id, name: "Jaipur Heritage Escape", start_date: isoDateInDays(16), end_date: isoDateInDays(19), budget_amount: 20000, base_currency: "INR", locations: JSON.stringify(["Jaipur"]), trip_mode: "single", image_url: "", created_at: isoDaysAgo(5) },
];
const stitchEventSeeds = [
  { id: "event-new-year-dinner", user_id: DEMO_USER.id, name: "New Year's Eve Dinner", color: "#F59E0B", is_event: true, is_system: false, event_type: "other", event_date: isoDateInDays(0), budget: 7500, description: "Dinner with friends", created_at: isoDaysAgo(6) },
  { id: "event-wedding-weekend", user_id: DEMO_USER.id, name: "Aarav's Wedding Weekend", color: "#A5B4FC", is_event: true, is_system: false, event_type: "marriage", event_date: isoDateInDays(46), budget: 25000, description: "Wedding celebrations", created_at: isoDaysAgo(4) },
  { id: "event-diwali-family", user_id: DEMO_USER.id, name: "Diwali Family Gathering", color: "#FBBF24", is_event: true, is_system: false, event_type: "festival", event_date: isoDateInDays(-42), budget: 16000, description: "Family gathering", created_at: isoDaysAgo(50) },
];
const stitchTransactionSeeds = [
  { id: "transaction-coorg-stay", user_id: DEMO_USER.id, account_id: "account-checking", category_id: "cat-travel", name: "Homestay & breakfast", amount: 3200, type: "expense", date: isoDaysAgo(1), trip_id: "trip-coorg-stitch", nws_type: "wants", created_at: isoDaysAgo(1) },
  { id: "transaction-dinner-event", user_id: DEMO_USER.id, account_id: "account-checking", category_id: "cat-dining", name: "Dinner supplies", amount: 4200, type: "expense", date: isoDaysAgo(1), tag_id: "event-new-year-dinner", nws_type: "wants", created_at: isoDaysAgo(1) },
  { id: "transaction-wedding-event", user_id: DEMO_USER.id, account_id: "account-checking", category_id: "cat-travel", name: "Wedding travel booking", amount: 14000, type: "expense", date: isoDaysAgo(2), tag_id: "event-wedding-weekend", nws_type: "wants", created_at: isoDaysAgo(2) },
  { id: "transaction-diwali-event", user_id: DEMO_USER.id, account_id: "account-checking", category_id: "cat-groceries", name: "Festival groceries", amount: 11800, type: "expense", date: isoDaysAgo(43), tag_id: "event-diwali-family", nws_type: "needs", created_at: isoDaysAgo(43) },
];

const tables: Record<string, MockRow[]> = {
  profiles: [
    {
      ...DEMO_USER,
      created_at: isoDaysAgo(90),
    },
    {
      id: "demo-friend",
      email: "sam@example.com",
      username: "Sam Lee",
      avatar: "",
      created_at: isoDaysAgo(60),
    },
  ],
  accounts: [
    {
      id: "account-checking",
      user_id: DEMO_USER.id,
      name: "Everyday account",
      type: "bank",
      balance: 84250,
      currency: "INR",
      account_number_last_4: "4821",
      is_active: true,
      created_at: isoDaysAgo(90),
    },
    {
      id: "account-cash",
      user_id: DEMO_USER.id,
      name: "Cash wallet",
      type: "cash",
      balance: 6500,
      currency: "INR",
      is_active: true,
      created_at: isoDaysAgo(45),
    },
    {
      id: "account-card",
      user_id: DEMO_USER.id,
      name: "Travel card",
      type: "card",
      card_type: "credit",
      balance: -12500,
      credit_limit: 80000,
      currency: "INR",
      account_number_last_4: "1138",
      is_active: true,
      created_at: isoDaysAgo(30),
    },
  ],
  categories: [
    { id: "cat-food", user_id: DEMO_USER.id, name: "Food", icon: "food", color: "#F59E0B", type: "expense", is_default: true },
    { id: "cat-groceries", user_id: DEMO_USER.id, name: "Groceries", icon: "cart", color: "#F59E0B", type: "expense", parent_id: "cat-food", is_default: true },
    { id: "cat-dining", user_id: DEMO_USER.id, name: "Dining out", icon: "silverware-fork-knife", color: "#EF6C5B", type: "expense", parent_id: "cat-food", is_default: true },
    { id: "cat-housing", user_id: DEMO_USER.id, name: "Housing", icon: "home", color: "#3B82F6", type: "expense", is_default: true },
    { id: "cat-travel", user_id: DEMO_USER.id, name: "Travel", icon: "airplane", color: "#8B5CF6", type: "expense", is_default: true },
    { id: "cat-salary", user_id: DEMO_USER.id, name: "Salary", icon: "cash-multiple", color: "#22A06B", type: "income", is_default: true },
    { id: "cat-opening", user_id: DEMO_USER.id, name: "Opening Balance", icon: "wallet-plus", color: "#4CAF50", type: "income", is_default: true },
  ],
  transactions: [
    ...stitchTransactionSeeds,
    {
      id: "transaction-groceries",
      user_id: DEMO_USER.id,
      account_id: "account-checking",
      category_id: "cat-groceries",
      name: "Weekly groceries",
      amount: 2450,
      type: "expense",
      date: isoDaysAgo(1),
      nws_type: "needs",
      created_at: isoDaysAgo(1),
    },
    {
      id: "transaction-salary",
      user_id: DEMO_USER.id,
      account_id: "account-checking",
      category_id: "cat-salary",
      name: "Monthly salary",
      amount: 72000,
      type: "income",
      date: isoDaysAgo(5),
      nws_type: "needs",
      created_at: isoDaysAgo(5),
    },
    {
      id: "transaction-coffee",
      user_id: DEMO_USER.id,
      account_id: "account-cash",
      category_id: "cat-dining",
      name: "Coffee with friends",
      amount: 680,
      type: "expense",
      date: isoDaysAgo(3),
      nws_type: "wants",
      created_at: isoDaysAgo(3),
    },
    {
      id: "transaction-rent",
      user_id: DEMO_USER.id,
      account_id: "account-checking",
      category_id: "cat-housing",
      name: "Monthly rent",
      amount: 22000,
      type: "expense",
      date: isoDaysAgo(8),
      nws_type: "needs",
      created_at: isoDaysAgo(8),
    },
    {
      id: "transaction-trip",
      user_id: DEMO_USER.id,
      account_id: "account-card",
      category_id: "cat-travel",
      name: "Weekend train tickets",
      amount: 3600,
      type: "expense",
      date: isoDaysAgo(12),
      trip_id: "trip-jaipur",
      nws_type: "wants",
      created_at: isoDaysAgo(12),
    },
  ],
  budgets: [
    { id: "budget-food", user_id: DEMO_USER.id, category_id: "cat-food", amount: 12000, period: "monthly", created_at: isoDaysAgo(45) },
    { id: "budget-travel", user_id: DEMO_USER.id, category_id: "cat-travel", amount: 10000, period: "monthly", created_at: isoDaysAgo(45) },
  ],
  recurring_configs: [
    {
      id: "recurring-rent",
      user_id: DEMO_USER.id,
      account_id: "account-checking",
      category_id: "cat-housing",
      name: "Rent",
      amount: 22000,
      frequency: "monthly",
      start_date: isoDateInDays(-30),
      last_executed: isoDateInDays(-1),
      type: "expense",
      execution_count: 1,
      created_at: isoDaysAgo(45),
    },
  ],
  trips: [
    ...stitchTripSeeds,
    {
      id: "trip-jaipur",
      user_id: DEMO_USER.id,
      name: "Jaipur weekend",
      start_date: isoDateInDays(-12),
      end_date: isoDateInDays(-9),
      budget_amount: 18000,
      base_currency: "INR",
      locations: JSON.stringify(["Jaipur"]),
      trip_mode: "single",
      created_at: isoDaysAgo(20),
    },
  ],
  savings: [
    {
      id: "saving-emergency",
      user_id: DEMO_USER.id,
      name: "Emergency fund",
      target_amount: 150000,
      current_amount: 68000,
      include_in_net_worth: true,
      created_at: isoDaysAgo(90),
    },
    {
      id: "investment-index-fund",
      user_id: DEMO_USER.id,
      name: "Nifty 50 Index Fund",
      target_amount: 250000,
      current_amount: 148500,
      include_in_net_worth: true,
      is_investment: true,
      investment_type: "mutual_fund",
      tenure_years: 8,
      expected_return_rate: 12,
      monthly_allocation: 8000,
      color: "#8B5CF6",
      created_at: isoDaysAgo(120),
    },
    {
      id: "investment-digital-gold",
      user_id: DEMO_USER.id,
      name: "Digital Gold",
      target_amount: 100000,
      current_amount: 32600,
      include_in_net_worth: true,
      is_investment: true,
      investment_type: "gold",
      tenure_years: 5,
      expected_return_rate: 8,
      monthly_allocation: 2500,
      color: "#F59E0B",
      created_at: isoDaysAgo(75),
    },
  ],
  loans: [
    {
      id: "loan-laptop",
      user_id: DEMO_USER.id,
      name: "Laptop loan",
      person_name: "Tech Store",
      type: "borrowed",
      total_amount: 50000,
      remaining_amount: 28000,
      status: "active",
      created_at: isoDaysAgo(65),
    },
  ],
  repayment_schedules: [
    {
      id: "repayment-laptop-1",
      loan_id: "loan-laptop",
      installment_number: 1,
      amount: 11000,
      due_date: isoDateInDays(5),
      status: "pending",
    },
  ],
  upcoming_bills: [
    {
      id: "bill-internet",
      user_id: DEMO_USER.id,
      name: "Home internet",
      amount: 999,
      category_id: "cat-housing",
      account_id: "account-checking",
      bill_type: "expense",
      due_date: isoDateInDays(4),
      frequency: "monthly",
      is_active: true,
      auto_pay: false,
      reminder_days: 2,
      created_at: isoDaysAgo(12),
    },
  ],
  tags: [
    ...stitchEventSeeds,
    { id: "tag-weekend", user_id: DEMO_USER.id, name: "Weekend", color: "#8B5CF6", is_event: false, is_system: false, created_at: isoDaysAgo(20) },
  ],
  transaction_tags: [
    { transaction_id: "transaction-coffee", tag_id: "tag-weekend" },
  ],
  settlements: [
    {
      id: "settlement-demo",
      user_id: DEMO_USER.id,
      person_name: "Jamie",
      amount: 2400,
      settled_amount: 800,
      due_date: isoDateInDays(10),
      status: "active",
      created_at: isoDaysAgo(6),
    },
  ],
  monthly_plans: [],
  plan_items: [],
  notifications: [
    {
      id: "notification-budget",
      user_id: DEMO_USER.id,
      type: "info",
      title: "Your month is on track",
      message: "You have room in your monthly food budget.",
      is_read: false,
      created_at: isoDaysAgo(1),
    },
  ],
};

let currentUser: MockRow | null = { ...DEMO_USER };
let nextId = 0;
const STORAGE_KEY = "quickspends_mock_database_v1";
let hydration: Promise<void> | null = null;
const authListeners: ((event: string, session: MockRow | null) => void)[] = [];

export const initializeMockData = async () => {
  if (!hydration) {
    hydration = AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (!raw) return;
      try {
        const saved = JSON.parse(raw);
        if (saved.tables && typeof saved.tables === "object") {
          Object.keys(tables).forEach((name) => delete tables[name]);
          Object.assign(tables, saved.tables);
          const seededInvestments = [
            { id: "investment-index-fund", user_id: DEMO_USER.id, name: "Nifty 50 Index Fund", target_amount: 250000, current_amount: 148500, include_in_net_worth: true, is_investment: true, investment_type: "mutual_fund", tenure_years: 8, expected_return_rate: 12, monthly_allocation: 8000, color: "#8B5CF6", created_at: isoDaysAgo(120) },
            { id: "investment-digital-gold", user_id: DEMO_USER.id, name: "Digital Gold", target_amount: 100000, current_amount: 32600, include_in_net_worth: true, is_investment: true, investment_type: "gold", tenure_years: 5, expected_return_rate: 8, monthly_allocation: 2500, color: "#F59E0B", created_at: isoDaysAgo(75) },
          ];
          const savings = tables.savings || (tables.savings = []);
          seededInvestments.forEach((investment) => {
            if (!savings.some((row) => row.id === investment.id)) savings.push(investment);
          });
          const trips = tables.trips || (tables.trips = []);
          stitchTripSeeds.forEach((trip) => { if (!trips.some((row) => row.id === trip.id)) trips.push(trip); });
          const tags = tables.tags || (tables.tags = []);
          stitchEventSeeds.forEach((event) => { if (!tags.some((row) => row.id === event.id)) tags.push(event); });
          const transactions = tables.transactions || (tables.transactions = []);
          stitchTransactionSeeds.forEach((transaction) => { if (!transactions.some((row) => row.id === transaction.id)) transactions.push(transaction); });
        }
        if (Object.prototype.hasOwnProperty.call(saved, "currentUser")) {
          currentUser = saved.currentUser;
        }
        nextId = Number(saved.nextId) || 0;
      } catch (error) {
        console.warn("Could not restore local mock data", error);
      }
    }).catch((error) => {
      console.warn("Could not load local mock data", error);
    });
  }
  await hydration;
};

const persistMockData = async () => {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ tables, currentUser, nextId }));
  } catch (error) {
    console.warn("Could not save local mock data", error);
  }
};

const getField = (row: MockRow, field: string) => row[field.split(".").pop() || field];

const compare = (actual: any, expected: any, operator: string) => {
  switch (operator) {
    case "eq": return actual === expected;
    case "neq": return actual !== expected;
    case "gt": return actual > expected;
    case "gte": return actual >= expected;
    case "lt": return actual < expected;
    case "lte": return actual <= expected;
    case "is": return actual === expected || (expected === "null" && actual == null);
    case "ilike":
    case "like": {
      const pattern = String(expected).replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".");
      return new RegExp(`^${pattern}$`, operator === "ilike" ? "i" : "").test(String(actual ?? ""));
    }
    default: return false;
  }
};

class MockQuery implements PromiseLike<QueryResult> {
  private action: "select" | "insert" | "update" | "delete" = "select";
  private filters: ((row: MockRow) => boolean)[] = [];
  private orGroups: ((row: MockRow) => boolean)[] = [];
  private orders: { column: string; ascending: boolean }[] = [];
  private payload: MockRow[] = [];
  private shouldReturnRows = false;
  private maxRows: number | null = null;

  constructor(private readonly table: string) {}

  select(_columns?: string, _options?: MockRow) {
    this.shouldReturnRows = true;
    return this;
  }

  insert(rows: MockRow | MockRow[]) {
    this.action = "insert";
    this.payload = Array.isArray(rows) ? rows : [rows];
    return this;
  }

  update(values: MockRow) {
    this.action = "update";
    this.payload = [values];
    return this;
  }

  delete() {
    this.action = "delete";
    return this;
  }

  eq(column: string, value: any) {
    this.filters.push((row) => compare(getField(row, column), value, "eq"));
    return this;
  }

  neq(column: string, value: any) {
    this.filters.push((row) => compare(getField(row, column), value, "neq"));
    return this;
  }

  in(column: string, values: readonly any[]) {
    this.filters.push((row) => values.includes(getField(row, column)));
    return this;
  }

  gt(column: string, value: any) {
    this.filters.push((row) => compare(getField(row, column), value, "gt"));
    return this;
  }

  gte(column: string, value: any) {
    this.filters.push((row) => compare(getField(row, column), value, "gte"));
    return this;
  }

  lt(column: string, value: any) {
    this.filters.push((row) => compare(getField(row, column), value, "lt"));
    return this;
  }

  lte(column: string, value: any) {
    this.filters.push((row) => compare(getField(row, column), value, "lte"));
    return this;
  }

  ilike(column: string, value: string) {
    this.filters.push((row) => compare(getField(row, column), value, "ilike"));
    return this;
  }

  not(column: string, operator: string, value: any) {
    this.filters.push((row) => !compare(getField(row, column), value, operator));
    return this;
  }

  or(expression: string) {
    const conditions = expression.split(",").map((part) => {
      const [column, operator, ...valueParts] = part.split(".");
      const value = valueParts.join(".");
      return (row: MockRow) => compare(getField(row, column), value, operator);
    });
    this.orGroups.push((row) => conditions.some((condition) => condition(row)));
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.orders.push({ column, ascending: options?.ascending !== false });
    return this;
  }

  limit(count: number) {
    this.maxRows = count;
    return this;
  }

  single() {
    return this.execute().then(({ data, count }) => ({
      data: data[0] || null,
      error: null,
      count,
    })) as Promise<SingleQueryResult>;
  }

  maybeSingle() {
    return this.single();
  }

  then<TResult1 = QueryResult, TResult2 = never>(
    onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  private matches(row: MockRow) {
    return this.filters.every((filter) => filter(row)) &&
      this.orGroups.every((group) => group(row));
  }

  private async execute(): Promise<QueryResult> {
    await initializeMockData();
    const rows = tables[this.table] || (tables[this.table] = []);
    let affected: MockRow[];

    if (this.action === "insert") {
      affected = this.payload.map((row) => ({
        id: row.id || `mock-${this.table}-${++nextId}`,
        created_at: row.created_at || new Date().toISOString(),
        ...row,
      }));
      rows.push(...affected);
      await persistMockData();
    } else if (this.action === "update") {
      affected = rows.filter((row) => this.matches(row));
      affected.forEach((row) => Object.assign(row, this.payload[0]));
      await persistMockData();
    } else if (this.action === "delete") {
      affected = rows.filter((row) => this.matches(row));
      tables[this.table] = rows.filter((row) => !this.matches(row));
      await persistMockData();
    } else {
      affected = rows.filter((row) => this.matches(row)).map((row) => attachRelations(this.table, row));
    }

    for (const order of [...this.orders].reverse()) {
      affected.sort((left, right) => {
        const a = getField(left, order.column);
        const b = getField(right, order.column);
        if (a === b) return 0;
        const comparison = a == null ? -1 : b == null ? 1 : a < b ? -1 : 1;
        return order.ascending ? comparison : -comparison;
      });
    }
    if (this.maxRows !== null) affected = affected.slice(0, this.maxRows);

    const count = affected.length;
    const data = this.shouldReturnRows || this.action === "select" ? affected : [];
    return Promise.resolve({ data, error: null, count });
  }
}

const relation = (table: string, id: string | null | undefined) =>
  tables[table]?.find((row) => row.id === id) || null;

const attachRelations = (table: string, row: MockRow): MockRow => {
  const result = { ...row };
  if (table === "transactions") {
    const category = relation("categories", row.category_id);
    const account = relation("accounts", row.account_id);
    result.categories = category && attachRelations("categories", category);
    result.category = result.categories;
    result.accounts = account;
    result.trips = relation("trips", row.trip_id);
    result.savings = relation("savings", row.savings_id);
    result.recurring_configs = relation("recurring_configs", row.recurring_id);
    result.tags = relation("tags", row.tag_id);
  }
  if (table === "categories" && row.parent_id) {
    result.parent = relation("categories", row.parent_id);
  }
  if (table === "budgets" || table === "savings") {
    result.category = relation("categories", row.category_id);
  }
  if (table === "recurring_configs") {
    result.category = attachRelations("categories", relation("categories", row.category_id) || {});
    result.account = relation("accounts", row.account_id);
  }
  if (table === "transaction_tags") {
    result.tags = relation("tags", row.tag_id);
  }
  if (table === "tags") {
    result.transactions = tables.transaction_tags
      .filter((link) => link.tag_id === row.id)
      .map((link) => relation("transactions", link.transaction_id))
      .filter(Boolean);
  }
  return result;
};

export const getMockUser = () => currentUser;

export const setMockUser = (user: MockRow | null) => {
  currentUser = user;
  if (user) {
    const profile = tables.profiles.find((item) => item.id === user.id);
    if (profile) Object.assign(profile, user);
    else tables.profiles.push({ ...user, created_at: new Date().toISOString() });
  }
  authListeners.forEach((listener) =>
    listener(user ? "SIGNED_IN" : "SIGNED_OUT", user ? { user } : null),
  );
  void persistMockData();
};

export const mockDataClient = {
  from: (table: string) => new MockQuery(table),
  auth: {
  getUser: async () => { await initializeMockData(); return { data: { user: currentUser }, error: null }; },
    getSession: async () => {
      await initializeMockData();
      return { data: { session: currentUser ? { user: currentUser } : null }, error: null };
    },
    onAuthStateChange: (callback: (event: string, session: MockRow | null) => void) => {
      authListeners.push(callback);
      return {
        data: {
          subscription: {
            unsubscribe: () => {
              const index = authListeners.indexOf(callback);
              if (index >= 0) authListeners.splice(index, 1);
            },
          },
        },
      };
    },
    signInWithPassword: async ({ email, password: _password }: { email: string; password: string }) => {
      await initializeMockData();
      const user = tables.profiles.find((profile) => profile.email === email) || {
        id: `demo-user-${++nextId}`,
        email,
        username: email.split("@")[0] || "Demo user",
        avatar: "",
      };
      setMockUser(user);
      return { data: { user }, error: null };
    },
    signUp: async ({ email, password: _password, options }: { email: string; password: string; options?: { data?: MockRow } }) => {
      await initializeMockData();
      const user = {
        id: `demo-user-${++nextId}`,
        email,
        user_metadata: options?.data || {},
        username: options?.data?.username || email.split("@")[0] || "Demo user",
        avatar: options?.data?.avatar || "",
      };
      setMockUser(user);
      return { data: { user }, error: null };
    },
    signOut: async () => {
      await initializeMockData();
      setMockUser(null);
      return { error: null };
    },
    updateUser: async ({ data }: { data: MockRow }) => {
      await initializeMockData();
      if (currentUser) {
        currentUser = { ...currentUser, ...data, user_metadata: { ...currentUser.user_metadata, ...data } };
        setMockUser(currentUser);
      }
      return { data: { user: currentUser }, error: null };
    },
  },
};

export type MockDataClient = typeof mockDataClient;
