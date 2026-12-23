/* Reads the published OpenAPI document, so the page always says what the API really does. */
import openapi from '../../../pluvaelia-api/openapi.json';
import type { Texts } from '@/texts';
import { formatNumber, texts } from '@/texts';

type OpenApi = typeof openapi;

export interface Schema {
  $ref?: string;
  type?: string;
  enum?: string[];
  const?: string;
  default?: string | number;
  description?: string;
  minimum?: number;
  maximum?: number;
  maxLength?: number;
  required?: string[];
  properties?: Record<string, Schema>;
  items?: Schema;
}
interface Media {
  schema?: Schema;
  example?: unknown;
  examples?: Record<string, { summary: string; value: Record<string, unknown> }>;
}
interface Reply {
  $ref?: string;
  description?: string;
  content?: Record<string, Media>;
}
interface OperationObject {
  operationId: string;
  tags: string[];
  summary: string;
  description: string;
  parameters?: { name: string; in: string; description: string; schema: Schema }[];
  requestBody?: { content: Record<string, Media> };
  responses: Record<string, Reply>;
}

/** The object that a $ref points to, or the value itself. */
function follow<T extends { $ref?: string }>(document: OpenApi, value: T): T {
  if (!value.$ref) return value;
  const path = value.$ref.slice(2).split('/');
  return path.reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], document) as T;
}

export interface Field {
  name: string;
  type: string;
  required: boolean;
  default?: string;
  limits?: string;
  description?: string;
}

type Limits = Pick<Texts['api'], 'between' | 'upTo'>;

function fieldsOf(document: OpenApi, words: Limits, schema: Schema, prefix = ''): Field[] {
  const { properties = {}, required = [] } = follow(document, schema);
  return Object.entries(properties).flatMap(([key, raw]) => {
    const value = follow(document, raw);
    const name = `${prefix}${key}`;
    const limits = [
      value.enum?.join(', '),
      value.minimum !== undefined && words.between(value.minimum, value.maximum!),
      value.maxLength !== undefined && words.upTo(formatNumber(value.maxLength)),
    ].filter(Boolean);
    const field: Field = {
      name,
      type: value.type ?? '',
      required: required.includes(key),
      default: value.default === undefined ? undefined : String(value.default),
      limits: limits.join('; ') || undefined,
      description: value.description,
    };
    return [field, ...(value.items ? fieldsOf(document, words, value.items, `${name}[].`) : [])];
  });
}

export interface Example {
  code: string;
  format?: string;
  theme?: string;
  scale?: number;
  background?: string;
}

/** The parts of an address, in the form of the fields of a body. */
const partsOf = ({ parameters = [] }: OperationObject): Schema => ({
  required: parameters.filter((part) => part.in === 'path').map(({ name }) => name),
  properties: Object.fromEntries(
    parameters.map(({ name, description, schema }) => [
      name,
      // A schema that is only a reference is described where it points to.
      schema.$ref ? schema : { ...schema, description },
    ])
  ),
});

const operationsOf = (document: OpenApi, limits: Limits) =>
  Object.entries(document.paths).flatMap(([path, methods]) =>
    Object.entries(methods as unknown as Record<string, OperationObject>).map(([method, item]) => {
      const body = item.requestBody?.content['application/json'];
      return {
        id: item.operationId,
        method: method.toUpperCase(),
        path: `${document.servers[0].url}${path}`,
        summary: item.summary,
        description: item.description,
        fields: fieldsOf(document, limits, body?.schema ?? partsOf(item)),
        replies: Object.entries(item.responses).map(([status, raw]) => {
          const reply = follow(document, raw);
          return {
            status,
            description: reply.description ?? '',
            types: Object.keys(reply.content ?? {}),
          };
        }),
      };
    })
  );

function describe(document: OpenApi, limits: Limits) {
  const { ImageRequest, Problem } = document.components.schemas;
  const { format, theme, scale } = ImageRequest.properties;
  const samples = document.paths['/images'].post.requestBody.content['application/json'].examples;
  return {
    document,
    info: document.info,
    openapi: document.openapi,
    security: document.components.securitySchemes.apiKey.description,
    operations: operationsOf(document, limits),
    problemFields: fieldsOf(document, limits, Problem),
    formats: format.enum,
    themes: theme.enum,
    scale,
    examples: Object.entries(samples).map(([id, { summary, value }]) => ({
      id,
      summary,
      value: value,
    })),
  };
}

export type Spec = ReturnType<typeof describe>;

/** The address under which the API answers. */
export const apiBase = openapi.servers[0].url;

/** What the API does. */
export const spec = describe(openapi, texts.api);
