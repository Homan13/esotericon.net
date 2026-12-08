# Production environment only, with no staging

There is one deployed environment. Pull requests build and test the site but do not deploy it, and previews run locally with `astro dev`. A staging copy would mean a second bucket, distribution and certificate to maintain. For a low-traffic site with a single maintainer and a full CI gate (lint, build, link and accessibility checks, CDK snapshot tests and Sonar), that isn't worth it.
