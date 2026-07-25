export class IcpScoutError extends Error {
  /**
   * @param {string} message
   * @param {{ code?: string, hint?: string, cause?: unknown }} [options]
   */
  constructor(message, options = {}) {
    super(message, { cause: options.cause });
    this.name = 'IcpScoutError';
    this.code = options.code ?? 'ICP_SCOUT_ERROR';
    this.hint = options.hint;
  }
}

/** @param {unknown} error */
export function errorMessage(error) {
  if (error instanceof Error) return error.message;
  return String(error);
}

/** @param {unknown} error */
export function errorDetails(error) {
  if (error instanceof IcpScoutError) {
    return { message: error.message, code: error.code, hint: error.hint };
  }
  if (error instanceof Error) {
    return { message: error.message, code: 'UNEXPECTED_ERROR' };
  }
  return { message: String(error), code: 'UNEXPECTED_ERROR' };
}
