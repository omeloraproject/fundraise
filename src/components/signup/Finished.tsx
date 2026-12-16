import type { ReactNode } from "react";
import { Check, Hourglass } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";

/** The page after a club signs up. */
export function Finished({ waiting = false, title, text, children, next }: {
  /** We still have to check the club. */
  waiting?: boolean;
  title: string;
  text: string;
  /** The buttons. */
  children: ReactNode;
  next: { title: string; text: ReactNode }[];
}) {
  const Icon = waiting ? Hourglass : Check;
  return (
    <div className="min-h-screen bg-sunrise-50">
      <SiteHeader />
      <main className="mx-auto max-w-xl px-4 py-10 sm:px-6 sm:py-16">
        <div className={"flex h-14 w-14 items-center justify-center rounded-full text-white " + (waiting ? "bg-primary" : "bg-green-600")}><Icon className="h-7 w-7" strokeWidth={2.5} aria-hidden /></div>
        <h1 className="mt-6 text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{title}</h1>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{text}</p>
        <div className="mt-6 flex flex-wrap gap-3">{children}</div>
        <h2 className="mt-10 text-base font-semibold text-foreground">What&apos;s next</h2>
        <ol className="mt-4 space-y-5">
          {next.map((item, i) => (
            <li key={item.title} className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-background text-sm font-semibold text-foreground">{i + 1}</span>
              <div>
                <p className="text-sm font-semibold text-foreground">{item.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}
