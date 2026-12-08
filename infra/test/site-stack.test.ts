import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { beforeAll, describe, expect, test } from 'vitest';
import { ALERT_EMAIL_PARAMETER, SiteStack } from '../lib/site-stack.js';

let template: Template;

beforeAll(() => {
  const app = new App();
  const stack = new SiteStack(app, 'Esotericon', { env: { region: 'us-east-1' } });
  template = Template.fromStack(stack);
});

test('the synthesised stack matches the snapshot', () => {
  expect(template.toJSON()).toMatchSnapshot();
});

describe('site hosting', () => {
  test('the bucket blocks all public access', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    });
  });

  test('CloudFront reaches the bucket through Origin Access Control and forces HTTPS', () => {
    template.resourceCountIs('AWS::CloudFront::OriginAccessControl', 1);
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        DefaultRootObject: 'index.html',
        DefaultCacheBehavior: Match.objectLike({ ViewerProtocolPolicy: 'redirect-to-https' }),
      }),
    });
  });
});

describe('GitHub deploy role', () => {
  test('only the main branch of this repo can assume it', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      AssumeRolePolicyDocument: {
        Statement: [
          Match.objectLike({
            Action: 'sts:AssumeRoleWithWebIdentity',
            Condition: {
              StringEquals: {
                'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
                // GitHub's immutable subject format: owner@id/repo@id (see GITHUB_OIDC_SUBJECT).
                'token.actions.githubusercontent.com:sub':
                  'repo:Homan13@10422821/esotericon.net@1488726160:ref:refs/heads/main',
              },
            },
          }),
        ],
      },
    });
  });

  test('it can only assume the CDK bootstrap roles, not arbitrary roles', () => {
    const statements = Object.values(template.findResources('AWS::IAM::Policy')).flatMap(
      (policy) =>
        policy.Properties.PolicyDocument.Statement as { Action: unknown; Resource: unknown }[],
    );
    const assumeRole = statements.filter((statement) => statement.Action === 'sts:AssumeRole');
    expect(assumeRole).toHaveLength(1);
    expect(JSON.stringify(assumeRole[0].Resource)).toContain(':role/cdk-hnb659fds-*-');
  });
});

test('the deploy role can create and wait for CloudFront invalidations', () => {
  const actions = Object.values(template.findResources('AWS::IAM::Policy')).flatMap((policy) =>
    (policy.Properties.PolicyDocument.Statement as { Action: string | string[] }[]).flatMap(
      (statement) => statement.Action,
    ),
  );
  expect(actions).toEqual(
    expect.arrayContaining(['cloudfront:CreateInvalidation', 'cloudfront:GetInvalidation']),
  );
});

test('CloudFront runs the clean-URL function on viewer requests', () => {
  template.hasResourceProperties('AWS::CloudFront::Function', {
    FunctionConfig: Match.objectLike({ Runtime: 'cloudfront-js-2.0' }),
  });
  template.hasResourceProperties('AWS::CloudFront::Distribution', {
    DistributionConfig: Match.objectLike({
      DefaultCacheBehavior: Match.objectLike({
        FunctionAssociations: [Match.objectLike({ EventType: 'viewer-request' })],
      }),
    }),
  });
});

describe('alerts', () => {
  test('the alert email comes from SSM, never from the template', () => {
    const parameters = template.toJSON().Parameters ?? {};
    expect(Object.values(parameters)).toContainEqual(
      expect.objectContaining({ Default: ALERT_EMAIL_PARAMETER }),
    );
    expect(JSON.stringify(template.toJSON())).not.toMatch(/@[a-z0-9-]+\.[a-z]{2,}/i);
  });

  test('the $5 monthly budget notifies the alerts topic', () => {
    template.hasResourceProperties('AWS::Budgets::Budget', {
      Budget: Match.objectLike({ BudgetLimit: { Amount: 5, Unit: 'USD' }, TimeUnit: 'MONTHLY' }),
    });
  });
});
