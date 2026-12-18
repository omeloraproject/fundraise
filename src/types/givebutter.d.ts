import type { DetailedHTMLProps, HTMLAttributes } from "react";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "givebutter-widget": DetailedHTMLProps<
        HTMLAttributes<HTMLElement>,
        HTMLElement
      >;
      "givebutter-giving-form": DetailedHTMLProps<
        HTMLAttributes<HTMLElement> & { campaign: string },
        HTMLElement
      >;
    }
  }
}

export {};
