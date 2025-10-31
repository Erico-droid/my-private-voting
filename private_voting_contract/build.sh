#!/bin/bash
set -e  # Exit immediately if a command fails

echo "🔨 Compiling contract..."
aztec-nargo compile

echo "⚙️ Postprocessing..."
aztec-postprocess-contract

echo "📦 Generating TypeScript..."

ARTIFACTS_DIR="../app/artifacts"

# 🧹 Clean up old artifacts if they exist
if [ -d "$ARTIFACTS_DIR" ]; then
  echo "🧹 Removing existing artifacts..."
  rm -rf "$ARTIFACTS_DIR"
else
  echo "ℹ️ No existing artifacts found."
fi

# 🏗️ Recreate directory
mkdir -p "$ARTIFACTS_DIR"

# 🧠 Generate new codegen artifacts
aztec codegen target --outdir "$ARTIFACTS_DIR"

echo "✅ Build complete! Artifacts available in $ARTIFACTS_DIR"
