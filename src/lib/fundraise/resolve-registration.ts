import "server-only";

import { openSignUp } from "./sign-up-token";
import { readPendingRegistration } from "./pending-registration";

export async function resolveRegistration(token: unknown) {
  if (typeof token !== "string" || !token) return null;

  if (/^[A-Za-z0-9_-]{43}$/.test(token)) {
    return readPendingRegistration(token);
  }

  const answers = openSignUp(token);

  return answers ? {
    answers,
    completedAt: null,
    destination: null,
  } : null;
}
