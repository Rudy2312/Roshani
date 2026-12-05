---
trigger: task_completed
---

After every task completes, commit all changes and push to GitHub so Vercel auto-deploys.

Run these commands in the workspace root (`c:\Users\rudra\OneDrive\Documents\roshani`):

```
git add -A
git commit -m "feat: <task title from completed task>"
git push origin main
```

Use the completed task's title as the commit message subject. If `git push` fails due to upstream changes, run `git pull --rebase origin main` first, then push again.
