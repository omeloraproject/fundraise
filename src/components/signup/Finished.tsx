import type { ReactNode } from "react";
import { Check, Hourglass } from "lucide-react";
import { AuthCard } from "@omelora/sunrise";

export function Finished({
  waiting = false,
  title,
  text,
  children,
}: {
  waiting?: boolean;
  title: string;
  text: string;
  children: ReactNode;
  next?: { title: string; text: ReactNode }[];
}) {
  const Icon = waiting ? Hourglass : Check;

  return (
    <AuthCard
      appName="Fundraise"
      title={title}
      icon={
        <div className={
          "flex h-14 w-14 items-center justify-center rounded-full " +
          (waiting
            ? "bg-primary-soft text-foreground"
            : "bg-green-100 text-green-700")
        }>
          <Icon className="h-7 w-7" strokeWidth={2} aria-hidden />
        </div>
      }
    >
      <p className="text-center text-sm leading-relaxed text-muted-foreground">
        {text}
      </p>

      <div className="flex w-full flex-col gap-3">
        {children}
      </div>
    </AuthCard>
  );
}
