"use client";
import { signOut } from "next-auth/react";
import { Button } from "@omelora/sunrise";

/** Phones have no sidebar, so signing out lives at the bottom of the home page. */
export function SignOut() {
  return (
    <div className="md:hidden">
      <Button variant="outline" size="sm" onClick={() => void signOut({ redirectTo: "/signin" })}>Sign out</Button>
    </div>
  );
}
