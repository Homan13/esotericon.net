import { createRequire } from 'node:module';
import { describe, expect, test } from 'vitest';

type Querystring = Record<string, { value: string; multiValue?: { value: string }[] }>;
interface Request {
  uri: string;
  querystring: Querystring;
}

const { handler } = createRequire(import.meta.url)('../edge/viewer-request.cjs') as {
  handler: (event: {
    request: Request;
  }) => Request | { statusCode: number; headers: Record<string, { value: string }> };
};

const run = (uri: string, querystring: Querystring = {}) =>
  handler({ request: { uri, querystring } });

describe('clean URLs', () => {
  test.each([
    ['/', '/index.html'],
    ['/about/', '/about/index.html'],
    ['/past/2028/', '/past/2028/index.html'],
  ])('%s serves %s', (uri, file) => {
    expect(run(uri)).toMatchObject({ uri: file });
  });

  test.each(['/og.png', '/favicon.ico', '/_astro/page.abc123.css', '/404.html'])(
    '%s passes through unchanged',
    (uri) => {
      expect(run(uri)).toMatchObject({ uri });
    },
  );

  test('a page URL without its trailing slash redirects to the canonical one', () => {
    expect(run('/about')).toEqual({
      statusCode: 301,
      statusDescription: 'Moved Permanently',
      headers: { location: { value: '/about/' } },
    });
  });

  test('the redirect keeps the query string, including repeated and empty keys', () => {
    const result = run('/about', {
      utm_source: { value: 'x' },
      tag: { value: 'a', multiValue: [{ value: 'a' }, { value: 'b' }] },
      flag: { value: '' },
    });
    expect(result).toMatchObject({
      headers: { location: { value: '/about/?utm_source=x&tag=a&tag=b&flag' } },
    });
  });
});
