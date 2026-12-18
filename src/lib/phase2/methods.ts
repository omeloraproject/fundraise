/** How a club can raise money, with the names people see. */
export const METHOD_LABELS: Record<string, string> = {
  donation: "Direct donations",
  "ticketed-event": "Ticketed event",
  "product-sale": "Product sale",
  offline: "Collecting in person",
  hybrid: "A mix",
};

export const methodLabel = (method: string) => METHOD_LABELS[method] ?? method;
