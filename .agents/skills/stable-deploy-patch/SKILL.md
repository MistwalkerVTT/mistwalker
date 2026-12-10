---
name: stable-deploy-patch
description: Automates the MistWalker v3.2 Render Test Lab deployment workflow. Verifies compilation (npm run build), pushes to origin/v3.2, triggers the Render Test Lab deployment, and verifies live health on https://mistwalker.onrender.com/. Never touches Railway production unless explicitly instructed.
---

# MistWalker Render Test Lab Deploy Skill (v3.2)

Use after completing any change on `v3.2`. **Render (`https://mistwalker.onrender.com/`)** is the active Test Lab deployment target for every update. **NEVER push to `railway-prod` or deploy to Railway unless the user explicitly instructs it.**

## Pre-checks
1. `git branch --show-current` must be `v3.2`.
2. Keep unrelated uncommitted working files intact.

## Steps

### 1. Build
```sh
cmd.exe /c "npm run build"
```
> [!IMPORTANT]
> On any failure, halt. Do not push broken code.

### 2. Push `v3.2`
```sh
git push origin v3.2
```
> [!CAUTION]
> Do NOT push to `railway-prod` or `v3.1`. Railway hosts frozen stable MistWalker 3.0.

### 3. Deploy to Render Test Lab
```sh
node scripts/deploy.js --prod
```

### 4. Health check
Confirm `https://mistwalker.onrender.com/` returns HTTP 200 and serves the updated bundle.
