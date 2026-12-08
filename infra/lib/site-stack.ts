import { Stack, type StackProps } from 'aws-cdk-lib';
import type { Construct } from 'constructs';

/**
 * The single stack for www.esotericon.net (ADR 0002). Resources are added by
 * later tickets: S3 + CloudFront (#2), domain and redirects (#10), contact form (#12).
 */
export class SiteStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);
  }
}
