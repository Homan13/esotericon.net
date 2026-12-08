# Redirects and clean URLs in a CloudFront Function, not Route 53 or S3

A viewer-request CloudFront Function does four things:

- issues the 301 from `esotericon.net` to `www.esotericon.net`
- maps clean URLs to `index.html`
- redirects the old Wix paths (`/schedule-1`, `/speakers`, `/disclaimer`)
- redirects `/tickets` while sales are closed

Route 53 is DNS only and cannot send HTTP redirects. S3's website redirect rules need a public website endpoint served over HTTP only, which conflicts with the private, OAC-protected bucket. Pointing both names at CloudFront and redirecting at the edge is the only option that keeps the bucket private. Its cost rounds to zero.
