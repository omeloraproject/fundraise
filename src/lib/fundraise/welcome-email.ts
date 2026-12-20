import "server-only";
import { after } from "next/server";
import { Resend } from "resend";
import { emailHtml, emailText, type Email } from "@/lib/magic-link-email";
import { SITE } from "./club-links";
import { SUPPORT_EMAIL } from "./links";

/** Tell someone their club is in, once the page has answered. A failed email never undoes the approval. */
export function sendWelcomeSoon({ to, club, project }: { to: string; club: string; project: string }) {
  after(async () => {
    try {
      if (!process.env.RESEND_API_KEY) throw new Error("Email delivery is not configured");
      const email: Email = {
        title: "You're in!",
        preview: `${club} is set up to fundraise with Omelora.`,
        heading: "You're in!",
        body: `${club} is fundraising for ${project}. Your club's home has everything you need. Start by booking your kickoff call, and we'll plan it with you.`,
        button: "Go to your club's home",
        url: SITE + "/dashboard",
        footer: "Sign in with this email address. Questions? Reply to this email and we'll help.",
      };
      const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
        from: "Omelora <team@omelora.org>",
        replyTo: SUPPORT_EMAIL,
        to,
        subject: `You're in! ${club.replace(/\s+/g, " ")} is ready to fundraise`,
        html: emailHtml(email),
        text: emailText(email),
      });
      if (error) throw error;
    } catch (error) {
      console.error("Couldn't send the welcome email", error);
    }
  });
}
