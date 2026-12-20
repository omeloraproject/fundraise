import "server-only";

import { randomBytes, createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import type { PendingSignUp } from "./sign-up-token";

const TTL = 24 * 60 * 60 * 1000;

function hash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createPendingRegistration(
  answers: PendingSignUp
) {
  const token = randomBytes(32).toString("base64url");

  await prisma.fundraisePendingRegistration.create({
    data: {
      id: hash(token),
      payload: JSON.parse(JSON.stringify(answers)),
      expiresAt: new Date(Date.now() + TTL),
    },
  });

  return token;
}

export async function readPendingRegistration(token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;

  const record =
    await prisma.fundraisePendingRegistration.findUnique({
      where: { id: hash(token) },
    });

  if (!record || record.expiresAt <= new Date()) return null;

  return {
    answers: record.payload as unknown as PendingSignUp,
    completedAt: record.completedAt,
    destination: record.destination,
  };
}

export async function completePendingRegistration(
  token: string,
  destination: string
) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
    throw new Error("Invalid registration token");
  }

  await prisma.fundraisePendingRegistration.updateMany({
    where: {
      id: hash(token),
      completedAt: null,
      expiresAt: { gt: new Date() },
    },
    data: {
      completedAt: new Date(),
      destination,
    },
  });
}

export async function purgeExpiredRegistrations() {
  return prisma.fundraisePendingRegistration.deleteMany({
    where: {
      expiresAt: { lte: new Date() },
    },
  });
}

/** Remove a registration whose email request was explicitly denied. */
export async function discardPendingRegistration(token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return;

  await prisma.fundraisePendingRegistration.deleteMany({
    where: {
      id: hash(token),
      completedAt: null,
    },
  });
}
