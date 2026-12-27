const statuses = {
  invalid_request: 400,
  signed_out: 401,
  other_site: 403,
  not_found: 404,
  changed_elsewhere: 409,
  too_many: 409,
  account_full: 409,
  too_large: 413,
  unavailable: 503,
} as const;

/** An answer other than the one that was asked for. Studio reads its code. */
export class Failure extends Error {
  readonly status: number;
  constructor(
    readonly code: keyof typeof statuses,
    readonly more: object = {}
  ) {
    super(code);
    this.status = statuses[code];
  }
}
