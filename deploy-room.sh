#!/bin/zsh
# Deploys the PK XP site/ folder to the Vercel project "pk-xp-room".
set -e
cd "$(dirname "$0")"
vercel deploy site --prod --yes
