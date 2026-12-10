# MistWalker Project Guidelines & Architecture (v3.2 Test Lab / v3.0 Stable Prod)

## Environments

| Role | Platform | URL / Service | Branch | When |
|------|----------|---------------|--------|------|
| **Test Lab (Active — MistWalker 3.2 2D)** | Render | `https://mistwalker.onrender.com/` (`srv-db93bu3bc2fs73cn795g`) | `v3.2` | **Every update, automatically** |
| **Stable Production (Frozen — MistWalker 3.0)** | Railway | `https://mistwalker-production.up.railway.app` (Project `ba24215a-6151-425d-8149-876ad1313446`, Env `a7456b95-0d09-44ed-a154-a16cd1092b04`, Service `e22a736a-af84-4813-869c-74f19c8fe0aa`) | `railway-prod` (from `v3.1`) | **NEVER unless the user explicitly instructs it** |

- **Active Branch**: `v3.2` (branched from stable `v3.1` / `railway-prod`). All MistWalker 3.2 2D work is performed on `v3.2` and deployed only to Render.
- **Stable Branch**: `railway-prod` (and `v3.1`) remain frozen on stable MistWalker 3.0 until the user explicitly requests a Railway promotion.

> [!NOTE]
> The Enterprise Beta multi-tenant edition (`enterprise-multi-dm`) and its cloud service (`srv-dbhqc7afngtc73cau1i0`) have been decommissioned and archived. History is preserved in Git tag `archive/enterprise-beta-snapshot` and `docs/archive/PENDING_ENTERPRISE_PATCHES_ARCHIVE.md`.

---

## Render Test Lab Deployment Workflow (Mandatory Rule)

**Rule**: Every verified update/change MUST be committed to `v3.2`, pushed to `origin/v3.2`, and deployed directly to the **Render Test Lab** (`https://mistwalker.onrender.com/`) automatically after build verification. Do not leave verified updates local-only.

1. **Active Branch**: `v3.2`.
2. **Build Verification**: `cmd.exe /c "npm run build"` must succeed with zero TypeScript or bundling errors.
3. **Commit & Push**:
   - Commit to `v3.2` and push `origin/v3.2`.
4. **Deploy to Render (Test Lab)**:
   - Run `node scripts/deploy.js --prod` (targets `srv-db93bu3bc2fs73cn795g`, which tracks `v3.2`).
5. **Health Check**: Confirm `https://mistwalker.onrender.com/` returns HTTP 200 and serves the new bundle.

---

## Railway Stable Production Rule (Mandatory Gate)

**NEVER deploy to Railway, push to `railway-prod` or `v3.1`, or trigger any Railway redeploy unless the user explicitly instructs it in that moment.**

- Changes made here affect **Render Test Lab (`v3.2`) ONLY** until the user explicitly states otherwise.
- Passing tests on Render is NOT permission to deploy to Railway.
- Only when explicitly instructed by the user to promote to Railway:
  1. Sync the approved commit to `railway-prod` (`git push origin v3.2:railway-prod` or fast-forward merge).
  2. Trigger Railway redeploy from the pushed commit SHA (never `railway up`, which fails with `413 Payload Too Large` due to local `uploads/`):
     `cmd.exe /c "railway redeploy -p ba24215a-6151-425d-8149-876ad1313446 -e a7456b95-0d09-44ed-a154-a16cd1092b04 -s e22a736a-af84-4813-869c-74f19c8fe0aa --commit <SHA> -y"`
  3. Confirm HTTP 200 on `https://mistwalker-production.up.railway.app`.
