// JobsScope - Supabase Edge Function "cashfree-payments"
//
// One function for the whole payment flow (money goes to DevgronixTech's
// Cashfree account):
//   POST {action:"create", plan, name, email, phone, company, jobLink, details}
//        -> saves the order, creates it at Cashfree, returns payment_session_id
//   POST {action:"status", orderId}
//        -> asks Cashfree for the real status, updates the order, returns status
//   POST from Cashfree (webhook, has x-webhook-signature header)
//        -> checks the signature, then re-reads the order from Cashfree
//
// Prices live HERE (the browser only sends the plan id), so nobody can pay ₹1.
// Keep them the same as src/config/monetization.ts.
//
// Edge Function secrets (Supabase -> Edge Functions -> Secrets), never in code/chat:
//   CASHFREE_CLIENT_ID      - Cashfree App ID
//   CASHFREE_CLIENT_SECRET  - Cashfree Secret Key
//   CASHFREE_ENV            - "sandbox" (test, default) or "production" (real money)
//
// Deploy with "Verify JWT" OFF: buyers are not signed in, and Cashfree's
// webhook has no Supabase token. Every request is checked inside this code.

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const CLIENT_ID = Deno.env.get("CASHFREE_CLIENT_ID") ?? "";
const CLIENT_SECRET = Deno.env.get("CASHFREE_CLIENT_SECRET") ?? "";
const ENV =
  (Deno.env.get("CASHFREE_ENV") ?? "sandbox").trim().toLowerCase() === "production"
    ? "production"
    : "sandbox";

const CF_BASE =
  ENV === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg";
const CF_VERSION = "2025-01-01";
const SITE = "https://jobsscope.in";

const PLANS: Record<string, { name: string; amount: number }> = {
  starter: { name: "Featured Job - Starter (7 days)", amount: 99 },
  standard: { name: "Featured Job - Standard (30 days)", amount: 199 },
  sponsored: { name: "Sponsored channel post", amount: 99 },
};

const MAX_ORDERS_PER_HOUR = 5;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-webhook-signature, x-webhook-timestamp",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

const db = () => createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

const clean = (v: unknown, max: number) =>
  typeof v === "string"
    ? v
        .replace(/[\u0000-\u001f\u007f]/g, " ")
        .trim()
        .slice(0, max)
    : "";

function newOrderId(): string {
  const d = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  return `JS${d}${rand}`.toUpperCase();
}

async function cf(path: string, init: RequestInit = {}) {
  const res = await fetch(`${CF_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-api-version": CF_VERSION,
      "x-client-id": CLIENT_ID,
      "x-client-secret": CLIENT_SECRET,
      ...(init.headers ?? {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body: body as Record<string, unknown> };
}

type Status = "created" | "active" | "paid" | "failed" | "expired" | "cancelled";

/** Reads the real status from Cashfree and saves it. Returns the saved status. */
async function syncOrder(
  orderId: string,
): Promise<{ status: Status; plan_name: string; amount: number } | null> {
  const supa = db();
  const { data: row } = await supa
    .from("payment_orders")
    .select("order_id, status, plan_name, amount, environment")
    .eq("order_id", orderId)
    .maybeSingle();
  if (!row) return null;
  if (row.status === "paid" || row.environment !== ENV) {
    return { status: row.status as Status, plan_name: row.plan_name, amount: Number(row.amount) };
  }

  const order = await cf(`/orders/${encodeURIComponent(orderId)}`);
  if (!order.ok)
    return { status: row.status as Status, plan_name: row.plan_name, amount: Number(row.amount) };

  const cfStatus = String(order.body.order_status ?? "");
  let status: Status = "active";
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (cfStatus === "PAID") {
    // Double-check the amount and find the successful payment.
    if (Number(order.body.order_amount) !== Number(row.amount)) {
      status = "failed";
    } else {
      status = "paid";
      const pays = await cf(`/orders/${encodeURIComponent(orderId)}/payments`);
      const list = Array.isArray(pays.body) ? (pays.body as Record<string, unknown>[]) : [];
      const ok = list.find((p) => p.payment_status === "SUCCESS");
      update.cf_payment_id = ok ? String(ok.cf_payment_id ?? "") : null;
      update.payment_method = ok ? String(ok.payment_group ?? "") : null;
      update.paid_at = ok?.payment_completion_time
        ? String(ok.payment_completion_time)
        : new Date().toISOString();
    }
  } else if (cfStatus === "EXPIRED") {
    status = "expired";
  } else if (cfStatus === "TERMINATED" || cfStatus === "TERMINATION_REQUESTED") {
    status = "cancelled";
  } else {
    // Still ACTIVE: see if the last attempt failed, so the buyer gets a clear message.
    const pays = await cf(`/orders/${encodeURIComponent(orderId)}/payments`);
    const list = Array.isArray(pays.body) ? (pays.body as Record<string, unknown>[]) : [];
    if (
      list.length &&
      list.every((p) => p.payment_status === "FAILED" || p.payment_status === "USER_DROPPED")
    ) {
      status = "failed";
    }
  }

  update.status = status;
  await supa.from("payment_orders").update(update).eq("order_id", orderId).neq("status", "paid");
  return { status, plan_name: row.plan_name, amount: Number(row.amount) };
}

async function hmacBase64(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function handleWebhook(req: Request, raw: string) {
  const signature = req.headers.get("x-webhook-signature") ?? "";
  const timestamp = req.headers.get("x-webhook-timestamp") ?? "";
  const expected = await hmacBase64(CLIENT_SECRET, timestamp + raw);
  if (!signature || !timestamp || !safeEqual(signature, expected))
    return json({ error: "Bad signature" }, 401);

  let orderId = "";
  try {
    const payload = JSON.parse(raw) as { data?: { order?: { order_id?: string } } };
    orderId = clean(payload?.data?.order?.order_id, 50);
  } catch {
    return json({ error: "Bad body" }, 400);
  }
  // Never trust the webhook body for the status: re-read it from Cashfree.
  if (orderId) await syncOrder(orderId);
  return json({ ok: true });
}

async function handleCreate(input: Record<string, unknown>) {
  const planId = clean(input.plan, 20);
  const plan = PLANS[planId];
  if (!plan) return json({ error: "Please pick a valid plan." }, 400);

  const name = clean(input.name, 80);
  const email = clean(input.email, 120).toLowerCase();
  const phone = clean(input.phone, 20)
    .replace(/\D/g, "")
    .replace(/^(91|0)(?=\d{10}$)/, "");
  const company = clean(input.company, 120);
  const jobLink = clean(input.jobLink, 500);
  const details = clean(input.details, 1000);

  if (name.length < 2) return json({ error: "Please enter your name." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
    return json({ error: "Please enter a valid email." }, 400);
  if (!/^[6-9]\d{9}$/.test(phone))
    return json({ error: "Please enter a valid 10-digit Indian mobile number." }, 400);
  if (company.length < 2)
    return json({ error: "Please enter the company or organisation name." }, 400);
  if (planId !== "sponsored") {
    if (!/^https:\/\/[^\s]+\.[^\s]+/.test(jobLink)) {
      return json(
        {
          error:
            "Please paste the job link from your official careers page (starting with https://).",
        },
        400,
      );
    }
  } else if (details.length < 10) {
    return json({ error: "Please tell us briefly what the post should say." }, 400);
  }

  const supa = db();
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await supa
    .from("payment_orders")
    .select("id", { count: "exact", head: true })
    .eq("customer_phone", phone)
    .gte("created_at", since);
  if ((count ?? 0) >= MAX_ORDERS_PER_HOUR) {
    return json({ error: "Too many attempts. Please try again in an hour or email us." }, 429);
  }

  const orderId = newOrderId();
  const { error: insertError } = await supa.from("payment_orders").insert({
    order_id: orderId,
    environment: ENV,
    plan_id: planId,
    plan_name: plan.name,
    amount: plan.amount,
    customer_name: name,
    customer_email: email,
    customer_phone: phone,
    company_name: company,
    job_link: jobLink,
    details,
  });
  if (insertError) {
    console.error("insert failed", insertError.message);
    return json({ error: "Could not start the payment. Please try again." }, 500);
  }

  const created = await cf("/orders", {
    method: "POST",
    body: JSON.stringify({
      order_id: orderId,
      order_amount: plan.amount,
      order_currency: "INR",
      order_note: plan.name,
      customer_details: {
        customer_id: `c_${phone}`,
        customer_name: name,
        customer_email: email,
        customer_phone: phone,
      },
      order_meta: {
        return_url: `${SITE}/payment-status?order_id=${orderId}`,
        notify_url: `${SUPABASE_URL}/functions/v1/cashfree-payments`,
      },
      order_tags: { plan: planId, product: "JobsScope" },
    }),
  });

  const session = created.ok ? String(created.body.payment_session_id ?? "") : "";
  if (!session) {
    console.error("cashfree create failed", created.status, JSON.stringify(created.body));
    await supa
      .from("payment_orders")
      .update({ status: "failed", updated_at: new Date().toISOString() })
      .eq("order_id", orderId);
    return json(
      { error: "The payment gateway did not respond. Please try again in a minute." },
      502,
    );
  }

  await supa
    .from("payment_orders")
    .update({
      status: "active",
      cf_order_id: String(created.body.cf_order_id ?? ""),
      updated_at: new Date().toISOString(),
    })
    .eq("order_id", orderId);

  return json({ orderId, paymentSessionId: session, mode: ENV });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);
  if (!SUPABASE_URL || !SERVICE_KEY) return json({ error: "Function is not configured" }, 500);
  if (!CLIENT_ID || !CLIENT_SECRET) {
    return json(
      { error: "Online payment is not switched on yet. Please email us to book a plan." },
      503,
    );
  }

  const raw = await req.text();
  if (raw.length > 20000) return json({ error: "Too large" }, 413);
  if (req.headers.get("x-webhook-signature")) return handleWebhook(req, raw);

  let input: Record<string, unknown> = {};
  try {
    input = JSON.parse(raw || "{}");
  } catch {
    return json({ error: "Bad request" }, 400);
  }

  if (input.action === "create") return handleCreate(input);

  if (input.action === "status") {
    const orderId = clean(input.orderId, 50);
    if (!/^[A-Z0-9_-]{6,50}$/.test(orderId)) return json({ error: "Invalid order" }, 400);
    const result = await syncOrder(orderId);
    if (!result) return json({ error: "Order not found" }, 404);
    return json({ orderId, ...result });
  }

  return json({ error: "Unknown action" }, 400);
});
