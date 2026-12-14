/**
 * API giả lập để chạy frontend KHÔNG cần backend (chỉ dùng khi dev).
 * Bật: `npm run dev:mock` (đặt VITE_MOCK_API=true qua file .env.mock).
 * Đăng nhập bằng email/mật khẩu bất kỳ. Dữ liệu sống trong bộ nhớ, F5 là reset.
 */
import type { AxiosResponse, InternalAxiosRequestConfig } from "axios";
import type { CategoryResponse } from "@/types/category";
import type { WalletResponse } from "@/types/wallet";
import type { TransactionResponse } from "@/types/transaction";
import type { HouseholdItemResponse } from "@/types/household";
import { createFeatureRoutes } from "./mockFeatures";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const today = new Date();
const iso = (d: Date) => d.toISOString().slice(0, 10);
const daysAgo = (n: number) => iso(new Date(today.getTime() - n * 86_400_000));
const daysAhead = (n: number) => daysAgo(-n);

/** JWT giả (không ký) — chỉ để PrivateRoute đọc được `exp`. */
const fakeJwt = () => {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, "");
  return `${b64({ alg: "none" })}.${b64({ sub: "mock", exp: Math.floor(Date.now() / 1000) + 7 * 86_400 })}.mock`;
};

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const cat = (id: string, name: string, icon: string, color: string, type: "INCOME" | "EXPENSE", budget: number | null, spent: number): CategoryResponse => ({
  id, name, icon, color, type, createdAt: daysAgo(90),
  monthlyBudget: budget, effectiveBudget: budget ?? undefined, currentMonthSpent: spent,
  budgetProgressPercent: budget ? Math.round((spent / budget) * 100) : undefined,
  overBudget: budget ? spent > budget : false, warningBudget: budget ? spent > budget * 0.8 : false,
  transactionCount: 4, totalAmount: spent, children: [],
});

const categories: CategoryResponse[] = [
  cat("c-food", "Ăn uống", "utensils", "#f59e0b", "EXPENSE", 3_000_000, 2_450_000),
  cat("c-home", "Đồ dùng gia đình", "home", "#3b82f6", "EXPENSE", 1_500_000, 1_720_000),
  cat("c-move", "Di chuyển", "car", "#10b981", "EXPENSE", 800_000, 310_000),
  cat("c-fun", "Giải trí", "film", "#ec4899", "EXPENSE", 600_000, 180_000),
  cat("c-coffee", "Cà phê", "coffee", "#8b5cf6", "EXPENSE", null, 420_000),
  cat("c-salary", "Lương", "briefcase", "#82b01e", "INCOME", null, 15_000_000),
  cat("c-side", "Thu nhập phụ", "trending-up", "#42b9bc", "INCOME", null, 2_500_000),
];

const wallet = (id: string, name: string, icon: string, color: string, amount: number, extra: Partial<WalletResponse> = {}): WalletResponse => ({
  id, name, icon, color, type: "NORMAL", currentAmount: amount, status: "ACTIVE", createdAt: daysAgo(120),
  balance: amount, progressPercent: 0, remainingAmount: 0, overLimit: false, ...extra,
});

const wallets: WalletResponse[] = [
  wallet("w-cash", "Tiền mặt", "banknote", "#82b01e", 1_250_000),
  wallet("w-bank", "Tài khoản ngân hàng", "landmark", "#3b82f6", 18_400_000),
  wallet("w-save", "Quỹ tự do tài chính", "piggy-bank", "#8b5cf6", 26_000_000),
  wallet("w-card", "Thẻ tín dụng", "credit-card", "#ef4444", 6_200_000, {
    type: "DEBT", subtype: "CREDIT_CARD", creditLimit: 10_000_000, billingDate: 25,
    progressPercent: 62, remainingAmount: 3_800_000,
  }),
];

const byId = <T extends { id: string }>(list: T[], id: string) => list.find((x) => x.id === id) ?? null;

let txSeq = 100;
const tx = (type: "INCOME" | "EXPENSE", amount: number, note: string, ago: number, catId: string, walletId: string): TransactionResponse => ({
  id: `t-${txSeq++}`, type, amount, currency: "VND", note, transactionDate: daysAgo(ago), source: "manual",
  createdAt: daysAgo(ago), category: byId(categories, catId), wallet: byId(wallets, walletId),
});

const transactions: TransactionResponse[] = [
  tx("EXPENSE", 35_000, "Cà phê sáng", 0, "c-coffee", "w-cash"),
  tx("EXPENSE", 180_000, "Gạo ST25 5kg", 0, "c-home", "w-bank"),
  tx("EXPENSE", 65_000, "Bún bò trưa", 1, "c-food", "w-cash"),
  tx("EXPENSE", 129_000, "Nước giặt 3,8kg", 2, "c-home", "w-card"),
  tx("EXPENSE", 45_000, "Grab đi làm", 2, "c-move", "w-bank"),
  tx("INCOME", 2_500_000, "Dự án freelance", 3, "c-side", "w-bank"),
  tx("EXPENSE", 220_000, "Xem phim cuối tuần", 4, "c-fun", "w-card"),
  tx("EXPENSE", 540_000, "Đi chợ tuần", 5, "c-food", "w-bank"),
  tx("INCOME", 15_000_000, "Lương tháng", 11, "c-salary", "w-bank"),
  tx("EXPENSE", 89_000, "Dầu ăn Tường An 2L", 12, "c-home", "w-cash"),
];

const item = (id: string, name: string, brand: string, category: HouseholdItemResponse["category"], price: number, expiryIn: number | null, status: HouseholdItemResponse["status"], qty: number, unit: string): HouseholdItemResponse => ({
  id, name, brand, category, aiCategory: null, price, purchaseDate: daysAgo(20), quantity: qty, unit, status,
  expiryDate: expiryIn === null ? null : daysAhead(expiryIn), notifyBeforeDays: 3, notes: null, createdAt: daysAgo(20),
  daysUntilExpiry: expiryIn, expiringSoon: expiryIn !== null && expiryIn >= 0 && expiryIn <= 7, expired: expiryIn !== null && expiryIn < 0,
});

const household: HouseholdItemResponse[] = [
  item("h-rice", "Gạo ST25", "Ông Cua", "FOOD", 180_000, null, "NEED_RESTOCK", 1, "kg"),
  item("h-oil", "Dầu ăn", "Tường An", "FOOD", 89_000, 120, "IN_USE", 2, "lít"),
  item("h-milk", "Sữa tươi", "Vinamilk", "FOOD", 32_000, 2, "IN_USE", 1, "hộp"),
  item("h-wash", "Nước giặt", "OMO Matic", "HOUSECARE", 129_000, null, "IN_USE", 1, "túi"),
  item("h-dish", "Nước rửa chén", "Sunlight", "HOUSECARE", 42_000, null, "NEED_RESTOCK", 1, "chai"),
  item("h-sun", "Kem chống nắng", "Anessa", "SKINCARE", 450_000, 40, "IN_USE", 1, "tuýp"),
];

const sum = (type: "INCOME" | "EXPENSE") =>
  transactions.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0);

const page = <T,>(content: T[], p = 0, size = 20) => {
  const slice = content.slice(p * size, p * size + size);
  const totalPages = Math.max(1, Math.ceil(content.length / size));
  return { content: slice, page: p, size, totalElements: content.length, totalPages, first: p === 0, last: p >= totalPages - 1, empty: slice.length === 0 };
};

// ─── Tài khoản test ───────────────────────────────────────────────────────────
// Mật khẩu bất kỳ. Mặc định là PREMIUM (thấy mọi tính năng).
// Email bắt đầu bằng "free" → FREE, "plus" → PLUS (để test phần bị khóa).
// Gói được nhớ trong localStorage "mock-plan" để tải lại trang vẫn giữ.

type MockPlan = "FREE" | "PLUS" | "PREMIUM";
const planForEmail = (email: string): MockPlan =>
  email.toLowerCase().startsWith("free") ? "FREE"
    : email.toLowerCase().startsWith("plus") ? "PLUS"
      : "PREMIUM";
const currentPlan = (): MockPlan => {
  const p = localStorage.getItem("mock-plan");
  return p === "FREE" || p === "PLUS" ? p : "PREMIUM";
};

// AI giả lập: đọc số tiền kiểu "35k", "1,2tr", "150.000"
const mockParse = (text: string) => {
  const m = text.match(/(\d+(?:[.,]\d+)*)\s*(k|nghìn|ngàn|tr|triệu|củ)?/i);
  if (!m) return { success: false, errorMessage: "Không tìm thấy số tiền", type: "EXPENSE", amount: 0, note: "", suggestedCategory: "", rawText: text };
  const unit = (m[2] ?? "").toLowerCase();
  const base = unit ? parseFloat(m[1].replace(",", ".")) : parseFloat(m[1].replace(/[.,]/g, ""));
  const amount = Math.round(base * (unit === "k" || unit === "nghìn" || unit === "ngàn" ? 1_000 : unit ? 1_000_000 : 1));
  const isIncome = /lương|thưởng|nhận|thu nhập|được cho/i.test(text);
  const note = text.replace(m[0], "").replace(/\s+/g, " ").trim() || (isIncome ? "Thu nhập" : "Chi tiêu");
  return { success: true, type: isIncome ? "INCOME" : "EXPENSE", amount, note, suggestedCategory: isIncome ? "Lương" : "Ăn uống", rawText: text };
};

// ─── Routes ───────────────────────────────────────────────────────────────────

// ─── Mục tiêu (goals) ────────────────────────────────────────────────────────
type MockGoal = { id: string; name: string; categoryId: string; targetAmount: number; startDate: string; deadline: string | null; chartType: "RING" | "SLOTH"; pinned: boolean; sortOrder: number };
const goals: MockGoal[] = [];

const goalView = (g: MockGoal) => {
  const cat = categories.flatMap((c) => [c, ...(c.children ?? [])]).find((c) => c.id === g.categoryId);
  const current = transactions
    .filter((t) => t.category?.id === g.categoryId && t.transactionDate >= g.startDate)
    .reduce((s, t) => s + t.amount, 0);
  const remaining = Math.max(0, g.targetAmount - current);
  const achieved = current >= g.targetAmount;
  const daysLeft = g.deadline ? Math.round((new Date(g.deadline).getTime() - new Date(iso(today)).getTime()) / 86_400_000) : null;
  const monthlyRequired = daysLeft !== null && !achieved ? Math.ceil(remaining / Math.max(1, Math.ceil(Math.max(0, daysLeft) / 30))) : null;
  return {
    ...g, categoryName: cat?.name ?? "", categoryIcon: cat?.icon ?? "tag", categoryColor: cat?.color ?? "#82b01e", categoryType: cat?.type ?? "EXPENSE",
    currentAmount: current, remainingAmount: remaining, progressPercent: Math.min(100, Math.floor((current * 100) / g.targetAmount)),
    achieved, daysLeft, monthlyRequired,
  };
};
const sortedGoals = () => [...goals].sort((a, b) => a.sortOrder - b.sortOrder).map(goalView);

// Tài khoản mạng xã hội đã liên kết (mock)
const mockIdentities: { provider: string; email: string | null; linkedAt: string }[] = [
  { provider: "google", email: "demo@example.com", linkedAt: "2026-11-02T09:00:00" },
];
const linkedView = () => ({ hasPassword: true, availableProviders: ["google", "apple", "facebook"], identities: mockIdentities });

type Handler = (ctx: { params: Record<string, unknown>; body: Record<string, unknown>; match: RegExpMatchArray }) => unknown;

const routes: [string, RegExp, Handler][] = [
  // Tính năng mới đặt TRƯỚC để /api/household/groups không bị route /:id bắt nhầm
  ...createFeatureRoutes({ household, currentPlan }),
  ["post", /^\/api\/auth\/(login|register)$/, ({ body }) => {
    const email = String(body.email ?? "demo@example.com");
    const planId = planForEmail(email);
    localStorage.setItem("mock-plan", planId);
    return { token: fakeJwt(), email, firstName: String(body.firstName ?? "Minh"), planId, message: "ok" };
  }],
  ["post", /^\/api\/auth\/refresh$/, () => ({ token: fakeJwt(), refreshToken: "mock-refresh", email: "demo@example.com", firstName: "Minh", planId: currentPlan() })],
  ["post", /^\/api\/payments\/create-link$/, ({ body }) => {
    const plan = String(body.planId);
    const orderCode = String(Date.now());
    localStorage.setItem(`mock-order-${orderCode}`, plan);
    return { checkoutUrl: `/payment/simulate?orderCode=${orderCode}&plan=${plan}&amount=${plan === "PREMIUM" ? (currentPlan() === "PLUS" ? 400000 : 799000) : 399000}`, qrCode: "", orderCode };
  }],
  ["post", /^\/api\/payments\/simulate\/(\w+)\/(confirm|cancel)$/, ({ match }) => {
    const plan = localStorage.getItem(`mock-order-${match[1]}`);
    if (match[2] === "confirm" && plan) localStorage.setItem("mock-plan", plan);
    localStorage.removeItem(`mock-order-${match[1]}`);
    return null;
  }],
  ["get", /^\/api\/users\/me$/, () => ({ email: "demo@example.com", firstName: "Minh", lastName: "Nguyễn", monthStartDay: 1, planId: currentPlan(), ownPlanId: currentPlan(), planSource: "OWN", lifetime: currentPlan() !== "FREE", planStatus: "ACTIVE", expiresAt: null, hasPassword: true })],
  // Đăng nhập mạng xã hội giả lập: nút đi thẳng tới /auth/callback#ticket=mock-<provider>
  ["get", /^\/api\/auth\/oauth\/providers$/, () => ["google", "apple", "facebook"]],
  ["post", /^\/api\/auth\/oauth\/exchange$/, ({ body }) => {
    const provider = String(body.ticket ?? "").replace(/^mock-/, "") || "google";
    localStorage.setItem("mock-plan", "PREMIUM");
    if (!mockIdentities.some((i) => i.provider === provider)) {
      mockIdentities.push({ provider, email: "demo@example.com", linkedAt: new Date().toISOString() });
    }
    return { token: fakeJwt(), refreshToken: "mock-refresh", email: "demo@example.com", firstName: "Minh", planId: "PREMIUM", message: "ok" };
  }],
  ["get", /^\/api\/users\/me\/identities$/, () => linkedView()],
  ["delete", /^\/api\/users\/me\/identities\/(\w+)$/, ({ match }) => {
    const i = mockIdentities.findIndex((x) => x.provider === match[1]);
    if (i >= 0) mockIdentities.splice(i, 1);
    return linkedView();
  }],
  ["post", /^\/api\/ai\/parse-transaction$/, ({ body }) => mockParse(String(body.text ?? ""))],
  ["post", /^\/api\/ai\/parse-receipt$/, () => ({ success: true, type: "EXPENSE", amount: 254000, note: "Siêu thị (đọc từ hóa đơn)", suggestedCategory: "Đồ dùng gia đình", rawText: "" })],
  ["put", /^\/api\/users\/me$/, ({ body }) => ({ ...body })],

  ["get", /^\/api\/categories\/top-spending$/, () => categories.filter((c) => c.type === "EXPENSE")
    .map((c) => ({ categoryId: c.id, name: c.name, icon: c.icon, color: c.color, monthlyBudget: c.monthlyBudget ?? null, effectiveBudget: c.effectiveBudget ?? null, rolloverAmount: 0, totalSpent: c.currentMonthSpent ?? 0, transactionCount: 4, budgetProgressPercent: c.budgetProgressPercent ?? null, overBudget: !!c.overBudget }))
    .sort((a, b) => b.totalSpent - a.totalSpent)],
  ["get", /^\/api\/categories$/, ({ params }) => params.type ? categories.filter((c) => c.type === params.type) : categories],

  ["get", /^\/api\/wallets\/count$/, () => ({ total: wallets.filter((w) => w.status === "ACTIVE").length, limit: 5 })],
  ["get", /^\/api\/wallets\/active$/, () => wallets.filter((w) => w.status === "ACTIVE")],
  ["get", /^\/api\/wallets$/, () => wallets],

  ["get", /^\/api\/transactions\/summary$/, () => {
    const totalIncome = sum("INCOME"), totalExpense = sum("EXPENSE");
    return { totalIncome, totalExpense, balance: totalIncome - totalExpense, transactionCount: transactions.length, transactionLimit: -1, limitReached: false };
  }],
  ["get", /^\/api\/transactions\/chart\/daily$/, () => Array.from({ length: 14 }, (_, i) => ({
    date: daysAgo(13 - i), income: i === 2 ? 15_000_000 : i === 10 ? 2_500_000 : 0, expense: 80_000 + ((i * 137_000) % 520_000),
  }))],
  ["get", /^\/api\/transactions\/chart\/monthly$/, () => Array.from({ length: 12 }, (_, i) => {
    const income = 15_000_000 + (i % 3) * 1_200_000, expense = 9_000_000 + ((i * 970_000) % 4_000_000);
    return { month: i + 1, label: `T${i + 1}`, income, expense, balance: income - expense };
  })],
  ["get", /^\/api\/transactions\/chart\/categories$/, ({ params }) => {
    const list = categories.filter((c) => c.type === (params.type ?? "EXPENSE"));
    const total = list.reduce((s, c) => s + (c.currentMonthSpent ?? 0), 0) || 1;
    return list.map((c) => ({ categoryId: c.id, categoryName: c.name, categoryColor: c.color, totalAmount: c.currentMonthSpent ?? 0, transactionCount: 4, percentage: Math.round(((c.currentMonthSpent ?? 0) / total) * 1000) / 10 }));
  }],
  ["get", /^\/api\/transactions$/, ({ params }) => {
    let list = transactions;
    if (params.type) list = list.filter((t) => t.type === params.type);
    if (params.walletId) list = list.filter((t) => t.wallet?.id === params.walletId);
    if (params.categoryId) list = list.filter((t) => t.category?.id === params.categoryId);
    if (params.search) list = list.filter((t) => t.note?.toLowerCase().includes(String(params.search).toLowerCase()));
    return page(list, Number(params.page ?? 0), Number(params.size ?? 20));
  }],
  ["post", /^\/api\/transactions$/, ({ body }) => {
    const t = tx(body.type as "INCOME" | "EXPENSE", Number(body.amount), String(body.note ?? ""), 0, String(body.categoryId ?? ""), String(body.walletId ?? ""));
    t.transactionDate = String(body.transactionDate ?? t.transactionDate);
    transactions.unshift(t);
    return t;
  }],
  ["delete", /^\/api\/transactions\/([\w-]+)$/, ({ match }) => {
    const i = transactions.findIndex((t) => t.id === match[1]);
    if (i >= 0) transactions.splice(i, 1);
    return null;
  }],

  ["get", /^\/api\/ai\/restock-prediction\/([\w-]+)$/, ({ match }) => ({
    itemId: match[1], itemName: byId(household, match[1])?.name ?? "", predictedRunOutDate: daysAhead(5),
    estimatedDaysLeft: 5, explanation: "Dựa trên 3 lần mua gần nhất, trung bình 18 ngày dùng hết.", hasEnoughData: true,
  })],


  ["get", /^\/api\/goals$/, () => sortedGoals()],
  ["post", /^\/api\/goals$/, ({ body }) => {
    const cat = categories.flatMap((c) => [c, ...(c.children ?? [])]).find((c) => c.id === body.categoryId);
    const g: MockGoal = {
      id: `g${Date.now()}`, name: String(body.name || cat?.name || ""), categoryId: String(body.categoryId),
      targetAmount: Number(body.targetAmount), startDate: String(body.startDate || iso(today)),
      deadline: (body.deadline as string) || null, chartType: (body.chartType as MockGoal["chartType"]) ?? "RING",
      pinned: !!body.pinned, sortOrder: goals.length,
    };
    goals.push(g);
    return goalView(g);
  }],
  ["put", /^\/api\/goals\/order$/, ({ body }) => {
    (body.ids as string[]).forEach((id, i) => { const g = goals.find((x) => x.id === id); if (g) g.sortOrder = i; });
    return sortedGoals();
  }],
  ["put", /^\/api\/goals\/([\w-]+)$/, ({ match, body }) => {
    const g = goals.find((x) => x.id === match[1]);
    if (!g) return null;
    Object.assign(g, { ...body, deadline: (body.deadline as string) || null });
    return goalView(g);
  }],
  ["patch", /^\/api\/goals\/([\w-]+)\/pin$/, ({ match, body }) => {
    const g = goals.find((x) => x.id === match[1]);
    if (g) g.pinned = !!body.pinned;
    return g ? goalView(g) : null;
  }],
  ["delete", /^\/api\/goals\/([\w-]+)$/, ({ match }) => {
    const i = goals.findIndex((x) => x.id === match[1]);
    if (i >= 0) goals.splice(i, 1);
    return null;
  }],
];

// ─── Adapter ──────────────────────────────────────────────────────────────────

export const mockAdapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
  const method = (config.method ?? "get").toLowerCase();
  const url = new URL(config.url ?? "", "http://mock");
  const params = { ...Object.fromEntries(url.searchParams), ...(config.params ?? {}) } as Record<string, unknown>;
  const body = typeof config.data === "string" && config.data ? JSON.parse(config.data) : (config.data ?? {});

  await new Promise((r) => setTimeout(r, 150)); // giả lập độ trễ mạng

  for (const [m, re, handler] of routes) {
    const match = url.pathname.match(re);
    if (m === method && match) {
      return { data: handler({ params, body, match }), status: 200, statusText: "OK", headers: {}, config };
    }
  }

  console.warn(`[mock] Chưa giả lập: ${method.toUpperCase()} ${url.pathname}`);
  return { data: method === "get" ? [] : null, status: 200, statusText: "OK", headers: {}, config };
};
