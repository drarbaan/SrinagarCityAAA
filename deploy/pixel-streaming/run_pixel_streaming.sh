#!/usr/bin/env bash
set -euo pipefail

# Launch packaged UE 5.8 SrinagarCity binary with WebRTC Pixel Streaming enabled.
# Requires a packaged Linux/Windows UE5 build and a running SignallingWebServer on ws://127.0.0.1:8888.

BIN_PATH="${1:-./Saved/Linux/SrinagarCity.sh}"
SIGNALLING_URL="${SIGNALLING_URL:-ws://127.0.0.1:8888}"
RES_X="${RES_X:-1920}"
RES_Y="${RES_Y:-1080}"

if [[ ! -x "$BIN_PATH" ]]; then
  echo "Packaged UE5 binary not found at: $BIN_PATH"
  echo "Package Linux server/client from UE 5.8 first (see deploy/pixel-streaming/README.md)."
  exit 1
fi

exec "$BIN_PATH" \
  -RenderOffScreen \
  -PixelStreamingURL="$SIGNALLING_URL" \
  -PixelStreamingEncoderCodec=H264 \
  -PixelStreamingWebRTCMaxFps=60 \
  -PixelStreamingWebRTCMinBitrate=2000000 \
  -PixelStreamingWebRTCMaxBitrate=25000000 \
  -ResX="$RES_X" \
  -ResY="$RES_Y" \
  -AudioMixer \
  -Unattended
