"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@omelora/sunrise";
import { finishSignUp } from "./actions";

/** Adds the club as soon as the page opens, so there's nothing left to press. */
export function Finish({ token }: { token: string }) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);
  const run = useCallback(async () => {
    const to = await finishSignUp(token).catch(() => "");
    if (to) router.replace(to);
    else setFailed(true);
  }, [router, token]);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void run();
  }, [run]);

  return failed ? (
    <div className="flex flex-col gap-5">
      <p role="alert" className="text-center text-sm leading-relaxed text-foreground">We couldn&apos;t save your sign-up. Your answers are still here.</p>
      <Button size="lg" className="w-full" onClick={() => { setFailed(false); void run(); }}>Try again</Button>
    </div>
  ) : (
    <p role="status" className="text-center text-sm leading-relaxed text-muted-foreground">This takes a few seconds. Keep this page open.</p>
  );
}
