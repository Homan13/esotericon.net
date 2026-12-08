# Infrastructure as AWS CDK in TypeScript

All AWS resources are defined in one CDK stack in `infra/`, written in TypeScript, in `us-east-1`. The bucket, CloudFront, certificate, Route 53, CloudFront Function, contact Lambda, SES, the GitHub OIDC deploy role and the alarms all live there. The site and Lambda are already TypeScript and JavaScript, so CDK keeps the whole repo in one language and one toolchain. Unlike Terraform, it needs no separate state backend.

## Considered options

- **Plain CloudFormation:** no extra tooling, but verbose. It has no snapshot tests or higher-level constructs for OAC and Function URLs.
- **Terraform:** a different language, and a state bucket to look after.
- **Clicking in the console:** can't be reproduced or reviewed.

## Consequences

The account must be bootstrapped once (`cdk bootstrap`). Everything sits in `us-east-1` because CloudFront's ACM certificates must live there, and splitting stacks across regions isn't worth it.
