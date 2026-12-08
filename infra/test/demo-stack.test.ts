import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { expect, test } from 'vitest';
import { DEMO_YEARS, DemoStack } from '../lib/demo-stack.js';

const template = Template.fromStack(
  new DemoStack(new App(), 'EsotericonDemo', { env: { region: 'us-east-1' } }),
);

test('each demo year gets a private bucket and its own CloudFront address', () => {
  template.resourceCountIs('AWS::CloudFront::Distribution', DEMO_YEARS.length);
  template.resourceCountIs('AWS::S3::Bucket', DEMO_YEARS.length);
  template.allResourcesProperties('AWS::S3::Bucket', {
    PublicAccessBlockConfiguration: Match.objectLike({ BlockPublicPolicy: true }),
  });
  for (const year of DEMO_YEARS) {
    template.hasOutput(`Url${year}`, {});
  }
});

test('the demo buckets are deleted with the stack', () => {
  const buckets = Object.values(template.findResources('AWS::S3::Bucket'));
  expect(buckets.every((bucket) => bucket.DeletionPolicy === 'Delete')).toBe(true);
});

test('the demos use the same clean-URL function as the real site', () => {
  template.resourceCountIs('AWS::CloudFront::Function', 1);
});
