#!/usr/bin/env bash
# 빌드 후 결과물(app/dist)을 저장소 루트로 복사 → GitHub Pages(main 브랜치 / root)가 그대로 서비스
set -e
cd "$(dirname "$0")"
npm ci || npm install
npm run build
cd ..
rm -rf assets classic index.html manifest.json icon-192.png icon-512.png
cp -r app/dist/. .
touch .nojekyll
echo "✅ 루트에 배포 파일 복사 완료 → git add -A && git commit && git push"
