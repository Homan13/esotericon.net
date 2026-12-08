import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as s3 from 'aws-cdk-lib/aws-s3';
import type { Construct } from 'constructs';
import { fileURLToPath } from 'node:url';

/** The demo conferences in site/demo/content, one CloudFront address each. */
export const DEMO_YEARS = [2026, 2028] as const;

/**
 * Throwaway demo sites for showing colleagues conference mode, separate from the real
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

    for (const year of DEMO_YEARS) {
      const bucket = new s3.Bucket(this, `Bucket${year}`, {
        blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
        encryption: s3.BucketEncryption.S3_MANAGED,
        enforceSSL: true,
        versioned: true,
        removalPolicy: RemovalPolicy.DESTROY,
        autoDeleteObjects: true,
      });

      const distribution = new cloudfront.Distribution(this, `Distribution${year}`, {
        comment: `Esotericon ${year} demo`,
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

      new CfnOutput(this, `BucketName${year}`, { value: bucket.bucketName });
      new CfnOutput(this, `DistributionId${year}`, { value: distribution.distributionId });
      new CfnOutput(this, `Url${year}`, {
        value: `https://${distribution.distributionDomainName}`,
      });
    }
  }
}
