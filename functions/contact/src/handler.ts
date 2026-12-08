import type { LambdaFunctionURLEvent, LambdaFunctionURLResult } from 'aws-lambda';

/**
 * Contact form endpoint, reached as POST /api/contact through CloudFront (ADR 0003).
 * Stub until #12 adds Turnstile verification, the honeypot and SES sending.
 */
export async function handler(event: LambdaFunctionURLEvent): Promise<LambdaFunctionURLResult> {
  if (event.requestContext.http.method !== 'POST') {
    return { statusCode: 405, headers: { allow: 'POST' } };
  }
  return {
    statusCode: 501,
    body: JSON.stringify({ error: 'The contact form is not available yet.' }),
  };
}
