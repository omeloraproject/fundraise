import { Card, CardContent, Button, Input } from "@omelora/sunrise";
import { signIn } from "@/auth";
export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string; ref?: string }> }) {
  const params = await searchParams;
  const referral = typeof params.ref === "string" && /^[a-f0-9]{64}$/.test(params.ref) ? params.ref : "";
  const registration = "/register" + (referral ? "?ref=" + referral : "");
  const destination = params.next === "register" ? registration : "/workspace";
  async function submit(formData: FormData) {
    "use server";
    const email = String(formData.get("email") || "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Enter a valid email address");
    await signIn("email", { email, redirectTo: destination });
  }
  return <main className="flex min-h-screen items-center justify-center bg-sunrise-50 px-4 py-10">
    <Card variant="elevated" className="w-full max-w-[440px] border border-border shadow-lg"><CardContent className="flex flex-col gap-6 p-2 sm:p-4">
      <h1 className="text-center text-2xl font-semibold tracking-tight">{params.next === "register" ? "Verify your email" : "Welcome to Fundraise"}</h1>
      <form action={submit} className="flex flex-col gap-4">
        <Input label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        <p className="text-sm leading-relaxed text-muted-foreground">{params.next === "register" ? "Use your own email address. We will send you a secure link to continue your registration." : "Enter the email you registered with or received your invitation at. We will send you a link to sign in."}</p>
        <Button type="submit" variant="primary" size="lg" className="w-full">Continue with email</Button>
      </form>
      <p className="text-center text-xs leading-relaxed text-muted-foreground">New to Fundraise? <a href={"/signup" + (referral ? "?ref=" + referral : "")} className="font-medium text-primary underline">Register your club</a></p>
    </CardContent></Card>
  </main>;
}
