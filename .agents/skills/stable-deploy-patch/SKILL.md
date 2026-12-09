---
name: stable-deploy-patch
description: Automates the MistWalker v3.1 Railway deployment workflow. Verifies compilation (npm run build), pushes to origin/v3.1 and origin/railway-prod, triggers the Railway deployment, and verifies live health on https://mistwalker-production.up.railway.app.
---

# MistWalker Railway Deploy Skill (v3.1)

Use after completing any change on `v3.1`. **Railway (`https://mistwalker-production.up.railway.app`)** is the primary deployment target for every update. Do not deploy to Render unless explicitly requested.

## Pre-checks
1. `git branch --show-current` must be `v3.1`.
2. Keep unrelated uncommitted working files intact.

## Steps

### 1. Build
```sh
cmd.exe /c "npm run build"
```
> [!IMPORTANT]
> On any failure, halt. Do not push broken code.

### 2. Push `v3.1` and `railway-prod`
```sh
git push origin v3.1
git push origin v3.1:railway-prod
```

### 3. Deploy to Railway
Use `railway redeploy` against the pushed commit SHA (never `railway up`, which fails with `413 Payload Too Large` due to local `uploads/`):
```sh
cmd.exe /c "railway redeploy -p ba24215a-6151-425d-8149-876ad1313446 -e a7456b95-0d09-44ed-a154-a16cd1092b04 -s e22a736a-af84-4813-869c-74f19c8fe0aa --commit <SHA> -y"
```

### 4. Health check
Confirm `https://mistwalker-production.up.railway.app/` returns HTTP 200 and serves the updated bundle.
