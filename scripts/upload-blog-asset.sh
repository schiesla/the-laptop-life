#!/usr/bin/env bash
# Upload a local image to the standalone public asset bucket (see
# infra/asset-bucket/) for custom/AI-generated blog hero images — the ones
# that aren't hotlinked Unsplash photos and aren't real Amazon/manufacturer
# product photos (those stay hotlinked or emoji per the Content Roadmap's
# image rules).
#
# This bucket is intentionally separate from the amplify/ backend so its name
# and URLs stay stable across sandbox/develop/main forever — see the comment
# at the top of infra/asset-bucket/lib/asset-bucket-stack.ts.
#
# Usage:
#   scripts/upload-blog-asset.sh <local-file> <slug>-hero.jpg
#
# Prints the permanent public URL to use as the `image` field in
# src/data/drafts.ts / published.ts.

set -euo pipefail

BUCKET="laptop-life-assets-637423601964"
REGION="us-east-1"

LOCAL_PATH="${1:?Usage: $0 <local-file> <dest-filename.jpg>}"
DEST_NAME="${2:?Usage: $0 <local-file> <dest-filename.jpg>}"
DEST_KEY="public/blog/${DEST_NAME}"

case "$DEST_NAME" in
  *.jpg|*.jpeg) CONTENT_TYPE="image/jpeg" ;;
  *.png) CONTENT_TYPE="image/png" ;;
  *.webp) CONTENT_TYPE="image/webp" ;;
  *) echo "Unrecognized extension on $DEST_NAME (expected .jpg/.jpeg/.png/.webp)"; exit 1 ;;
esac

aws s3 cp "$LOCAL_PATH" "s3://${BUCKET}/${DEST_KEY}" --content-type "$CONTENT_TYPE"

echo ""
echo "Public URL:"
echo "https://${BUCKET}.s3.${REGION}.amazonaws.com/${DEST_KEY}"
