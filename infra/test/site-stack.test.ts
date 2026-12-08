import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { expect, test } from 'vitest';
import { SiteStack } from '../lib/site-stack.js';

test('the synthesised stack matches the snapshot', () => {
  const app = new App();
  const stack = new SiteStack(app, 'Esotericon', { env: { region: 'us-east-1' } });
  expect(Template.fromStack(stack).toJSON()).toMatchSnapshot();
});
