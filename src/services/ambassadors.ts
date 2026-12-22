import { authDb } from "@/services/userAuth";

export interface AmbassadorApplication {
  full_name: string;
  email: string;
  phone: string;
  college: string;
  city: string;
  course?: string;
  grad_year?: string;
  linkedin?: string;
  motivation?: string;
}

export interface ApplyResult {
  code: string;
  status: "pending" | "approved" | "rejected";
  existing: boolean;
}

export interface AmbassadorStats {
  code: string;
  first_name: string;
  college: string;
  status: "pending" | "approved" | "rejected";
  visitors_total: number;
  visitors_month: number;
  applies_total: number;
  applies_month: number;
}

export interface LeaderboardRow {
  first_name: string;
  college: string;
  visitors: number;
}

export interface AdminAmbassador extends AmbassadorApplication {
  id: string;
  created_at: string;
  code: string;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  visitors: number;
  applies: number;
}

const friendly = (msg: string) =>
  /function|schema cache|does not exist/i.test(msg)
    ? "The ambassador programme is being set up. Please try again a little later."
    : msg;

export async function applyAsAmbassador(a: AmbassadorApplication): Promise<ApplyResult> {
  const { data, error } = await authDb().rpc("apply_campus_ambassador", {
    p_full_name: a.full_name,
    p_email: a.email,
    p_phone: a.phone,
    p_college: a.college,
    p_city: a.city,
    p_course: a.course || null,
    p_grad_year: a.grad_year || null,
    p_linkedin: a.linkedin || null,
    p_motivation: a.motivation || null,
  });
  if (error) throw new Error(friendly(error.message));
  return data as ApplyResult;
}

export async function fetchAmbassadorStats(code: string): Promise<AmbassadorStats | null> {
  const { data, error } = await authDb().rpc("ambassador_stats", { p_code: code });
  if (error) throw new Error(friendly(error.message));
  return (data as AmbassadorStats | null) ?? null;
}

export async function fetchLeaderboard(days = 0): Promise<LeaderboardRow[]> {
  const { data, error } = await authDb().rpc("ambassador_leaderboard", { p_days: days });
  if (error) throw new Error(friendly(error.message));
  return (data as LeaderboardRow[]) ?? [];
}

export async function fetchAdminAmbassadors(days: number): Promise<AdminAmbassador[]> {
  const { data, error } = await authDb().rpc("ambassador_admin_list", { p_days: days });
  if (error) throw new Error(error.message);
  return (data as AdminAmbassador[]) ?? [];
}

export async function updateAmbassador(
  id: string,
  patch: Partial<Pick<AdminAmbassador, "status" | "admin_note">>,
) {
  const { error } = await authDb().from("campus_ambassadors").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteAmbassador(id: string) {
  const { error } = await authDb().from("campus_ambassadors").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
