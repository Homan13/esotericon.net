#!/usr/bin/env bash
# Publishes or removes the demo site (site/demo/) at its own CloudFront address, separate
# from the real site. Uses your local AWS credentials, e.g. AWS_PROFILE=esotericon.
#
#   npm run demo:deploy    build the demo, create or update the demo stack, upload, print the link
#   npm run demo:destroy   delete the demo stack, its buckets and their contents
set -euo pipefail
cd "$(dirname "$0")/.."

cdk() { npm run --silent cdk -w @esotericon/infra -- "$@" -c demo=true; }

case "${1:-}" in
  deploy)
    npm run --silent build:demo -w @esotericon/site
    cdk deploy EsotericonDemo --require-approval never --outputs-file demo-outputs.json
    outputs=infra/demo-outputs.json
    aws s3 sync site/dist-demo-2028 "s3://$(jq -r '.EsotericonDemo.BucketName' "$outputs")" \
      --delete --only-show-errors
    aws cloudfront create-invalidation \
      --distribution-id "$(jq -r '.EsotericonDemo.DistributionId' "$outputs")" --paths '/*' \
      --query 'Invalidation.Id' --output text >/dev/null
    echo
    echo "Demo site: $(jq -r '.EsotericonDemo.Url' "$outputs")"
    echo "(2028 is the current conference; 2026 is under Past conferences.)"
    ;;
  destroy)
    cdk destroy EsotericonDemo --force
    ;;
  *)
    echo "Usage: scripts/demo.sh deploy|destroy" >&2
    exit 1
    ;;
esac
