/**
 * Dữ liệu giả cho các tính năng 12/2026 (nhóm đồ dùng, đánh giá, nhắc việc, theo dõi giá,
 * gia đình, thông báo, báo giá trọn đời). Chỉ dùng với `npm run dev:mock`.
 */
import type { HouseholdGroup, HouseholdItemResponse, ReviewResponse } from "@/types/household";
import type { Reminder, ReminderState } from "@/types/reminder";
import type { PriceRecord, PriceWatch } from "@/types/priceTracker";
import type { Family } from "@/types/family";
import type { AppNotification } from "@/types/notification";

type Handler = (ctx: { params: Record<string, unknown>; body: Record<string, unknown>; match: RegExpMatchArray }) => unknown;
export type MockRoute = [string, RegExp, Handler];

const DAY = 86_400_000;
const isoDate = (d: Date) => d.toISOString().slice(0, 10);
const ahead = (n: number) => isoDate(new Date(Date.now() + n * DAY));
const todayIso = () => isoDate(new Date());
const daysBetween = (from: string, to: string) => Math.round((new Date(to).getTime() - new Date(from).getTime()) / DAY);
const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");

export const createFeatureRoutes = (deps: {
  household: HouseholdItemResponse[];
  currentPlan: () => "FREE" | "PLUS" | "PREMIUM";
}): MockRoute[] => {
  const { household, currentPlan } = deps;

  // ── Nhóm đồ dùng ──
  const groups: HouseholdGroup[] = [
    { id: "g-fridge", name: "Tủ lạnh", color: "#3b82f6", sortOrder: 0, itemCount: 0 },
    { id: "g-kitchen", name: "Bếp", color: "#f59e0b", sortOrder: 1, itemCount: 0 },
    { id: "g-bath", name: "Phòng tắm", color: "#ec4899", sortOrder: 2, itemCount: 0 },
  ];
  const groupOf: Record<string, string> = { "h-milk": "g-fridge", "h-rice": "g-kitchen", "h-oil": "g-kitchen", "h-dish": "g-kitchen", "h-sun": "g-bath" };
  const withGroup = (h: HouseholdItemResponse): HouseholdItemResponse => {
    const g = groups.find((x) => x.id === h.groupId);
    return { ...h, groupName: g?.name ?? null, groupColor: g?.color ?? null, addedBy: h.addedBy ?? "Minh", addedByMe: h.addedByMe ?? true };
  };
  household.forEach((h) => { h.groupId = groupOf[h.id] ?? null; });

  // ── Đánh giá ──
  const reviews: Record<string, ReviewResponse[]> = {
    "h-oil": [
      { id: "r1", rating: 4, reviewText: "Chiên không bị khét, mùi nhẹ.", wouldBuyAgain: true, reviewedAt: ahead(-10), updatedAt: null, reviewerName: "Minh", mine: true },
      { id: "r2", rating: 5, reviewText: "Mẹ thích loại này.", wouldBuyAgain: true, reviewedAt: ahead(-8), updatedAt: null, reviewerName: "Lan", mine: false },
    ],
  };
  const myReview = (id: string) => reviews[id]?.find((r) => r.mine) ?? null;
  const view = (h: HouseholdItemResponse) => ({ ...withGroup(h), myReview: myReview(h.id) });

  const ATTN = (h: HouseholdItemResponse) => (h.expired ? 0 : h.expiringSoon ? 1 : h.status === "NEED_RESTOCK" ? 2 : h.status === "IN_USE" ? 3 : 4);
  const searchHousehold = (params: Record<string, unknown>) => {
    let list = [...household];
    if (params.status) list = list.filter((h) => h.status === params.status);
    if (params.groupId === "NONE") list = list.filter((h) => !h.groupId);
    else if (params.groupId) list = list.filter((h) => h.groupId === params.groupId);
    const exp = String(params.expiry ?? "ALL");
    const d = (h: HouseholdItemResponse) => h.daysUntilExpiry;
    if (exp === "EXPIRED") list = list.filter((h) => d(h) !== null && d(h)! < 0 && h.status !== "FINISHED");
    if (exp === "NO_EXPIRY") list = list.filter((h) => d(h) === null);
    if (exp === "D7" || exp === "D30" || exp === "D90") {
      const max = exp === "D7" ? 7 : exp === "D30" ? 30 : 90;
      list = list.filter((h) => d(h) !== null && d(h)! >= 0 && d(h)! <= max && h.status !== "FINISHED");
    }
    if (params.q) {
      const q = norm(String(params.q));
      list = list.filter((h) => norm(`${h.name} ${h.brand ?? ""} ${h.notes ?? ""}`).includes(q));
    }
    const sort = String(params.sort ?? "SMART");
    const byExp = (a: HouseholdItemResponse, b: HouseholdItemResponse) => (d(a) ?? 99_999) - (d(b) ?? 99_999);
    list.sort(
      sort === "NAME" ? (a, b) => a.name.localeCompare(b.name, "vi")
        : sort === "PRICE_DESC" ? (a, b) => (b.price ?? 0) - (a.price ?? 0)
          : sort === "NEWEST" || sort === "PURCHASE_DESC" ? (a, b) => b.createdAt.localeCompare(a.createdAt)
            : sort === "EXPIRY" ? byExp
              : (a, b) => ATTN(a) - ATTN(b) || byExp(a, b),
    );
    const size = Number(params.size ?? 50), p = Number(params.page ?? 0);
    const content = list.slice(p * size, p * size + size).map(view);
    return { content, totalElements: list.length, totalPages: Math.max(1, Math.ceil(list.length / size)), first: p === 0, last: (p + 1) * size >= list.length, empty: content.length === 0 };
  };
  const groupList = () => [...groups].sort((a, b) => a.sortOrder - b.sortOrder)
    .map((g) => ({ ...g, itemCount: household.filter((h) => h.groupId === g.id).length }));

  const daysLeftOf = (expiry: string | null) => (expiry ? daysBetween(todayIso(), expiry) : null);
  const itemFromBody = (body: Record<string, unknown>, base?: HouseholdItemResponse): HouseholdItemResponse => {
    const expiryDate = (body.expiryDate as string) || null;
    const dl = daysLeftOf(expiryDate);
    const notify = Number(body.notifyBeforeDays ?? base?.notifyBeforeDays ?? 7);
    return {
      ...(base ?? { id: uid("h"), aiCategory: null, status: "IN_USE", createdAt: new Date().toISOString() }),
      name: String(body.name), brand: (body.brand as string) || null, category: (body.category as HouseholdItemResponse["category"]) ?? base?.category ?? "OTHER",
      groupId: (body.groupId as string) || null, price: body.price != null ? Number(body.price) : null,
      purchaseDate: (body.purchaseDate as string) || null, expiryDate, quantity: body.quantity != null ? Number(body.quantity) : null,
      unit: (body.unit as string) || null, notifyBeforeDays: notify, notes: (body.notes as string) || null,
      daysUntilExpiry: dl, expiringSoon: dl !== null && dl >= 0 && dl <= notify, expired: dl !== null && dl < 0,
    } as HouseholdItemResponse;
  };

  // ── Nhắc việc ──
  type R = Omit<Reminder, "daysLeft" | "state">;
  const reminders: R[] = [
    { id: "rm-rent", title: "Tiền nhà", kind: "RENT", amount: 5_000_000, dueDate: ahead(3), repeatRule: "MONTHLY", remindBeforeDays: 3, walletId: "w-bank", categoryId: null, shared: true, note: null, active: true, lastPaidAt: null, mine: true, ownerName: "Minh" },
    { id: "rm-card", title: "Thanh toán thẻ tín dụng", kind: "DEBT", amount: 6_200_000, dueDate: ahead(9), repeatRule: "MONTHLY", remindBeforeDays: 5, walletId: "w-card", categoryId: null, shared: false, note: null, active: true, lastPaidAt: null, mine: true, ownerName: "Minh" },
    { id: "rm-power", title: "Tiền điện", kind: "BILL", amount: 820_000, dueDate: ahead(-2), repeatRule: "MONTHLY", remindBeforeDays: 2, walletId: null, categoryId: null, shared: false, note: "EVN HCMC", active: true, lastPaidAt: null, mine: true, ownerName: "Minh" },
    { id: "rm-ins", title: "Bảo hiểm xe", kind: "INSURANCE", amount: 450_000, dueDate: ahead(70), repeatRule: "YEARLY", remindBeforeDays: 7, walletId: null, categoryId: null, shared: false, note: null, active: true, lastPaidAt: null, mine: true, ownerName: "Minh" },
  ];
  const stateOf = (r: R): ReminderState => {
    if (!r.active) return "DONE";
    const dl = daysBetween(todayIso(), r.dueDate);
    return dl < 0 ? "OVERDUE" : dl === 0 ? "DUE_TODAY" : dl <= Math.max(r.remindBeforeDays, 1) ? "DUE_SOON" : "UPCOMING";
  };
  const rView = (r: R): Reminder => ({ ...r, daysLeft: daysBetween(todayIso(), r.dueDate), state: stateOf(r) });
  const advance = (r: R) => {
    const d = new Date(r.dueDate);
    if (r.repeatRule === "NONE") { r.active = false; return; }
    if (r.repeatRule === "WEEKLY") d.setDate(d.getDate() + 7);
    if (r.repeatRule === "MONTHLY") d.setMonth(d.getMonth() + 1);
    if (r.repeatRule === "QUARTERLY") d.setMonth(d.getMonth() + 3);
    if (r.repeatRule === "YEARLY") d.setFullYear(d.getFullYear() + 1);
    r.dueDate = isoDate(d);
  };
  const reminderFromBody = (body: Record<string, unknown>, base?: R): R => ({
    ...(base ?? { id: uid("rm"), active: true, lastPaidAt: null, mine: true, ownerName: "Minh" }),
    title: String(body.title), kind: body.kind as R["kind"], amount: body.amount != null ? Number(body.amount) : null,
    dueDate: String(body.dueDate), repeatRule: body.repeatRule as R["repeatRule"], remindBeforeDays: Number(body.remindBeforeDays ?? 3),
    walletId: (body.walletId as string) || null, categoryId: (body.categoryId as string) || null, shared: !!body.shared, note: (body.note as string) || null,
  });

  // ── Theo dõi giá ──
  type W = Pick<PriceWatch, "id" | "name" | "unit" | "targetPrice" | "notes">;
  const watches: W[] = [
    { id: "pw-omo", name: "Nước giặt OMO Matic 3.6kg", unit: "túi", targetPrice: 170_000, notes: null },
    { id: "pw-milk", name: "Sữa tươi Vinamilk 1L (thùng 12)", unit: "thùng", targetPrice: null, notes: null },
    { id: "pw-sun", name: "Kem chống nắng Anessa 60ml", unit: "tuýp", targetPrice: 400_000, notes: null },
  ];
  const rec = (watchId: string, price: number, store: string, ago: number, source: PriceRecord["source"] = "SCREENSHOT"): PriceRecord =>
    ({ id: uid("pr"), watchId, price, store, url: null, observedAt: ahead(-ago), source, note: null, addedBy: "Minh" });
  const records: PriceRecord[] = [
    rec("pw-omo", 239_000, "Shopee - OMO Official", 80), rec("pw-omo", 199_000, "Lazada", 45), rec("pw-omo", 175_000, "Bách Hóa Xanh", 20, "MANUAL"), rec("pw-omo", 189_000, "Shopee - OMO Official", 2),
    rec("pw-milk", 389_000, "Tiki", 60), rec("pw-milk", 372_000, "WinMart", 30), rec("pw-milk", 365_000, "Shopee", 5),
    rec("pw-sun", 520_000, "Watsons", 70), rec("pw-sun", 455_000, "Shopee Mall", 12),
  ];
  const summarize = (w: W, withRecords = false): PriceWatch => {
    const all = records.filter((r) => r.watchId === w.id).sort((a, b) => b.observedAt.localeCompare(a.observedAt));
    const recent = all.filter((r) => daysBetween(r.observedAt, todayIso()) <= 90);
    const latest = all[0] ?? null;
    const min = recent.reduce<PriceRecord | null>((m, r) => (!m || r.price < m.price ? r : m), null);
    const max = recent.reduce((m, r) => Math.max(m, r.price), 0);
    const avg = recent.length ? Math.round(recent.reduce((s, r) => s + r.price, 0) / recent.length) : null;
    const above = latest && min ? Math.round(((latest.price - min.price) * 1000) / min.price) / 10 : null;
    const verdict = !latest || recent.length < 2 ? "NO_DATA" : above! <= 0 ? "BEST" : above! <= 5 ? "GOOD" : "HIGH";
    return {
      ...w, latestPrice: latest?.price ?? null, latestStore: latest?.store ?? null, latestObservedAt: latest?.observedAt ?? null,
      min90: min?.price ?? null, min90Store: min?.store ?? null, min90At: min?.observedAt ?? null, max90: max || null, avg90: avg,
      count90: recent.length, totalRecords: all.length, verdict, aboveMinPercent: above,
      targetReached: !!(w.targetPrice && latest && latest.price <= w.targetPrice), records: withRecords ? all : undefined,
    };
  };
  const matchWatch = (name: string) => {
    const tokens = new Set(norm(name).split(/\s+/).filter(Boolean));
    let best: W | null = null, score = 0;
    for (const w of watches) {
      const wt = new Set(norm(w.name).split(/\s+/).filter(Boolean));
      const inter = [...tokens].filter((x) => wt.has(x)).length;
      const s = inter / new Set([...tokens, ...wt]).size;
      if (s > score) { score = s; best = w; }
    }
    return score >= 0.5 ? best : null;
  };
  const SAMPLE_SHOTS = [
    { name: "Nước giặt OMO Matic 3.6kg", price: 179_000, store: "Shopee - OMO Official" },
    { name: "Sữa tươi Vinamilk 1L thùng 12", price: 359_000, store: "Lazada" },
    { name: "Dầu gội Clear 630g", price: 165_000, store: "Tiki" },
  ];

  // ── Gia đình ──
  let family: Family | null = null;
  const familyMembers = () => family!.members;

  // ── Thông báo ──
  const notifications: AppNotification[] = [
    { id: "n1", type: "REMINDER_OVERDUE", title: "Tiền điện đã quá hạn", message: "Quá hạn 2 ngày — 820.000 ₫", relatedId: "rm-power", link: "/reminders", isRead: false, createdAt: new Date(Date.now() - 50 * 60_000).toISOString() },
    { id: "n2", type: "ITEM_EXPIRING", title: "Sữa tươi sắp hết hạn", message: "Còn 2 ngày (Vinamilk)", relatedId: "h-milk", link: "/household/h-milk", isRead: false, createdAt: new Date(Date.now() - 5 * 3_600_000).toISOString() },
    { id: "n3", type: "REMINDER_DUE", title: "Sắp đến hạn tiền nhà", message: "Còn 3 ngày — 5.000.000 ₫", relatedId: "rm-rent", link: "/reminders", isRead: true, createdAt: new Date(Date.now() - 26 * 3_600_000).toISOString() },
    { id: "n4", type: "ITEM_RESTOCK", title: "Lan đánh dấu cần mua: Nước rửa chén", message: "Sunlight — cần mua thêm", relatedId: "h-dish", link: "/household/h-dish", isRead: true, createdAt: new Date(Date.now() - 3 * DAY).toISOString() },
  ];

  let aiUsed = 4;
  const aiLimit = () => (currentPlan() === "PREMIUM" ? 300 : currentPlan() === "PLUS" ? 30 : 0);

  return [
    // ── Household (đặt trước route /api/household/:id) ──
    ["get", /^\/api\/household\/analytics\/summary$/, () => {
      // Món thật của tháng này + số mẫu cố định cho 6 tháng để biểu đồ có hình dạng
      const monthKey = (offset: number) => {
        const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - offset);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      };
      const sample: Record<string, number[]> = {
        "g-fridge": [320_000, 380_000, 420_000, 350_000, 460_000, 400_000],
        "g-kitchen": [410_000, 520_000, 610_000, 480_000, 700_000, 560_000],
        "g-bath": [165_000, 260_000, 0, 310_000, 240_000, 455_000],
        none: [0, 90_000, 150_000, 0, 120_000, 60_000],
      };
      type Row = { month: string; groupId: string | null; groupName: string | null; groupColor: string | null; totalSpent: number; itemCount: number };
      const rows = new Map<string, Row>();
      const add = (month: string, groupId: string | null, amount: number, count: number) => {
        if (amount <= 0) return;
        const g = groups.find((x) => x.id === groupId);
        const key = `${month}|${g ? g.id : "none"}`;
        const r = rows.get(key) ?? { month, groupId: g?.id ?? null, groupName: g?.name ?? null, groupColor: g?.color ?? null, totalSpent: 0, itemCount: 0 };
        r.totalSpent += amount; r.itemCount += count;
        rows.set(key, r);
      };
      const current = monthKey(0);
      household.filter((h) => h.price && h.purchaseDate?.startsWith(current)).forEach((h) => add(current, h.groupId ?? null, Number(h.price), 1));
      Object.entries(sample).forEach(([gid, amounts]) =>
        amounts.forEach((amount, offset) => add(monthKey(offset), gid === "none" ? null : gid, amount, 2)));
      const breakdown = [...rows.values()].sort((a, b) => a.month.localeCompare(b.month));
      const sumOf = (m: string) => breakdown.filter((r) => r.month === m).reduce((a, r) => a + r.totalSpent, 0);
      const cur = sumOf(current), prev = sumOf(monthKey(1));
      return { currentMonthTotal: cur, previousMonthTotal: prev, percentageChange: prev > 0 ? Math.round(((cur - prev) / prev) * 1000) / 10 : null, breakdown };
    }],
    ["get", /^\/api\/household\/groups$/, () => groupList()],
    ["post", /^\/api\/household\/groups$/, ({ body }) => {
      const g = { id: uid("g"), name: String(body.name), color: String(body.color ?? "#6b7280"), sortOrder: groups.length, itemCount: 0 };
      groups.push(g); return g;
    }],
    ["put", /^\/api\/household\/groups\/order$/, ({ body }) => {
      (body.ids as string[]).forEach((id, i) => { const g = groups.find((x) => x.id === id); if (g) g.sortOrder = i; });
      return groupList();
    }],
    ["put", /^\/api\/household\/groups\/([\w-]+)$/, ({ match, body }) => {
      const g = groups.find((x) => x.id === match[1]); if (g) Object.assign(g, { name: body.name, color: body.color }); return g;
    }],
    ["delete", /^\/api\/household\/groups\/([\w-]+)$/, ({ match }) => {
      const i = groups.findIndex((x) => x.id === match[1]);
      if (i >= 0) groups.splice(i, 1);
      household.forEach((h) => { if (h.groupId === match[1]) h.groupId = null; });
      return null;
    }],
    ["get", /^\/api\/household\/top-rated$/, () => Object.entries(reviews).map(([itemId, rs]) => {
      const h = household.find((x) => x.id === itemId);
      return { itemId, name: h?.name ?? "", brand: h?.brand ?? null, category: h?.category ?? "OTHER", avgRating: rs.reduce((s, r) => s + r.rating, 0) / rs.length, reviewCount: rs.length, wouldBuyPct: 100 };
    }).sort((a, b) => b.avgRating - a.avgRating)],
    ["get", /^\/api\/household\/([\w-]+)\/reviews$/, ({ match }) => reviews[match[1]] ?? []],
    ["put", /^\/api\/household\/([\w-]+)\/review$/, ({ match, body }) => {
      const list = (reviews[match[1]] ??= []);
      const existing = list.find((r) => r.mine);
      const now = new Date().toISOString();
      if (existing) { Object.assign(existing, { rating: body.rating, reviewText: body.reviewText ?? null, wouldBuyAgain: body.wouldBuyAgain ?? null, updatedAt: now }); return existing; }
      const r: ReviewResponse = { id: uid("r"), rating: Number(body.rating), reviewText: (body.reviewText as string) ?? null, wouldBuyAgain: (body.wouldBuyAgain as boolean) ?? null, reviewedAt: now, updatedAt: null, reviewerName: "Minh", mine: true };
      list.push(r); return r;
    }],
    ["delete", /^\/api\/household\/([\w-]+)\/review$/, ({ match }) => { reviews[match[1]] = (reviews[match[1]] ?? []).filter((r) => !r.mine); return null; }],
    ["patch", /^\/api\/household\/([\w-]+)\/status$/, ({ match, params }) => {
      const h = household.find((x) => x.id === match[1]); if (h) h.status = params.status as HouseholdItemResponse["status"]; return h ? view(h) : null;
    }],
    ["put", /^\/api\/household\/([\w-]+)$/, ({ match, body }) => {
      const i = household.findIndex((x) => x.id === match[1]); if (i < 0) return null;
      household[i] = itemFromBody(body, household[i]); return view(household[i]);
    }],
    ["delete", /^\/api\/household\/([\w-]+)$/, ({ match }) => { const i = household.findIndex((x) => x.id === match[1]); if (i >= 0) household.splice(i, 1); return null; }],
    ["post", /^\/api\/household$/, ({ body }) => { const h = itemFromBody(body); household.unshift(h); return view(h); }],
    ["get", /^\/api\/household$/, ({ params }) => searchHousehold(params)],
    ["get", /^\/api\/household\/(?!analytics|top-rated)([\w-]+)$/, ({ match }) => { const h = household.find((x) => x.id === match[1]); return h ? view(h) : null; }],

    // ── Nhắc việc ──
    ["get", /^\/api\/reminders\/summary$/, () => {
      const act = reminders.filter((r) => r.active).map(rView).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      return {
        overdue: act.filter((r) => r.daysLeft < 0).length,
        dueIn7Days: act.filter((r) => r.daysLeft >= 0 && r.daysLeft <= 7).length,
        amountDueNext30Days: act.filter((r) => r.daysLeft <= 30).reduce((s, r) => s + (r.amount ?? 0), 0),
        next: act[0] ?? null,
      };
    }],
    ["get", /^\/api\/reminders$/, ({ params }) => reminders.filter((r) => String(params.includeDone) === "true" || r.active)
      .map(rView).sort((a, b) => Number(b.active) - Number(a.active) || a.dueDate.localeCompare(b.dueDate))],
    ["post", /^\/api\/reminders$/, ({ body }) => { const r = reminderFromBody(body); reminders.push(r); return rView(r); }],
    ["post", /^\/api\/reminders\/([\w-]+)\/pay$/, ({ match }) => { const r = reminders.find((x) => x.id === match[1]); if (r) { r.lastPaidAt = new Date().toISOString(); advance(r); } return r ? rView(r) : null; }],
    ["post", /^\/api\/reminders\/([\w-]+)\/skip$/, ({ match }) => { const r = reminders.find((x) => x.id === match[1]); if (r) advance(r); return r ? rView(r) : null; }],
    ["put", /^\/api\/reminders\/([\w-]+)$/, ({ match, body }) => { const i = reminders.findIndex((x) => x.id === match[1]); if (i < 0) return null; reminders[i] = reminderFromBody(body, reminders[i]); return rView(reminders[i]); }],
    ["delete", /^\/api\/reminders\/([\w-]+)$/, ({ match }) => { const i = reminders.findIndex((x) => x.id === match[1]); if (i >= 0) reminders.splice(i, 1); return null; }],

    // ── Theo dõi giá ──
    ["post", /^\/api\/price-tracker\/scan$/, ({ body }) => {
      const images = (body.images as unknown[]) ?? [];
      aiUsed += images.length;
      return {
        aiUnitsUsed: images.length,
        results: images.map((_, i) => {
          if (i === 3) return { index: i, success: false, name: null, price: null, originalPrice: null, store: null, url: null, observedAt: null, matchedWatchId: null, matchedWatchName: null, errorMessage: "Ảnh không có giá sản phẩm" };
          const s = SAMPLE_SHOTS[i % SAMPLE_SHOTS.length];
          const m = matchWatch(s.name);
          return { index: i, success: true, name: s.name, price: s.price, originalPrice: null, store: s.store, url: null, observedAt: todayIso(), matchedWatchId: m?.id ?? null, matchedWatchName: m?.name ?? null, errorMessage: null };
        }),
      };
    }],
    ["post", /^\/api\/price-tracker\/records$/, ({ body }) => {
      const touched = new Set<string>();
      for (const r of body.records as Record<string, unknown>[]) {
        let watchId = r.watchId as string | undefined;
        if (!watchId) {
          const name = String(r.newWatchName);
          const same = watches.find((w) => norm(w.name) === norm(name));
          watchId = same?.id ?? uid("pw");
          if (!same) watches.push({ id: watchId, name, unit: null, targetPrice: null, notes: null });
        }
        records.push({ id: uid("pr"), watchId, price: Number(r.price), store: (r.store as string) ?? null, url: (r.url as string) ?? null, observedAt: (r.observedAt as string) || todayIso(), source: (r.source as PriceRecord["source"]) ?? "MANUAL", note: null, addedBy: "Minh" });
        touched.add(watchId);
      }
      return watches.filter((w) => touched.has(w.id)).map((w) => summarize(w));
    }],
    ["delete", /^\/api\/price-tracker\/records\/([\w-]+)$/, ({ match }) => { const i = records.findIndex((r) => r.id === match[1]); if (i >= 0) records.splice(i, 1); return null; }],
    ["get", /^\/api\/price-tracker\/([\w-]+)\/check$/, ({ match, params }) => {
      const w = watches.find((x) => x.id === match[1]); if (!w) return null;
      const s = summarize(w); const price = Number(params.price);
      const above = s.min90 ? Math.round(((price - s.min90) * 1000) / s.min90) / 10 : null;
      const verdict = s.min90 == null ? "NO_DATA" : above! <= 0 ? "BEST" : above! <= 5 ? "GOOD" : "HIGH";
      const fmt = (n: number) => n.toLocaleString("vi-VN") + " ₫";
      const message = verdict === "NO_DATA" ? "Chưa có dữ liệu 90 ngày để so sánh."
        : verdict === "BEST" ? `Rẻ nhất 3 tháng qua (đáy cũ ${fmt(s.min90!)}). Mua được!`
          : verdict === "GOOD" ? `Gần mức rẻ nhất (${fmt(s.min90!)} ở ${s.min90Store}), chênh ${above}%.`
            : `Cao hơn mức rẻ nhất ${above}% — từng có giá ${fmt(s.min90!)} ở ${s.min90Store}.`;
      return { price, min90: s.min90, min90Store: s.min90Store, avg90: s.avg90, verdict, aboveMinPercent: above, message };
    }],
    ["get", /^\/api\/price-tracker\/([\w-]+)$/, ({ match }) => { const w = watches.find((x) => x.id === match[1]); return w ? summarize(w, true) : null; }],
    ["put", /^\/api\/price-tracker\/([\w-]+)$/, ({ match, body }) => { const w = watches.find((x) => x.id === match[1]); if (w) Object.assign(w, { name: body.name, unit: body.unit ?? null, targetPrice: body.targetPrice ?? null, notes: body.notes ?? null }); return w ? summarize(w) : null; }],
    ["delete", /^\/api\/price-tracker\/([\w-]+)$/, ({ match }) => { const i = watches.findIndex((x) => x.id === match[1]); if (i >= 0) watches.splice(i, 1); return null; }],
    ["post", /^\/api\/price-tracker$/, ({ body }) => { const w = { id: uid("pw"), name: String(body.name), unit: (body.unit as string) ?? null, targetPrice: (body.targetPrice as number) ?? null, notes: null }; watches.push(w); return summarize(w); }],
    ["get", /^\/api\/price-tracker$/, () => watches.map((w) => summarize(w)).sort((a, b) => (b.latestObservedAt ?? "").localeCompare(a.latestObservedAt ?? ""))],

    // ── Gia đình ──
    ["get", /^\/api\/family$/, () => family ?? ""],
    ["post", /^\/api\/family$/, ({ body }) => {
      family = {
        id: "fam-1", name: String(body.name), inviteCode: "K7MP4QX2RA", myRole: "OWNER", maxMembers: 5, ownerPremiumActive: true,
        members: [
          { userId: "u-me", displayName: "Minh Nguyễn", email: "demo@example.com", role: "OWNER", joinedAt: new Date().toISOString(), me: true },
          { userId: "u-lan", displayName: "Lan Trần", email: "lan@example.com", role: "MEMBER", joinedAt: new Date().toISOString(), me: false },
        ],
      };
      return family;
    }],
    ["patch", /^\/api\/family$/, ({ body }) => { if (family) family.name = String(body.name); return family; }],
    ["post", /^\/api\/family\/join$/, () => {
      family = {
        id: "fam-2", name: "Nhà Lan", inviteCode: null, myRole: "MEMBER", maxMembers: 5, ownerPremiumActive: true,
        members: [
          { userId: "u-lan", displayName: "Lan Trần", email: "lan@example.com", role: "OWNER", joinedAt: ahead(-30), me: false },
          { userId: "u-me", displayName: "Minh Nguyễn", email: "demo@example.com", role: "MEMBER", joinedAt: new Date().toISOString(), me: true },
        ],
      };
      return family;
    }],
    ["post", /^\/api\/family\/invite-code$/, () => { if (family) family.inviteCode = Math.random().toString(36).slice(2, 12).toUpperCase(); return family; }],
    ["delete", /^\/api\/family\/members\/([\w-]+)$/, ({ match }) => { if (family) family.members = familyMembers().filter((m) => m.userId !== match[1]); return family; }],
    ["post", /^\/api\/family\/leave$/, () => { family = null; return null; }],
    ["delete", /^\/api\/family$/, () => { family = null; return null; }],

    // ── Thông báo ──
    ["get", /^\/api\/notifications\/unread-count$/, () => ({ count: notifications.filter((n) => !n.isRead).length })],
    ["get", /^\/api\/notifications$/, ({ params }) => {
      const list = String(params.unreadOnly) === "true" ? notifications.filter((n) => !n.isRead) : notifications;
      const size = Number(params.size ?? 20);
      return { content: list.slice(0, size), totalElements: list.length, last: list.length <= size, unreadCount: notifications.filter((n) => !n.isRead).length };
    }],
    ["patch", /^\/api\/notifications\/read-all$/, () => { notifications.forEach((n) => { n.isRead = true; }); return null; }],
    ["patch", /^\/api\/notifications\/([\w-]+)\/read$/, ({ match }) => { const n = notifications.find((x) => x.id === match[1]); if (n) n.isRead = true; return null; }],
    ["delete", /^\/api\/notifications\/read$/, () => { for (let i = notifications.length - 1; i >= 0; i--) if (notifications[i].isRead) notifications.splice(i, 1); return null; }],
    ["delete", /^\/api\/notifications\/([\w-]+)$/, ({ match }) => { const i = notifications.findIndex((x) => x.id === match[1]); if (i >= 0) notifications.splice(i, 1); return null; }],

    // ── Gói trọn đời ──
    ["get", /^\/api\/payments\/quotes$/, () => {
      const plan = currentPlan();
      return [
        { planId: "PLUS", priceVnd: 399_000, fullPriceVnd: 399_000, purchaseType: plan === "FREE" ? "NEW" : "OWNED", alreadyOwned: plan !== "FREE", billingCycle: "LIFETIME" },
        { planId: "PREMIUM", priceVnd: plan === "PLUS" ? 400_000 : 799_000, fullPriceVnd: 799_000, purchaseType: plan === "PREMIUM" ? "OWNED" : plan === "PLUS" ? "UPGRADE" : "NEW", alreadyOwned: plan === "PREMIUM", billingCycle: "LIFETIME" },
      ];
    }],
    ["get", /^\/api\/ai\/usage$/, () => ({ period: todayIso().slice(0, 7), used: aiUsed, limit: aiLimit() })],
    ["post", /^\/api\/ai\/classify-item$/, ({ body }) => {
      const n = norm(String(body.name ?? ""));
      const category = /sua|thit|rau|gao|dau an|trung/.test(n) ? "FOOD" : /kem|serum|son|sua rua mat/.test(n) ? "SKINCARE" : /giat|rua chen|lau/.test(n) ? "HOUSECARE" : "OTHER";
      aiUsed += 1;
      return { success: true, category, subcategory: null };
    }],
  ];
};
