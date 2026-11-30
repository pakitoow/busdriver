import type { ContentfulStatusCode } from 'hono/utils/http-status';

/** Error with an HTTP status and a French message shown to the driver as-is. */
export class HttpError extends Error {
  readonly status: ContentfulStatusCode;
  readonly code: string;

  constructor(status: ContentfulStatusCode, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const notFound = (what = 'Ressource') =>
  new HttpError(404, 'not_found', `${what} introuvable.`);
