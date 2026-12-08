import { App } from 'aws-cdk-lib';
import { SiteStack } from '../lib/site-stack.js';

const app = new App();

// Everything lives in us-east-1 because CloudFront certificates must (ADR 0002).
new SiteStack(app, 'Esotericon', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: 'us-east-1' },
});
