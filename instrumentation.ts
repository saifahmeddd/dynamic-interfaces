/**
 * Next.js Instrumentation
 *
 * https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 *
 * This file runs once when the Next.js server starts.
 * We use it to register a process-level handler for connection-reset errors
 * that are expected during SSE streaming (client navigates away mid-stream).
 *
 * These errors are benign — they just mean the browser closed the connection
 * before the server finished sending. Without this handler, they surface as
 * uncaughtException noise in the terminal.
 */

export function register() {
  // Only on the server (Node.js runtime)
  if (process.env.NEXT_RUNTIME === "nodejs") {
    /**
     * Suppress ECONNRESET / AbortError / UND_ERR_SOCKET errors that are thrown
     * when a client disconnects from an SSE stream mid-flight.
     *
     * These are logged as warnings (not errors) and only in development.
     */
    const EXPECTED_CODES = new Set(["ECONNRESET", "EPIPE", "ERR_HTTP2_STREAM_CANCEL"]);
    const EXPECTED_NAMES = new Set(["AbortError"]);

    function isExpectedConnectionError(err: unknown): boolean {
      if (!(err instanceof Error)) return false;
      if (EXPECTED_NAMES.has(err.name)) return true;
      const code = (err as NodeJS.ErrnoException).code;
      if (code && EXPECTED_CODES.has(code)) return true;
      // undici internal abort: thrown when client disconnects mid-SSE stream.
      // err.message is literally "aborted" or "This operation was aborted".
      if (err.message === "aborted" || err.message === "This operation was aborted") return true;
      // undici error names: UND_ERR_SOCKET, UND_ERR_CONNECT_TIMEOUT, etc.
      if (err.message?.includes("UND_ERR_")) return true;
      return false;
    }

    process.on("uncaughtException", (err) => {
      if (isExpectedConnectionError(err)) {
        if (process.env.NODE_ENV === "development") {
          console.warn(
            `[instrumentation] Suppressed expected connection error: ${err.message} (${(err as NodeJS.ErrnoException).code ?? err.name})`
          );
        }
        return; // Suppress — do NOT re-throw
      }
      // For unexpected errors: log and re-throw to preserve default behavior
      console.error("[instrumentation] Unexpected uncaughtException:", err);
      throw err;
    });

    process.on("unhandledRejection", (reason) => {
      if (isExpectedConnectionError(reason)) {
        if (process.env.NODE_ENV === "development") {
          console.warn(
            `[instrumentation] Suppressed expected unhandled rejection: ${(reason as Error)?.message}`
          );
        }
        return;
      }
      // Log unexpected unhandled rejections but don't crash the server
      console.error("[instrumentation] Unexpected unhandledRejection:", reason);
    });
  }
}
