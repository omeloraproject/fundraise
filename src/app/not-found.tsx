import Link from "next/link";
import { AuthCard, buttonClasses } from "@omelora/sunrise";
import { SUPPORT_EMAIL } from "@/lib/fundraise/links";

export default function NotFound() {
  return (
    <AuthCard title="We can't find that page">
      <p className="text-center text-sm leading-relaxed text-muted-foreground">
        The link may be wrong or out of date. If someone sent it to you, ask them for a new one or email {SUPPORT_EMAIL}.
      </p>
      <Link href="/" className={buttonClasses({ size: "lg", className: "w-full" })}>Go to Fundraise</Link>
    </AuthCard>
  );
}
