export class AppError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "AppError";
    this.status = status;
  }
}

function statusOf(error: unknown): number | undefined {
  const status = (error as any)?.status;
  if (typeof status === "number") return status;
  // Only trust "code" when it looks like an HTTP status. DOMException uses
  // small numbers for it (AbortError has code 20), which are not HTTP codes.
  const code = (error as any)?.code;
  return typeof code === "number" && code >= 100 && code < 600 ? code : undefined;
}

export function isTimeout(error: unknown): boolean {
  const name = (error as any)?.name;
  return name === "AbortError" || name === "TimeoutError";
}

/** True when trying again, or trying another model, could succeed. */
export function isRetryable(error: unknown): boolean {
  if (isTimeout(error)) return true;
  const status = statusOf(error);
  // 404 = this model name does not exist (or was retired): try the next one.
  if (status !== undefined) {
    return [404, 408, 429, 500, 502, 503, 504].includes(status);
  }
  return false;
}

/**
 * Converts any thrown value into an HTTP status and a message that is safe to
 * show to visitors. The full error is always written to the server log.
 */
export function describeError(
  error: unknown,
  context: string
): { status: number; message: string } {
  console.error(`[${context}]`, error);

  if (error instanceof AppError) {
    return { status: error.status, message: error.message };
  }

  const status = statusOf(error);

  if (isTimeout(error)) {
    return {
      status: 504,
      message: "The AI model took too long to answer. Please try again in a moment.",
    };
  }
  if (status === 503) {
    return {
      status: 503,
      message: "The AI model is busy right now. Please try again in a moment.",
    };
  }
  if (status === 429) {
    return {
      status: 429,
      message: "The AI service rate limit was reached. Please wait a minute and try again.",
    };
  }
  if (status === 401 || status === 403) {
    return {
      status: 500,
      message: "The AI service rejected the server API key. The site owner needs to check GEMINI_API_KEY.",
    };
  }
  if (status === 404) {
    return {
      status: 500,
      message: "An AI model name was not found. The site owner needs to check the model settings.",
    };
  }

  return {
    status: 500,
    message: "Something went wrong on the server. Please try again.",
  };
}