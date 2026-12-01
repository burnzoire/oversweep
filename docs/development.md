# Solo development workflow

One owner, one scoped task, one reviewable PR. Use existing agent sessions,
[Copilot profiles](copilot-agents.md), Issues and Actions; no orchestration service.

## Start without a readiness ceremony

The owner's task assignment authorises the stated scope. An agent checks actual
inputs/dependencies, writes a short plan and starts. It can move Backlog straight
to In Progress; Ready is optional. Missing labels, Project fields, milestone objects
or a separate ADR acceptance are never blockers. If tracking write access is
unavailable, record the proposed update in the PR and continue useful work.

Planning issues remain planning-only. A task to implement a feature authorises that
implementation; a task to define contracts does not. Ask about missing information
only when it changes the work materially. Do not add serial approvals for plan,
stack, spike and implementation inside an already authorised task.

## One feature, one delivery owner

Research, plan, implement, test, independently review and fix are internal phases
of one feature assignment and one PR. The delivery agent handles each phase and
may invoke optional planner/reviewer specialists when the runtime provides that
capability. No separate research, planning or implementation issue is required.
A short issue/PR plan suffices; move from it into code within the assigned scope.

Use a separate research task only when explicitly requested or the unresolved
feasibility/input prevents implementation. Report the concrete blocker and keep
unaffected work moving. Do not manufacture phase dependencies from legacy tickets.
The initial Case III port was delivered through [#28 / PR #29](https://github.com/burnzoire/oversweep/pull/29).
Historical #5–#7, deleted issue #20 and PR #19 findings are inputs, not separate
approval stages or active prerequisites.

## Decisions and checks

Make routine reversible technical decisions within scope and record the choice,
reason and significant tradeoff in the issue or PR. Existing architecture notes
provide working defaults; ADR files are optional durable notes. Consult the owner
for product-scope changes, new costs/services or material access/security choices.
Local technical experiments can be part of an authorised implementation task;
there is no separate spike approval process.

Work on a fresh branch from current main. Self-review the diff and run relevant
checks on the final revision. For this phase use `python3 scripts/check_docs.py`.
Later implementation adds lint/type/schema, model/component, production-build and
browser checks as appropriate. Record what passed and any skipped checks/reasons.
UI changes need representative desktop/tablet/mobile and keyboard verification;
model changes need independent numerical cases and boundary/error tests.

Request fresh-context agent review for substantive code, models and workflow
changes. Give the reviewer the issue, diff/revision and evidence, not a desired
verdict. Resolve findings and review material fixes. Routine documentation does
not require a separate reviewer. If fresh review is unavailable, disclose it for
the owner's PR review; do not fabricate independence or halt routine progress.
Rendered Markdown inspection is useful for layout changes; plain text instructions
do not need a separate visual approval. Disclose checks not performed.

## One owner review at the PR

The PR explains outcome, issue, decision rationale, checks and genuine remaining
risks. Keep it draft for unfinished work or actual blockers, not merely because an
optional process field or document-rendering check is missing. The owner reviews
the concrete change and approves merge. An owner-approved merge to main triggers
the existing Pages workflow; do not merge, manually dispatch, change hosting
settings or publish content without the applicable explicit approval. Engineering
deployment does not itself authorize aviation-content publication.

Content standards require applicable primary sources, independently derived model
cases and independent fresh-context aviation SME agent review for validation.
No human aviation reviewer is required. The delivery agent owns source research,
SME/UX/code review, corrections and re-review through one release-ready PR.
Content without that evidence remains unvalidated and excluded from publication.

### Experience publication

Every trainer or interactive experience is registered once in
`src/data/experiences.json`. The Manual, Training Library, Manual route, trainer
frame, asset routes and output checks all read that registry; no check names a
specific experience. Each entry declares `publication` separately from `maturity`:

- `published` ships in normal production builds. `npm run check` fails unless the
  Manual route, trainer frame, every listed asset and the subject and Training
  Library listings are emitted and carry the registered id and revision. The
  registered maturity is internal: the check fails if a page shows it.
- `unlisted` ships only its direct `experiences/<slug>/` frame and declared assets in normal and review builds. It must include `noindex,nofollow`, and cannot create a Manual wrapper or appear in Manual, Training Library or homepage counts. This is public-by-URL, **not access control**: use only for owner-approved experimental content, never private information. Existing generated-output checks enforce route and link exclusion. The owner must explicitly approve publication of the direct URL before merging.
- `excluded` ships only in explicit local review builds
  (`OVERSWEEP_REVIEW_TRAINERS=1 npm run check:review`). The production check fails
  if any output file references it.

An asset whose name has a folder in it, such as
`lessons/shared/instruments.mjs` or `styles/instrument-panel.css`, is shared
site code read from that path under `src/` (only `lessons/` and `styles/`)
and served at the same path under the frame, so a trainer can import the
Manual's own figure modules and their relative imports still resolve. List
every module in the import chain, and reference each from the frame (for
example with `<link rel="modulepreload">`).

The frame route gives each asset link a content hash (`app.js?v=…`) and adds
an import map that does the same for module imports, so a browser holding the
previous deploy's scripts (GitHub Pages lets it cache them for ten minutes)
always loads a matching set. Write plain relative links in the frame's HTML;
the hash is added at build time.

An entry's optional `launch` says how the Manual page presents it. The default,
`embed`, requires an `<iframe>` of the trainer frame. `window` is for experiences
too busy to share a page: the Manual page must link to the frame with
`target="_blank"` and `data-experience-launch`, and must contain no `<iframe>`.

### Module publication

Reference modules without a trainer are registered in `src/data/modules.json`
with the same `publication` and `maturity` fields. The subject listing, the
module route and `scripts/check_modules.mjs` read that registry; no check names
a specific module. A published module must emit its page and subject listing
with the registered id and revision, without the maturity label, and its page must contain no
`<iframe>` or trainer launch link. Excluded modules follow the experience rules
above. A module that has a trainer stays in `experiences.json` under `module`.

Set `addedAt` to the first public release timestamp in UTC (`YYYY-MM-DDTHH:mm:ssZ`)
on each published module registry entry. For a module with a trainer, set it on the
experience entry beside `publication`. The Manual homepage uses it to list
recent modules and procedures. Set the same field in `src/data/aircraft-procedures.ts` when
a procedure first becomes `public-preview`. Historical timestamps come from
the first public commit on main. Keep the timestamp when revising an entry.

Setting an entry to `published` is an owner publication decision for the exact
revision; record it in the PR. Publication does not change maturity: a Drafted
experience stays Drafted in the registry, and Technically Validated still requires
the content-standard evidence and independent SME review. Maturity is never
shown to readers; the legal page carries the site-wide disclaimer. The `Aviation SME
review gate` remains a separate check on trainer and content changes; see
[reading and passing the SME gate](copilot-agents.md#reading-and-passing-the-sme-gate),
including the owner-only `sme-override` label.

Require `verify` from `Application checks` and `Aviation SME review gate` in the
`main` ruleset, alongside foundation checks. This code change does not configure
branch protection. Independent browser UX automation is still missing.

The optional [aviation SME reviewer](copilot-agents.md#aviation-sme-review)
reports evidence-backed findings and unresolved sources without editing or
approving content. Re-review material corrections at the new revision. Automated
review alone does not change maturity: the delivery agent records validation
only after the content-standard evidence and independent review gates are met.

Complete means delivered scope, applicable checks and review, and authorised merge.
No estimated percentages. Record actual blockers and the smallest next action;
continue unaffected work. Do not close an issue just because a PR was opened.
