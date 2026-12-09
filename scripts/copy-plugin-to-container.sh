#!/bin/bash

# Copies an existing production build into a running local BBB container.
# Usage: ./scripts/copy-plugin-to-container.sh [containerName]

set -e

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
PLUGIN_ROOT=$(cd "$SCRIPT_DIR/.." && pwd)

if [ -f "$PLUGIN_ROOT/.env" ]; then
  set -o allexport
  # shellcheck source=/dev/null
  source "$PLUGIN_ROOT/.env"
  set +o allexport
fi

PLUGIN_NAME=$(cd "$PLUGIN_ROOT" && node -pe "require('./package.json').name")
CONTAINER_NAME=${1:-$LOCAL_CONTAINER_NAME}

if [ -z "$CONTAINER_NAME" ]; then
  echo "Container name is not provided. Pass it as an argument or set LOCAL_CONTAINER_NAME in .env."
  exit 1
fi

if ! docker ps -q --filter "name=^/${CONTAINER_NAME}$" | grep -q .; then
  echo "Container '$CONTAINER_NAME' is not running. Exiting."
  exit 1
fi

if [ ! -d "$PLUGIN_ROOT/dist" ]; then
  echo "dist/ folder not found. Run 'npm run build-bundle' first."
  exit 1
fi

PLUGINS_PATH=/var/www/bigbluebutton-default/assets/plugins
PLUGIN_PATH="$PLUGINS_PATH/$PLUGIN_NAME"

docker exec "$CONTAINER_NAME" rm -rf "$PLUGIN_PATH"
docker exec "$CONTAINER_NAME" mkdir -p "$PLUGIN_PATH"
docker cp "$PLUGIN_ROOT/dist/." "$CONTAINER_NAME:$PLUGIN_PATH"

echo "Plugin copied to $CONTAINER_NAME:$PLUGIN_PATH"
echo "Manifest path: /plugins/$PLUGIN_NAME/manifest.json"
