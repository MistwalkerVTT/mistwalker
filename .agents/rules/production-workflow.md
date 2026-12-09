# MistWalker Production Workflow & Conversation Hygiene Rule

## 1. Production Target
MistWalker deploys directly to **Railway** by default on every verified update:
- **Active Branch**: `v3.1` (synced to `railway-prod`)
- **Live URL**: `https://mistwalker-production.up.railway.app`
- **Railway Project / Env / Service**: `ba24215a-6151-425d-8149-876ad1313446` / `a7456b95-0d09-44ed-a154-a16cd1092b04` / `e22a736a-af84-4813-869c-74f19c8fe0aa`

---

## 2. Conversation Hygiene & Single Responsibility
To keep agent conversations fast and token usage lean:
- **Focused Scope**: Dedicate each conversation to a specific feature, bugfix, or tactical optimization on `v3.1`.
- **Pre-Flight Check**: Always verify the current branch with `git status` before beginning work.
- **Context Pruning**: Use `/compact` when transitioning between debugging and deployment to clear out stale tool outputs.
- **Cross-Thread References**: Reference prior conversations via `@` mentions or link file paths instead of copying and pasting large logs.

---

## 3. Production Release Protocol
1. Compile and verify with `cmd.exe /c "npm run build"`.
2. Commit to `v3.1` and push `origin/v3.1` and `origin/railway-prod` (`git push origin v3.1:railway-prod`).
3. Deploy to Railway via `cmd.exe /c "railway redeploy -p ba24215a-6151-425d-8149-876ad1313446 -e a7456b95-0d09-44ed-a154-a16cd1092b04 -s e22a736a-af84-4813-869c-74f19c8fe0aa --commit <SHA> -y"`.
4. Verify HTTP 200 on `https://mistwalker-production.up.railway.app`.
