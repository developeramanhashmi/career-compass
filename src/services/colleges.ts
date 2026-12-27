import { authDb } from "@/services/userAuth";

export type CollegeStatus = "pending" | "approved" | "rejected";

export interface CollegeRequest {
  name: string;
  city: string;
  website?: string;
  contact_name?: string;
  contact_role?: string;
  contact_email?: string;
  contact_phone?: string;
}

export interface CollegeRequestResult {
  slug: string;
  status: CollegeStatus;
  existing: boolean;
}

export interface AdminCollege {
  id: string;
  created_at: string;
  slug: string;
  name: string;
  city: string;
  website: string | null;
  contact_name: string | null;
  contact_role: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  status: CollegeStatus;
  approved_at: string | null;
  admin_note: string | null;
  visitors: number;
  applies: number;
}

const friendly = (msg: string) =>
  /function|schema cache|does not exist/i.test(msg)
    ? "College pages are being set up. Please try again a little later."
    : msg;

export async function requestCollegePage(r: CollegeRequest): Promise<CollegeRequestResult> {
  const { data, error } = await authDb().rpc("request_college_page", {
    p_name: r.name,
    p_city: r.city,
    p_website: r.website || null,
    p_contact_name: r.contact_name || null,
    p_contact_role: r.contact_role || null,
    p_contact_email: r.contact_email || null,
    p_contact_phone: r.contact_phone || null,
  });
  if (error) throw new Error(friendly(error.message));
  return data as CollegeRequestResult;
}

export async function fetchAdminColleges(days: number): Promise<AdminCollege[]> {
  const { data, error } = await authDb().rpc("college_admin_list", { p_days: days });
  if (error) throw new Error(error.message);
  return (data as AdminCollege[]) ?? [];
}

export async function updateCollege(
  id: string,
  patch: Partial<Pick<AdminCollege, "status" | "admin_note" | "name" | "city" | "website">>,
) {
  const { error } = await authDb().from("college_pages").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteCollege(id: string) {
  const { error } = await authDb().from("college_pages").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
