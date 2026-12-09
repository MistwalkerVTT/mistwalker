# MistWalker Project Guidelines & Architecture (v3.1)

## Environments

| Role | Platform | URL / Service | When |
|------|----------|---------------|------|
| **Primary / Production** | Railway | `https://mistwalker-production.up.railway.app` (Project `ba24215a-6151-425d-8149-876ad1313446`, Env `a7456b95-0d09-44ed-a154-a16cd1092b04`, Service `e22a736a-af84-4813-869c-74f19c8fe0aa`, branch `railway-prod`) | **Every update, automatically** |
| **Legacy / Fallback** | Render | `https://mistwalker.onrender.com/` (`srv-db93bu3bc2fs73cn795g`) | Only if explicitly requested |

- **Active Branch**: `v3.1`. All work is performed on `v3.1`, synced to `railway-prod`, and deployed to Railway automatically.

> [!NOTE]
> The Enterprise Beta multi-tenant edition (`enterprise-multi-dm`) and its cloud service (`srv-dbhqc7afngtc73cau1i0`) have been decommissioned and archived. History is preserved in Git tag `archive/enterprise-beta-snapshot` and `docs/archive/PENDING_ENTERPRISE_PATCHES_ARCHIVE.md`.

---

## Railway Deployment Workflow (Mandatory Rule)

**Rule**: Every verified update/change MUST be committed to `v3.1`, pushed to `origin/v3.1`, synced/pushed to `origin/railway-prod`, and deployed directly to **Railway** (`https://mistwalker-production.up.railway.app`) automatically after build verification. Do not leave verified updates local-only, and do not deploy to Render unless the user explicitly asks.

1. **Active Branch**: `v3.1`.
2. **Build Verification**: `cmd.exe /c "npm run build"` must succeed with zero TypeScript or bundling errors.
3. **Commit & Push**:
   - Commit to `v3.1` and push `origin/v3.1`.
   - Update `railway-prod` to match `v3.1` and push `origin/railway-prod` (e.g., `git push origin v3.1:railway-prod`).
4. **Deploy to Railway**:
   - Trigger Railway redeploy from the pushed commit SHA (never `railway up`, which fails with `413 Payload Too Large` due to local `uploads/`):
     `cmd.exe /c "railway redeploy -p ba24215a-6151-425d-8149-876ad1313446 -e a7456b95-0d09-44ed-a154-a16cd1092b04 -s e22a736a-af84-4813-869c-74f19c8fe0aa --commit <SHA> -y"`
5. **Health Check**: Confirm `https://mistwalker-production.up.railway.app` returns HTTP 200 and serves the new bundle.
