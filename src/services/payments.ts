import { authDb } from "@/services/userAuth";

/**
 * Online payments through Cashfree. All money logic runs in the Supabase
 * Edge Function "cashfree-payments"; the browser only sends the plan id and
 * buyer details, then opens Cashfree's own secure checkout.
 */

export type PlanId = "starter" | "standard" | "sponsored";
export type OrderStatus = "created" | "active" | "paid" | "failed" | "expired" | "cancelled";
export type Fulfillment = "new" | "in_progress" | "done" | "refunded";

export interface CheckoutInput {
  plan: PlanId;
  name: string;
  email: string;
  phone: string;
  company: string;
  jobLink: string;
  details: string;
}

async function callPayments<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await authDb().functions.invoke("cashfree-payments", { body });
  if (error) {
    let message = "Payment could not start. Please try again.";
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === "function") {
      const payload = (await ctx.json().catch(() => null)) as { error?: string } | null;
      if (payload?.error) message = payload.error;
    }
    throw new Error(message);
  }
  return data as T;
}

interface CashfreeInstance {
  checkout: (opts: { paymentSessionId: string; redirectTarget?: string }) => Promise<unknown>;
}
declare global {
  interface Window {
    Cashfree?: (opts: { mode: "sandbox" | "production" }) => CashfreeInstance;
  }
}

let sdkPromise: Promise<void> | null = null;
/** Loads Cashfree's checkout script only when someone actually pays. */
function loadCashfreeSdk(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("No browser"));
  if (window.Cashfree) return Promise.resolve();
  sdkPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      sdkPromise = null;
      reject(new Error("Could not load the payment page. Check your internet and try again."));
    };
    document.head.appendChild(s);
  });
  return sdkPromise;
}

/** Warm up the checkout script while the buyer fills the form. */
export const preloadCheckout = () => {
  loadCashfreeSdk().catch(() => undefined);
};

/** Creates the order and sends the buyer to Cashfree's checkout page. */
export async function startCheckout(input: CheckoutInput): Promise<void> {
  const [order] = await Promise.all([
    callPayments<{ orderId: string; paymentSessionId: string; mode: "sandbox" | "production" }>({
      action: "create",
      ...input,
    }),
    loadCashfreeSdk(),
  ]);
  if (!window.Cashfree) throw new Error("Could not load the payment page. Please try again.");
  const cashfree = window.Cashfree({ mode: order.mode });
  await cashfree.checkout({ paymentSessionId: order.paymentSessionId, redirectTarget: "_self" });
}

export interface OrderStatusResult {
  orderId: string;
  status: OrderStatus;
  plan_name: string;
  amount: number;
}

/** Asks the function (which asks Cashfree) for the real status of an order. */
export const getOrderStatus = (orderId: string) =>
  callPayments<OrderStatusResult>({ action: "status", orderId });

// ---------- Admin ----------

export interface AdminOrder {
  id: string;
  order_id: string;
  environment: "sandbox" | "production";
  plan_id: PlanId;
  plan_name: string;
  amount: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  company_name: string;
  job_link: string;
  details: string;
  status: OrderStatus;
  cf_payment_id: string | null;
  payment_method: string | null;
  paid_at: string | null;
  fulfillment: Fulfillment;
  admin_note: string;
  created_at: string;
}

const ORDER_COLUMNS =
  "id, order_id, environment, plan_id, plan_name, amount, customer_name, customer_email, customer_phone, company_name, job_link, details, status, cf_payment_id, payment_method, paid_at, fulfillment, admin_note, created_at";

export async function listAdminOrders(): Promise<AdminOrder[]> {
  const { data, error } = await authDb()
    .from("payment_orders")
    .select(ORDER_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) {
    throw new Error(
      error.code === "42P01" || error.code === "PGRST205" || /payment_orders/.test(error.message)
        ? "missing-table"
        : error.message,
    );
  }
  return (data ?? []).map((r) => ({ ...r, amount: Number(r.amount) })) as AdminOrder[];
}

export async function updateAdminOrder(
  id: string,
  patch: Partial<Pick<AdminOrder, "fulfillment" | "admin_note">>,
): Promise<void> {
  const { error } = await authDb()
    .from("payment_orders")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
}
