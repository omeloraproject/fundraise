"use server";
import { revalidatePath } from "next/cache";
import { reviewRecruitment } from "@/lib/phase2/approval-service";
import { requireFundraiseAdmin } from "@/lib/phase2/admin";

export async function decideApplication(input: {
  applicationId: string;
  decision: "approve" | "reject";
  affiliationConfirmed: boolean;
  teamId?: string;
}) {
  await requireFundraiseAdmin();

  if (process.env.FUNDRAISE_ENABLE_APPROVALS !== "true") {
    return { ok: false, message: "Review writes are disabled until integration testing is complete." };
  }

  try {
    await reviewRecruitment(input);
    revalidatePath("/admin");
    revalidatePath("/admin/recruitments");
    revalidatePath("/admin/teams");
    return { ok: true, message: "Decision saved." };
  } catch (error) {
    console.error("Recruitment review failed", error);
    return { ok: false, message: "Unable to save decision. Check the server log before retrying." };
  }
}
