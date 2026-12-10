# MistWalker Production Workflow & Conversation Hygiene Rule

## 1. Environments & Target Gate
MistWalker separates its active 3.2 Test Lab from its frozen 3.0 Stable Production:

- **Active Test Lab (Default Target)**: **Render** (`https://mistwalker.onrender.com/`)
  - **Active Branch**: `v3.2`
  - **Render Service ID**: `srv-db93bu3bc2fs73cn795g`
  - Every verified update deploys automatically to Render.
- **Stable Production (FROZEN / Gated)**: **Railway** (`https://mistwalker-production.up.railway.app`)
  - **Stable Branch**: `railway-prod` (`v3.1`)
  - **Railway Project / Env / Service**: `ba24215a-6151-425d-8149-876ad1313446` / `a7456b95-0d09-44ed-a154-a16cd1092b04` / `e22a736a-af84-4813-869c-74f19c8fe0aa`
  - **NEVER push to `railway-prod` or `v3.1`, and NEVER deploy to Railway unless the user explicitly instructs it in that moment.**

---

## 2. Conversation Hygiene & Single Responsibility
To keep agent conversations fast and token usage lean:
- **Focused Scope**: Dedicate each conversation to a specific feature, bugfix, or tactical optimization on `v3.2`.
- **Pre-Flight Check**: Always verify the current branch with `git status` before beginning work (must be `v3.2`).
- **Context Pruning**: Use `/compact` when transitioning between debugging and deployment to clear out stale tool outputs.
- **Cross-Thread References**: Reference prior conversations via `@` mentions or link file paths instead of copying and pasting large logs.

---

## 3. Test Lab Release Protocol (Render — Automatic)
1. Compile and verify with `cmd.exe /c "npm run build"`.
2. Commit to `v3.2` and push `origin/v3.2`.
3. Deploy to Render Test Lab via `node scripts/deploy.js --prod`.
4. Verify HTTP 200 on `https://mistwalker.onrender.com/`.

## 4. Stable Production Promotion Protocol (Railway — Explicit User Approval Only)
Only execute when the user explicitly requests promoting `v3.2` to Railway production:
1. Push approved commit to `origin/railway-prod`.
2. Deploy to Railway via `cmd.exe /c "railway redeploy -p ba24215a-6151-425d-8149-876ad1313446 -e a7456b95-0d09-44ed-a154-a16cd1092b04 -s e22a736a-af84-4813-869c-74f19c8fe0aa --commit <SHA> -y"`.
3. Verify HTTP 200 on `https://mistwalker-production.up.railway.app`.
