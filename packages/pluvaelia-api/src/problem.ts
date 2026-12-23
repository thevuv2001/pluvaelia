import type { ServerResponse } from 'node:http';
import openapi from '../openapi.json';

export interface FieldError {
  field: string;
  message: string;
}

/* The code of every error, with its HTTP status and its title. */
const kinds = {
  invalid_request: [400, 'Invalid request'],
  unauthorized: [401, 'The API key is missing or wrong'],
  not_found: [404, 'There is nothing at this address'],
  method_not_allowed: [405, 'This address does not take that method'],
  body_too_large: [413, 'The request is too large'],
  unsupported_media_type: [415, 'Content-Type must be application/json'],
  diagram_error: [422, 'The diagram could not be drawn'],
  image_too_large: [422, 'The image is too large'],
  internal_error: [500, 'Server error'],
  busy: [503, 'The server is busy'],
  timeout: [504, 'Drawing took too long and was stopped'],
} as const;

export type ProblemCode = keyof typeof kinds;
export const problemCodes = Object.keys(kinds);
export const documentedCodes = openapi.components.schemas.Problem.properties.code.enum;

/** An error that the caller is told about, in the form of RFC 9457. */
export class Problem extends Error {
  readonly status: number;
  constructor(
    readonly code: ProblemCode,
    readonly detail?: string,
    readonly errors?: FieldError[]
  ) {
    super(detail ?? kinds[code][1]);
    this.status = kinds[code][0];
  }

  send(response: ServerResponse) {
    const { code, status, detail, errors } = this;
    if (code === 'busy') response.setHeader('Retry-After', '5');
    if (code === 'unauthorized') response.setHeader('WWW-Authenticate', 'Bearer');
    const [, title] = kinds[code];
    response.writeHead(status, {
      'Content-Type': 'application/problem+json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    response.end(JSON.stringify({ title, status, code, detail, errors }));
  }
}
