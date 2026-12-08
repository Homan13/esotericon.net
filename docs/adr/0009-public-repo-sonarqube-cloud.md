# Public GitHub repo, so SonarQube Cloud is free

The repo is public so that SonarQube Cloud's free tier applies, and its quality gate is required before a pull request can merge. A private repo would need a paid plan (about €30 a month), and self-hosting SonarQube Community Edition would mean running a server.

## Consequences

Nothing secret may be committed:

- the Turnstile secret lives in SSM Parameter Store
- AWS access is through GitHub OIDC, with no long-lived keys
- GitHub secrets hold only the role ARN and the Sonar token
- the organiser's Gmail address and the alert email address are passed in as CDK context or parameters, not hard-coded
