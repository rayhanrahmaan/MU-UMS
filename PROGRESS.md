# Progress

| Step | Scope | Status |
| --- | --- | --- |
| 1 | Foundation, login and academic setup | In progress |
| 2 | Class routine and course registration | Not started |
| 3 | Live QR attendance and results | Not started |
| 4 | CGPA planner, transcript and admit card | Not started |
| 5 | Auto routine, dashboards and release | Not started |

## Decisions

- npm workspaces: `shared` ships TypeScript source. Vite, tsx and esbuild compile it.
- `npm run build` type-checks all three workspaces in parallel, then bundles server and client.
