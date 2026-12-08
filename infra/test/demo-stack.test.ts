import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { expect, test } from 'vitest';
import { DemoStack } from '../lib/demo-stack.js';

const template = Template.fromStack(
  new DemoStack(new App(), 'EsotericonDemo', { env: { region: 'us-east-1' } }),
);

test('the demo is one private bucket behind one CloudFront address', () => {
  template.resourceCountIs('AWS::CloudFront::Distribution', 1);
  template.resourceCountIs('AWS::S3::Bucket', 1);
  template.allResourcesProperties('AWS::S3::Bucket', {
    PublicAccessBlockConfiguration: Match.objectLike({ BlockPublicPolicy: true }),
  });
  template.hasOutput('Url', {});
});

test("it keeps the logical IDs of the 2028 demo, so its address doesn't change", () => {
  const ids = Object.keys(template.toJSON().Resources);
  expect(ids.some((id) => id.startsWith('Distribution2028'))).toBe(true);
  expect(ids.some((id) => id.startsWith('Bucket2028'))).toBe(true);
});

test('the demo buckets are deleted with the stack', () => {
  const buckets = Object.values(template.findResources('AWS::S3::Bucket'));
  expect(buckets.every((bucket) => bucket.DeletionPolicy === 'Delete')).toBe(true);
});

test('the demos use the same clean-URL function as the real site', () => {
  template.resourceCountIs('AWS::CloudFront::Function', 1);
});
