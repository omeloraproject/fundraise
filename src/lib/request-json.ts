import "server-only";

export class RequestBodyError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function readJsonObject(
  request: Request,
  limit = 16 * 1024
): Promise<Record<string, unknown>> {
  const length = request.headers.get("content-length");

  if (length !== null && Number(length) > limit) {
    throw new RequestBodyError(413, "Request is too large.");
  }

  const reader = request.body?.getReader();

  if (!reader) {
    throw new RequestBodyError(400, "Invalid request.");
  }

  const decoder = new TextDecoder();
  let size = 0;
  let text = "";

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      size += value.byteLength;

      if (size > limit) {
        await reader.cancel().catch(() => undefined);
        throw new RequestBodyError(413, "Request is too large.");
      }

      text += decoder.decode(value, { stream: true });
    }

    text += decoder.decode();
  } finally {
    reader.releaseLock();
  }

  try {
    const value = JSON.parse(text);

    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error("Invalid JSON object");
    }

    return value;
  } catch {
    throw new RequestBodyError(400, "Invalid request.");
  }
}
