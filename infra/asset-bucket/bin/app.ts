import { App } from 'aws-cdk-lib';
import { AssetBucketStack } from '../lib/asset-bucket-stack';

const app = new App();
new AssetBucketStack(app, 'LaptopLifeAssetBucket', {
  env: { account: '637423601964', region: 'us-east-1' },
});
