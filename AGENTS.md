# LedgerPulse project instructions

## Development checks

- Use Node.js 22 or later. Run `npm ci` on a clean checkout, then `npm run typecheck`, `npm test`, `npm run build`, and `npm run preview` to verify a release. `npm run dev` builds the static site and starts the local server.
- Keep currency arithmetic in integer paise. Update balances only when a source identifies the allocation and the net amount agrees with the bank credit. Keep unreferenced matches open for review.
- Keep statement processing in the browser. Use synthetic records for tests and demos.

## Codex evidence workflow

Own evidence capture during project work that allows edits. Follow this workflow for every Codex model and session. Use the local working file `docs/evidence-notes.md` to resume in-progress stages and [the evidence pack](EVIDENCE.md) to see which outcomes already have proof.

1. **Capture meaningful work as it happens.** Add a short entry to `docs/evidence-notes.md` when Codex helps establish a finding, make a design decision, deliver a working change, catch a bug, or verify an outcome. Record the date, stage, Codex capability, actual model and reasoning effort, outcome, why it mattered, and the strongest available proof. Record the entrant's decision when it is known. Use `Unknown` for unverified model or effort settings. Routine edits can stay in Git history.
2. **Check automatically before ending each project task or handing it off.** Review the work and update any missing notes. When a stage has both the outcome below and verifiable proof, update its section in `EVIDENCE.md` in the same change. For an in-progress stage, leave the evidence in the working notes with the remaining check. Revisit a completed entry when later work materially changes its outcome or proof.
3. **Choose the stage based on what the artifact proves.** Stages can overlap. Use the strongest proof for each outcome. The same change can support several stages when each link demonstrates something distinct, such as the implementation, a regression test result, and the CI run that executes it.
4. **Keep the pack readable and safe to publish.** Summarize what Codex did, why it mattered, and how a judge can verify it. Aim for one to three strong artifacts per stage. Prefer commit-pinned links where available and repository paths for work in progress. Use public sources and redacted excerpts, and record only observed results. Before submission, check the pack and its proof links from a signed-out browser.

| Stage | Outcome that earns an evidence pack update |
| --- | --- |
| Understand | A concrete user problem, its audience, and a source or example showing the problem. |
| Plan | A documented design decision, its rationale, and testable acceptance criteria. |
| Build | A working feature exercised through its normal entry point. |
| Test | A reproducible check with an observed result that verifies important behavior. |
| Review | A review with its scope, findings, and their disposition. Record the checks when a review finds no issues. |
| Document | Instructions someone can follow, with the documented commands or steps verified. |
| Ship | A live URL or runnable release verified from a clean environment. |
| Automate | A check connected to an automatic trigger, with a recorded run and observable result. |
