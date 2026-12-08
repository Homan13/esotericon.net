// CloudFront Function (cloudfront-js-2.0), run on every viewer request (ADR 0005).
// Plain JavaScript: CloudFront runs this file as-is, with no build step.
//
// Clean URLs: Astro builds each page as a directory with an index.html, and the bucket is
// private (no S3 website hosting), so CloudFront has to map the URL to the file itself.
//   /about/  → serves /about/index.html
//   /about   → 301 to /about/ (one canonical URL per page)
// Paths with a file extension (/og.png, /_astro/x.css) pass through unchanged.
//
// #10 adds the esotericon.net → www redirect and the old Wix redirects here.

function querySuffix(querystring) {
  const parts = [];
  for (const key of Object.keys(querystring)) {
    const entry = querystring[key];
    for (const { value } of entry.multiValue || [entry]) {
      parts.push(value === '' ? key : `${key}=${value}`);
    }
  }
  return parts.length ? `?${parts.join('&')}` : '';
}

function handler(event) {
  const request = event.request;
  const uri = request.uri;

  if (uri.endsWith('/')) {
    request.uri = `${uri}index.html`;
    return request;
  }

  const lastSegment = uri.substring(uri.lastIndexOf('/') + 1);
  if (!lastSegment.includes('.')) {
    return {
      statusCode: 301,
      statusDescription: 'Moved Permanently',
      headers: { location: { value: `${uri}/${querySuffix(request.querystring)}` } },
    };
  }

  return request;
}

// For the unit tests in Node. CloudFront has no `module`, so this does nothing there.
if (typeof module !== 'undefined') module.exports = { handler };
