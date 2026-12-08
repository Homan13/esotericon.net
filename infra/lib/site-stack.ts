import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib';
import * as budgets from 'aws-cdk-lib/aws-budgets';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as subscriptions from 'aws-cdk-lib/aws-sns-subscriptions';
import * as ssm from 'aws-cdk-lib/aws-ssm';
import type { Construct } from 'constructs';
import { fileURLToPath } from 'node:url';

/** The only GitHub ref allowed to deploy (ADR 0008: production only, from main). */
const GITHUB_REPO = 'Homan13/esotericon.net';
const GITHUB_DEPLOY_REF = 'refs/heads/main';

/**
 * This repo uses GitHub's immutable OIDC subject, which pins the owner and repo by their
 * numeric IDs (`owner@id/repo@id`). A renamed, or deleted and recreated, repo therefore
 * can't inherit the trust. IDs from `gh api repos/Homan13/esotericon.net/actions/oidc/customization/sub`.
 */
export const GITHUB_OIDC_SUBJECT = `repo:Homan13@10422821/esotericon.net@1488726160:ref:${GITHUB_DEPLOY_REF}`;

/**
 * SSM parameter holding the organiser's alert email. It's read at deploy time so the
 * address never appears in this public repo or in GitHub Actions logs (ADR 0009).
 */
export const ALERT_EMAIL_PARAMETER = '/esotericon/alert-email';

const MONTHLY_BUDGET_USD = 5;

/**
 * The single stack for www.esotericon.net (ADR 0002). Later tickets add the custom
 * domain and redirects (#10) and the contact form (#12).
 */
export class SiteStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // --- Site hosting: private bucket, reachable only through CloudFront (OAC) ---

    const bucket = new s3.Bucket(this, 'SiteBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      // The contents are rebuilt from git on every deploy, but keep the bucket if the
      // stack is ever deleted by mistake.
      removalPolicy: RemovalPolicy.RETAIN,
    });

    // Clean URLs (and, from #10, redirects) at the edge; see edge/viewer-request.cjs.
    const viewerRequest = new cloudfront.Function(this, 'ViewerRequest', {
      runtime: cloudfront.FunctionRuntime.JS_2_0,
      comment: 'Clean URLs for www.esotericon.net',
      code: cloudfront.FunctionCode.fromFile({
        filePath: fileURLToPath(new URL('../edge/viewer-request.cjs', import.meta.url)),
      }),
    });

    const distribution = new cloudfront.Distribution(this, 'SiteDistribution', {
      comment: 'www.esotericon.net',
      defaultRootObject: 'index.html',
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(bucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        compress: true,
        functionAssociations: [
          { function: viewerRequest, eventType: cloudfront.FunctionEventType.VIEWER_REQUEST },
        ],
      },
      errorResponses: [
        // Without s3:ListBucket, S3 answers a missing key with 403; serve it as 404.
        {
          httpStatus: 403,
          responseHttpStatus: 404,
          responsePagePath: '/404.html',
          ttl: Duration.minutes(5),
        },
        {
          httpStatus: 404,
          responseHttpStatus: 404,
          responsePagePath: '/404.html',
          ttl: Duration.minutes(5),
        },
      ],
    });

    // --- Alerts: one topic for everything that should reach the organiser ---

    const alertEmail = ssm.StringParameter.valueForStringParameter(this, ALERT_EMAIL_PARAMETER);
    const alerts = new sns.Topic(this, 'Alerts', { displayName: 'Esotericon alerts' });
    alerts.addSubscription(new subscriptions.EmailSubscription(alertEmail));
    alerts.addToResourcePolicy(
      new iam.PolicyStatement({
        sid: 'AllowBudgetsToPublish',
        principals: [new iam.ServicePrincipal('budgets.amazonaws.com')],
        actions: ['sns:Publish'],
        resources: [alerts.topicArn],
        conditions: { StringEquals: { 'aws:SourceAccount': this.account } },
      }),
    );

    const notifyAlerts = [{ subscriptionType: 'SNS', address: alerts.topicArn }];
    new budgets.CfnBudget(this, 'MonthlyBudget', {
      budget: {
        budgetName: 'esotericon-monthly',
        budgetType: 'COST',
        timeUnit: 'MONTHLY',
        budgetLimit: { amount: MONTHLY_BUDGET_USD, unit: 'USD' },
      },
      notificationsWithSubscribers: [
        {
          notification: {
            notificationType: 'ACTUAL',
            comparisonOperator: 'GREATER_THAN',
            threshold: 100,
            thresholdType: 'PERCENTAGE',
          },
          subscribers: notifyAlerts,
        },
        {
          notification: {
            notificationType: 'FORECASTED',
            comparisonOperator: 'GREATER_THAN',
            threshold: 100,
            thresholdType: 'PERCENTAGE',
          },
          subscribers: notifyAlerts,
        },
      ],
    });

    // --- GitHub Actions deploy role (OIDC, no long-lived keys) ---

    const github = new iam.OidcProviderNative(this, 'GitHubOidc', {
      url: 'https://token.actions.githubusercontent.com',
      clientIds: ['sts.amazonaws.com'],
    });

    const deployRole = new iam.Role(this, 'GitHubDeployRole', {
      description: `Deploys ${GITHUB_REPO} from ${GITHUB_DEPLOY_REF}`,
      maxSessionDuration: Duration.hours(1),
      assumedBy: new iam.WebIdentityPrincipal(github.oidcProviderArn, {
        StringEquals: {
          'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
          'token.actions.githubusercontent.com:sub': GITHUB_OIDC_SUBJECT,
        },
      }),
    });

    // `cdk deploy` works by assuming the roles `cdk bootstrap` created.
    deployRole.addToPolicy(
      new iam.PolicyStatement({
        actions: ['sts:AssumeRole'],
        resources: [
          `arn:${this.partition}:iam::${this.account}:role/cdk-hnb659fds-*-${this.account}-${this.region}`,
        ],
      }),
    );
    bucket.grantReadWrite(deployRole);
    bucket.grantDelete(deployRole);
    distribution.grantCreateInvalidation(deployRole);
    distribution.grant(deployRole, 'cloudfront:GetInvalidation'); // `aws cloudfront wait`

    // --- Outputs read by the deploy workflow (via `cdk deploy --outputs-file`) ---

    new CfnOutput(this, 'BucketName', { value: bucket.bucketName });
    new CfnOutput(this, 'DistributionId', { value: distribution.distributionId });
    new CfnOutput(this, 'SiteUrl', { value: `https://${distribution.distributionDomainName}` });
    new CfnOutput(this, 'DeployRoleArn', { value: deployRole.roleArn });
  }
}
