"use server";
import { ReviewError, reviewRecruitment } from "@/lib/fundraise/approval-service";
import { openPageSoon } from "@/lib/fundraise/club-pages";
import { sendWelcomeSoon } from "@/lib/fundraise/welcome-email";
import { getClubOptions } from "@/lib/fundraise/admin-data";
import { requireFundraiseAdmin } from "@/lib/fundraise/admin";

/** Let a club in, or turn its sign-up down. */
export async function decideSignUp(input: {
  applicationId: string;
  decision: "approve" | "reject";
  teamId?: string;
}) {
  await requireFundraiseAdmin();
  try {
    const result = await reviewRecruitment({ ...input, affiliationConfirmed: true });
    if (result.participationId) openPageSoon(result.participationId);
    if (result.welcome) sendWelcomeSoon(result.welcome);
    return { ok: true, message: input.decision === "approve" ? "Club approved. We're emailing them now." : "Sign-up declined." };
  } catch (error) {
    console.error("Sign-up decision failed", error);
    return { ok: false, message: error instanceof ReviewError || (error instanceof Error && /five active captains/.test(error.message)) ? error.message : "Couldn't save that. Try again." };
  }
}

/** Every club we know, loaded only when a sign-up has to be matched to one. */
export async function loadClubs() {
  await requireFundraiseAdmin();
  return getClubOptions();
}
