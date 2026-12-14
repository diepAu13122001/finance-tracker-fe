import { api } from "@/lib/api";

export interface CreatePaymentRequest {
  planId: "PLUS" | "PREMIUM";
}

export interface PaymentLinkResponse {
  checkoutUrl: string;
  qrCode: string;
  orderCode: string;
}

/** Báo giá từng gói cho người đang đăng nhập (mua mới / nâng cấp / đã sở hữu) */
export interface PlanQuote {
  planId: "PLUS" | "PREMIUM";
  priceVnd: number;
  fullPriceVnd: number;
  purchaseType: "NEW" | "UPGRADE" | "OWNED";
  alreadyOwned: boolean;
  billingCycle: string | null;
}

export const paymentService = {
  getQuotes: async (): Promise<PlanQuote[]> => {
    const { data } = await api.get<PlanQuote[]>("/api/payments/quotes");
    return data;
  },

  // Gọi backend tạo PayOS link → backend trả về checkoutUrl
  createPaymentLink: async (
    planId: "PLUS" | "PREMIUM",
  ): Promise<PaymentLinkResponse> => {
    const { data } = await api.post<PaymentLinkResponse>(
      "/api/payments/create-link",
      { planId },
    );
    return data;
  },
};

/** Chỉ dùng khi backend chạy local với PAYMENT_SIMULATE=true. */
export const simulatedPaymentService = {
  confirm: async (orderCode: string): Promise<void> => {
    await api.post(`/api/payments/simulate/${encodeURIComponent(orderCode)}/confirm`);
  },
  cancel: async (orderCode: string): Promise<void> => {
    await api.post(`/api/payments/simulate/${encodeURIComponent(orderCode)}/cancel`);
  },
};
