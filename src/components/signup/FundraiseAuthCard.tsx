import type { ReactNode } from "react";
import { AuthCard } from "@omelora/sunrise";

export function FundraiseAuthCard({
  title,
  children,
  footer,
}: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <AuthCard
      appName="Fundraise"
      title={title}
      description={title === "Sign in to Fundraise" ? "Manage your club's fundraisers, track your progress, and access resources." : undefined}
      footer={footer}
    >
      {children}
    </AuthCard>
  );
}
