"use client";

import { useRouter } from "next/navigation";
import { RegistrationForm as SharedRegistrationForm } from "@omelora/sunrise/registration-form";
import type { RegistrationProjectInfo } from "@/components/signup/RegistrationProject";
import { RegistrationShell } from "@/components/signup/RegistrationShell";
import { SUPPORT_EMAIL } from "@/lib/fundraise/links";

type Props = Omit<
  React.ComponentProps<typeof SharedRegistrationForm>,
  "onComplete" | "supportEmail" | "project"
> & {
  project: RegistrationProjectInfo;
};

export function RegistrationForm(props: Props) {
  const router = useRouter();

  return (
    <SharedRegistrationForm
      {...props}
      supportEmail={SUPPORT_EMAIL}
      onComplete={destination => router.push(destination)}
    />
  );
}

export function SignUpForm(props: Props) {
  return (
    <RegistrationShell project={props.project}>
      <RegistrationForm {...props} />
    </RegistrationShell>
  );
}
