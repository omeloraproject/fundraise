import { Mail, Video } from "lucide-react";
import {
  DashboardHeader,
  DashboardPage,
  LinkCard,
  SectionLabel,
} from "@omelora/sunrise";
import {
  OFFICE_HOURS_URL,
  SUPPORT_EMAIL,
} from "@/lib/fundraise/links";
import { portalData } from "@/lib/fundraise/portal-data";

export default async function Resources() {
  await portalData();

  return (
    <DashboardPage>
      <DashboardHeader title="Resources" />

      <section className="flex flex-col gap-3">
        <SectionLabel className="px-1">
          Support
        </SectionLabel>

        <LinkCard
          external
          href={OFFICE_HOURS_URL}
          title="Office hours"
          description="Saturdays, 8 to 9 p.m. Eastern"
          icon={<Video className="h-5 w-5" />}
        />

        <LinkCard
          href={"mailto:" + SUPPORT_EMAIL}
          title="Email us"
          description={SUPPORT_EMAIL}
          icon={<Mail className="h-5 w-5" />}
        />
      </section>
    </DashboardPage>
  );
}
