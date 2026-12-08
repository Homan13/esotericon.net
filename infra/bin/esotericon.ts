import { App } from 'aws-cdk-lib';
import { DemoStack } from '../lib/demo-stack.js';
import { SiteStack } from '../lib/site-stack.js';

const app = new App();

// Everything lives in us-east-1 because CloudFront certificates must (ADR 0002).
const env = { account: process.env.CDK_DEFAULT_ACCOUNT, region: 'us-east-1' };

new SiteStack(app, 'Esotericon', { env });

// The demo sites exist only when asked for: `cdk deploy EsotericonDemo -c demo=true`.
if (app.node.tryGetContext('demo') === 'true') {
  new DemoStack(app, 'EsotericonDemo', { env });
}
