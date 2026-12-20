import { NextResponse } from "next/server";
import { readJsonObject, RequestBodyError } from "@/lib/request-json";
import { signIn } from "@/auth";
import { readPendingRegistration } from "@/lib/fundraise/pending-registration";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await readJsonObject(request, 1024);
    const token = body?.token;

    if (
      typeof token !== "string" ||
      !/^[A-Za-z0-9_-]{43}$/.test(token)
    ) {
      return NextResponse.json(
        { error: "Invalid registration." },
        { status: 400 }
      );
    }

    const pending = await readPendingRegistration(token);

    if (!pending || pending.completedAt) {
      return NextResponse.json(
        { error: "This registration has expired or is already complete." },
        { status: 410 }
      );
    }

    const result = await signIn("email", {
      email: pending.answers.email,
      redirect: false,
      redirectTo: "/register/finish?t=" + token,
    });

    if (typeof result === "string" && /[?&]error=/.test(result)) {
      const denied = /[?&]error=AccessDenied/.test(result);

      return NextResponse.json({
        error: denied
          ? "Too many requests. Please wait before requesting another code."
          : "Couldn't send another code. Please try again.",
      }, {
        status: denied ? 429 : 502,
        headers: { "Cache-Control": "no-store" },
      });
    }

    return NextResponse.json(
      { ok: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    if (error instanceof RequestBodyError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    const type = (error as { type?: string })?.type;

    return NextResponse.json(
      {
        error: type === "AccessDenied"
          ? "Too many requests. Please wait before requesting another code."
          : "Couldn't send another code. Please try again.",
      },
      { status: type === "AccessDenied" ? 429 : 502 }
    );
  }
}
