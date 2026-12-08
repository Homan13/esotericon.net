import type { LambdaFunctionURLEvent } from 'aws-lambda';
import { describe, expect, test } from 'vitest';
import { handler } from '../src/handler.js';

function request(method: string): LambdaFunctionURLEvent {
  return { requestContext: { http: { method } } } as LambdaFunctionURLEvent;
}

describe('contact handler', () => {
  test('rejects methods other than POST', async () => {
    const result = await handler(request('GET'));
    expect(result).toMatchObject({ statusCode: 405, headers: { allow: 'POST' } });
  });

  test('reports that the form is not available yet', async () => {
    const result = await handler(request('POST'));
    expect(result).toMatchObject({ statusCode: 501 });
  });
});
