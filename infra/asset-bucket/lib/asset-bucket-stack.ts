import { Stack, StackProps, RemovalPolicy, CfnOutput } from 'aws-cdk-lib';
import { Bucket, BlockPublicAccess } from 'aws-cdk-lib/aws-s3';
import { Effect, PolicyStatement, AnyPrincipal, ArnPrincipal } from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

// The interactive AWS SSO role used for hands-on admin work (deploys, seeding,
// and now asset uploads) against this account — see amplify-admin in
// scripts/.env.local-adjacent docs. Granted write access below since IAM
// read (GetRole/ListRoles) is denied for this role, so it can't self-discover
// this ARN; it was confirmed manually via the AWS Console.
const ADMIN_ROLE_ARN =
  'arn:aws:iam::637423601964:role/aws-reserved/sso.amazonaws.com/AWSReservedSSO_amplify-policy_4b4892b4eb807830';

/**
 * Standalone public asset bucket for The Laptop Life's custom blog images
 * (hero photos we generate/own ourselves — not Unsplash hotlinks, not real
 * Amazon/manufacturer product photos, which stay hotlinked or emoji per the
 * site's Content Roadmap image rules).
 *
 * Deliberately NOT part of the amplify/ backend: Amplify Storage buckets are
 * provisioned per branch/sandbox, so a bucket defined there gets a different
 * name in every environment and disappears if that environment's stack is
 * ever torn down. This stack is separate and permanent (RemovalPolicy.RETAIN)
 * so the same bucket name — and the same image URLs stored in published.ts —
 * stay valid across sandbox, develop, and main forever.
 */
export class AssetBucketStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const bucket = new Bucket(this, 'AssetBucket', {
      bucketName: `laptop-life-assets-${this.account}`,
      removalPolicy: RemovalPolicy.RETAIN,
      blockPublicAccess: new BlockPublicAccess({
        blockPublicAcls: true,
        ignorePublicAcls: true,
        blockPublicPolicy: false,
        restrictPublicBuckets: false,
      }),
    });

    bucket.addToResourcePolicy(
      new PolicyStatement({
        sid: 'PublicReadForBlogImages',
        effect: Effect.ALLOW,
        principals: [new AnyPrincipal()],
        actions: ['s3:GetObject'],
        resources: [`${bucket.bucketArn}/public/*`],
      })
    );

    bucket.addToResourcePolicy(
      new PolicyStatement({
        sid: 'AdminWriteForBlogImages',
        effect: Effect.ALLOW,
        principals: [new ArnPrincipal(ADMIN_ROLE_ARN)],
        actions: ['s3:PutObject', 's3:DeleteObject'],
        resources: [`${bucket.bucketArn}/public/*`],
      })
    );

    new CfnOutput(this, 'BucketName', { value: bucket.bucketName });
    new CfnOutput(this, 'BucketRegion', { value: this.region });
  }
}
