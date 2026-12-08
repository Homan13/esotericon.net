import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as s3 from 'aws-cdk-lib/aws-s3';
import type { Construct } from 'constructs';
import { fileURLToPath } from 'node:url';

/**
 * The demo is one site: 2028 is the current conference and 2026 sits under Past
 * conferences. The resource IDs keep "2028" from when each year had its own site, so the
 * demo keeps the address colleagues already have.
 */
const ID = '2028';

/**
 * A throwaway demo site for showing colleagues conference mode, separate from the real
 * site. Only added to the app with `-c demo=true` (see bin/esotericon.ts), so CI never
 * deploys it. `npm run demo:destroy` deletes everything, including the buckets' contents.
 */
export class DemoStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const viewerRequest = new cloudfront.Function(this, 'ViewerRequest', {
      runtime: cloudfront.FunctionRuntime.JS_2_0,
      comment: 'Clean URLs for the Esotericon demos',
      code: cloudfront.FunctionCode.fromFile({
        filePath: fileURLToPath(new URL('../edge/viewer-request.cjs', import.meta.url)),
      }),
    });

    {
      const bucket = new s3.Bucket(this, `Bucket${ID}`, {
        blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
        encryption: s3.BucketEncryption.S3_MANAGED,
        enforceSSL: true,
        versioned: true,
        removalPolicy: RemovalPolicy.DESTROY,
        autoDeleteObjects: true,
      });

      const distribution = new cloudfront.Distribution(this, `Distribution${ID}`, {
        comment: 'Esotericon demo',
        defaultRootObject: 'index.html',
        priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
        defaultBehavior: {
          origin: origins.S3BucketOrigin.withOriginAccessControl(bucket),
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
          functionAssociations: [
            { function: viewerRequest, eventType: cloudfront.FunctionEventType.VIEWER_REQUEST },
          ],
        },
        errorResponses: [403, 404].map((httpStatus) => ({
          httpStatus,
          responseHttpStatus: 404,
          responsePagePath: '/404.html',
          ttl: Duration.minutes(1),
        })),
      });

      new CfnOutput(this, 'BucketName', { value: bucket.bucketName });
      new CfnOutput(this, 'DistributionId', { value: distribution.distributionId });
      new CfnOutput(this, 'Url', { value: `https://${distribution.distributionDomainName}` });
    }
  }
}
