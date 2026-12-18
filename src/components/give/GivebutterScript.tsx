import Script from "next/script";
import { GIVEBUTTER_SCRIPT_SRC } from "@/lib/givebutter";

/** Put this next to a Givebutter form. Pages without one don't load it. */
export function GivebutterScript() {
  return <Script src={GIVEBUTTER_SCRIPT_SRC} strategy="afterInteractive" />;
}
