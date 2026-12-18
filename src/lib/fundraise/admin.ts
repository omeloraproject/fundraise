import "server-only";
import { auth } from "@/auth";

export async function requireFundraiseAdmin() {
  const session = await auth();
  const email = session?.user?.email?.trim().toLowerCase();
  const allowed = (process.env.FUNDRAISE_ADMIN_EMAILS || "")
    .split(",").map(s => s.trim().toLowerCase()).filter(Boolean);

  if (!email || !allowed.includes(email)) {
    throw new Error("Unauthorized");
  }
  return email;
}
