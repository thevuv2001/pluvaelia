import { inflateRawSync } from 'node:zlib';
import type { ErrorObject } from 'ajv/dist/2020.js';
import Ajv from 'ajv/dist/2020.js';
import openapi from '../openapi.json';
import { Problem } from './problem.js';

export type ImageFormat = 'png' | 'svg' | 'jpeg' | 'webp';
export interface ImageRequest {
  code: string;
  format: ImageFormat;
  scale: number;
  theme?: string;
  background?: string;
}

/* The published document is also what requests are checked against, so the two cannot differ. */
const check = new Ajv({ allErrors: true, useDefaults: true }).compile<ImageRequest>(
  openapi.components.schemas.ImageRequest
);

function explain({ keyword, params, message }: ErrorObject) {
  switch (keyword) {
    case 'required':
      return 'is required';
    case 'additionalProperties':
      return 'is not a known field';
    case 'enum':
      return 'must be one of ' + (params.allowedValues as string[]).join(', ');
    case 'type':
      return `must be of type ${params.type}`;
    case 'minLength':
      return 'must not be empty';
    case 'maxLength':
      return `must have at most ${params.limit} characters`;
    case 'minimum':
      return `must be at least ${params.limit}`;
    case 'maximum':
      return `must be at most ${params.limit}`;
    case 'pattern':
      return 'must be transparent or a color such as #rrggbb';
    default:
      return message ?? keyword;
  }
}

export function readImageRequest(body: string): ImageRequest {
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    throw new Problem('invalid_request', 'The body is not valid JSON.');
  }
  return checked(value);
}

function checked(value: unknown): ImageRequest {
  if (check(value)) return value;
  const errors = (check.errors ?? []).map((error) => ({
    field:
      error.instancePath.slice(1) ||
      ((error.params.missingProperty ?? error.params.additionalProperty ?? '') as string),
    message: explain(error),
  }));
  const detail = errors.map(({ field, message }) => (field ? `${field}: ${message}` : message));
  throw new Problem('invalid_request', detail.join('; '), errors);
}

/** Longer than any code that is allowed, so that a small address cannot unpack to a huge text. */
const maxUnpacked = 200_000;

/**
 * Reads the address of a picture: `<code>.<format>?theme=...`, with the code deflated and written
 * in base64url. The same address is always the same picture, so it can be kept by any cache.
 */
export function readImageAddress(name: string, query: URLSearchParams): ImageRequest {
  const [, packed = '', format = ''] = /^([\w-]+)\.(\w+)$/.exec(name) ?? [];
  let code: string;
  try {
    const bytes = inflateRawSync(Buffer.from(packed, 'base64url'), {
      maxOutputLength: maxUnpacked,
    });
    code = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Problem(
      'invalid_request',
      'The address of the image cannot be read. Before the dot comes the code, deflated and in base64url.'
    );
  }
  const { scale, ...rest } = Object.fromEntries(query);
  return checked({ ...rest, code, format, ...(scale !== undefined && { scale: Number(scale) }) });
}
