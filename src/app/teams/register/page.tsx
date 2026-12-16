import { redirect } from "next/navigation";

/** The old address for club sign-up. */
export default function OldRegister() {
  redirect("/register");
}
