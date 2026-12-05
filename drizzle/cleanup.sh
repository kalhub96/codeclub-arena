#!/bin/sh
# Removes the stray copies of the project that ended up inside drizzle/, scripts/ and src/ (a zip was unzipped into the wrong folder).
# Run from the project root, then: git commit -am "Remove stray copies"
JUNK="Caddyfile Dockerfile README.md api data docker-compose.yml docs drizzle drizzle.config.ts package-lock.json package.json scripts src tests tsconfig.json vercel.json vitest.config.ts webapp"
for d in drizzle scripts; do for x in $JUNK; do git rm -r -q -f --ignore-unmatch "$d/$x"; rm -rf "$d/$x"; done; done
for x in Caddyfile Dockerfile README.md api data docker-compose.yml docs drizzle drizzle.config.ts package-lock.json package.json src tests tsconfig.json vercel.json vitest.config.ts webapp; do git rm -r -q -f --ignore-unmatch "src/$x"; rm -rf "src/$x"; done
echo "Done. Kept: drizzle/*.sql + drizzle/meta, scripts/backup.sh, src/scripts."
