# Documentation

Everything that is not application source lives here. Nothing in this folder is
required to build or run the app.

## `case-studies/`

Long-form write-ups of how each area of the app was designed and built. Each one
exists as both HTML (open in a browser) and PDF (for sharing or printing).

| File | Covers |
| --- | --- |
| `overview.*` | The project as a whole — premise, stack, architecture |
| `all-modules.*` | Every feature module in one document |
| `habits-calendar.*` | The habit tracker and calendar in depth |
| `calc-life-settings.*` | The calculator, Life Journey and Settings screens |

## `design/`

| File | Covers |
| --- | --- |
| `wireframes-complete.html` | The full wireframe set, all screens |
| `wireframes-revised.html` | The earlier, narrower revision pass |

Open either directly in a browser.

## `development/`

| File | Covers |
| --- | --- |
| `roadmap.md` | The issue tracker and todo list the build was driven from, by severity |
| `dev-notes.md` | Running notes on what each module does and how it is wired |
| `audit-history.md` | Findings from the Semgrep / CodeQL / manual audit passes, and what was done about each |
| `design-spec.md` | The original design specification |
| `refactor-plan.md` | The over-engineering review and the cuts it proposed |

`design-spec.md` and `refactor-plan.md` were previously dated files under
`docs/superpowers/`; they are unchanged apart from the rename.

## `architecture/code-graph/`

Output from `graphify` — a call/dependency graph over
`lib/`.

| File | Covers |
| --- | --- |
| `GRAPH_REPORT.md` | Summary: node and edge counts, communities, freshness |
| `graph.html` | Interactive graph — open in a browser |
| `graph.json` | The raw graph, if you want to query it |
| `2026-08-07/` | A dated snapshot of an earlier run |

The graph is built from a specific commit and goes stale as `lib/` changes;
`GRAPH_REPORT.md` records which commit it came from. The `cache/` directory
beside these files is a content-addressed AST cache — regenerated on demand, so
it is not tracked in git.

---

See also [`../tools/figma-plugin/README.md`](../tools/figma-plugin/README.md)
for the Figma plugin that redraws every screen of the app as editable frames.
