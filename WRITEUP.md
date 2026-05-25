# Reasoning Write-Up

## Three Trade-offs

**1. Shared evaluator package vs. duplicating logic**
The eligibility evaluator lives in `packages/shared` as a pure function, imported by both the API (for server-side evaluation) and the test suite (for 100% branch coverage without spinning up any framework). The cost is a slightly more complex monorepo setup. The benefit is a single source of truth — the rules cannot drift between frontend and backend, and the evaluator is maximally testable.

**2. Server-authoritative branching vs. client-only branching**
The backend re-runs the branching logic on every `POST /api/session/answer`, not just the frontend. This costs an extra round-trip but prevents state tampering and ensures the persisted session matches the actual form schema. The frontend also runs branching locally (from the shared schema) for instant navigation, so the UX isn't penalised.

**3. URL-per-screen routing vs. single-page state**
Using `/form/[screen]` as the URL means every screen is a distinct URL. This costs a Next.js router push per answer but buys browser-back-button support, the Playwright mid-flow refresh spec works naturally, and any screen can be deep-linked. An alternative (single `/form` page with local state) would be simpler but break the refresh requirement.

## What I'd Do Differently With Another Week

- **Property-based tests** on the evaluator using `fast-check` to discover boundary combinations I didn't think to hand-write.
- **Input validation on the API** (`class-validator` + `ValidationPipe` on `AnswerDto`) — currently missing, a proper production API would reject malformed payloads.
- **Optimistic UI** — pre-apply the branch client-side before the API responds, then reconcile. Currently the user sees a brief loading state on each screen.
- **Accessibility audit** with `axe-core` integrated into Playwright to catch WCAG regressions automatically.

## AI Tools Used

Used **Windsurf Cascade** throughout. It was most productive for:
- Scaffolding the monorepo boilerplate (package.json files, tsconfig inheritance, docker-compose).
- Writing the repetitive but correctness-critical evaluator test cases — I reviewed and corrected several boundary conditions.
- Generating the Playwright helpers and spec structure.

It slowed me down on:
- NestJS module wiring — the generated code occasionally mixed `@nestjs/common` patterns incorrectly and needed manual correction.
- Zustand `persist` typing with strict TypeScript — the generated types needed manual adjustment.

The signal I aimed for: AI handled the scaffolding, I owned the logic correctness and the spec ambiguity resolutions.

## Spec Ambiguities and Resolutions

**1. GLP-1 receptor agonist: Ineligible vs. Clinical Review**
Screen 10 branch logic says *"Requires Clinical Review — Already On Therapy"*. The Rules Summary says *"Immediate Ineligibility: GLP-1 receptor agonist selected"*. These directly contradict. Resolution: Screen-level spec wins (it's more specific). Outcome is Clinical Review. Rationale: a patient already on GLP-1 therapy deserves clinical evaluation, not a blanket rejection — it may be a different formulation, dose, or indication.

**2. Blood pressure as a multi-select checkbox**
Blood pressure is a single clinical reading, but the form presents it as a checkbox (multiple selections). Selecting "Normal" and "Hypertensive Crisis" simultaneously is physically impossible. Resolution: the evaluator uses the highest-severity selection. This is documented in the edge-case E2E spec (`edge-cases.spec.ts`), which serves as the explicit decision record.

**3. "Daily alcohol + moderate/high risk factors"**
The spec does not define "moderate/high risk factors". Resolution: defined as any of the following: BMI ≥ 30, currently smoking, blood pressure at Stage 1 or above, or ≥ 2 comorbid conditions. This is a reasonable clinical proxy for elevated cardiovascular risk.

**4. Screen 4 (BMI) is "computed" — does the user see it?**
The spec says "15-screen form" but Screen 4 has no user prompt. Resolution: it auto-advances with a "Calculating BMI…" spinner. It counts toward progress but requires no user input.

**5. Age = 75 and BMI = 25 boundary values**
Spec says `> 75` triggers Clinical Review and `< 25` triggers Ineligible. Boundary values (75, 25) fall in the normal path. This is verified explicitly in the evaluator unit tests.
