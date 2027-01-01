# The plan step

The second play on the [front door](../README.md#2-plan-then-the-plan-read). When it is done, three things are true: the plan is short, its facts were checked in the real code and rules, and somebody who didn't write it has read it cold. How Claude gets there is its call. This page holds what has worked and the traps.

## When it runs

- **For sizable work** (new logic, or work that takes more than one session: [the full line](../principles.md#how-we-work)), after the brief and before the build. Claude starts it without being asked, and START HERE names it until it has run.
- **When you ask:** "plan <the work>".
- **One build to a session.** When several sizable builds get a go at once, each gets a fresh session that runs its own steps.
- **With room in the window.** A session already well into its window hands the plan step to the next session instead of starting it.

## Look first

Most of a plan's value is in this part. On three plans compared with their shortcut drafts, looking into the code and the rules found seven of the nine faults that were worse than minor ([insight 029](../docs/insights/029-thirteen-times-the-helpers-bought-a-plan-that-lost-the-faults-that-decided-it-were-found-by-a-few-close-reads-of-the-code-and-the-whole-plan.md)).

- **Open the code the job touches,** every caller included, and the outside rules it depends on, at their source.
- **Work one real case through it by hand,** start to finish.
- **Run what can be run.** When the plan rests on a guess that can be tested cheaply (a count, a rule, a layout that has to fit), test it before the build counts on it.
- Helpers that look write their reports to a file and reply in about five lines.

## Write it short

- It holds decisions, not pre-written code: what gets built, the steps in an order that can be built, how each step is shown to work, and Briggsy's calls with a recommended answer.
- It goes in the project's own `docs/plans/`.
- Short is safer. The three drafts compared ran 170 to 235 lines; rewriting them at about two to four times that length put 65 new faults into them.

## The plan read

Somebody who never saw the planning reads the whole plan cold and opens the code it cites. Today that is three blind readers, each with one lens:

- **The builder:** could I build this alone, and where would I take a wrong turn?
- **The rules:** are its rules, facts, numbers and cited code right?
- **The owner:** is it the right size, with your calls put to you with a recommended answer, and is the problem real?

Each returns the plan's faults with their line numbers and a grade (`blocks`, `misleads` or `minor`), and says whether it would build from the plan.

**Where a wrong number can look right on the screen** (The Back Nine's money math), every number in the plan is also worked out by somebody who didn't come up with it, from the outside source and never from our own engine's formula. The rules reader does this, and its report shows the working wherever its number differs from the plan's.

How Claude launches them:

1. Copies [plan-readers.workflow.js](../plan-readers.workflow.js) into the session's scratchpad. The Workflow tool runs a script only from there or from the folder the session started in.
2. Makes sure the last message you typed holds nothing that would steer the readers: every Workflow helper is shown it.
3. Launches it with `{ request, plan: { path, lastLine }, entry, brief }`: the job word for word as the planner got it, the plan's absolute path and its last line with text, and, when there are any, where the job comes from and the brief the planner was given.

The Workflow tool runs only in a session with a Workflow opt-in (ultracode confirmed on by the system, or your own ask). In one without it, Claude starts the same three readers as plain helper agents, Opus at xhigh, each given the script's prompt for its lens and its answer shape.

The result opens with an index, one line per fault, because the completion notice shows only the start of a long result. Three readers cost about 0.7M to 1M helper tokens and usually take 10 to 15 minutes.

## What happens to the faults

Claude checks every fault against the code, then sorts them ([insight 028](../docs/insights/028-a-plans-builder-reads-only-the-plan-a-finding-left-in-a-commit-message-is-invisible-and-one-folded-into-an-existing-test-costs-less.md)):

- **The real ones a builder would hit get fixed in the plan:** those graded `blocks` (the build can't go on as written) or `misleads` (a builder who follows it builds the wrong thing). A fault left only in a commit message is invisible to the builder, who reads the plan.
- **The `minor` ones are listed in the plan,** not folded into its units. Folding every finding into the unit it touches packs the unit until its builder misreads it.
- **A unit that fixes crowd is rewritten as numbered steps,** instead of growing its paragraph.

The plan's commit message holds the request word for word, names the fixes and says what ran, such as "planned and read by three blind readers". The build starts only once the plan's history shows the read.

## If Claude uses `ce-plan`

The compound-engineering plugin's `ce-plan` is one way to do this step. Once it has written the plan it goes on by itself into a deepening pass and its own plan check, 8 to 10 helpers for each of the three plans compared, and it calls that check mandatory. So it fits a job that is worth that much checking, and not the usual one. What to ask it for:

- **The plan's path,** inside the project's own `docs/plans/`. Otherwise the plugin puts its plans folder at the top of the whole repo.
- **Opus and an effort level for every helper.** Otherwise it sends some of them to cheaper models.
- **No scope question to you** (`confirm:auto`), and **a stop after its check.** Never put "then build it" in the request: it goes on and does that.
- **A new full run, when a draft is already at the path.** Say the draft is source material only. Otherwise it takes its short "resume" route and patches the draft.

Its traps are in [landmines, the CE plugin](../docs/landmines.md#the-ce-plugin).

## Never start ce-work

When `ce-plan` offers its next steps, Claude never picks "Start ce-work". The plugin's `ce-work` build skill puts the work on a new branch before its first edit, without asking, and every session shares one copy of this repo on main. The build is Claude's own ([front door, step 3](../README.md#3-build)).

## Where it lives

- The readers: [plan-readers.workflow.js](../plan-readers.workflow.js) in the playbook folder.
- `ce-plan`: a skill of the compound-engineering plugin, under `~/.claude/plugins/`. The plugin's settings for this repo, with its review pass by another company's model switched off, are in [.compound-engineering/config.yaml](../../.compound-engineering/config.yaml).
- Lessons behind the rules: why looking and reading beat more reviewers ([insight 029](../docs/insights/029-thirteen-times-the-helpers-bought-a-plan-that-lost-the-faults-that-decided-it-were-found-by-a-few-close-reads-of-the-code-and-the-whole-plan.md)), why the owner asks "is the problem real?" ([insight 027](../docs/insights/027-ces-plan-check-turns-off-its-own-is-the-problem-real-challenge-for-any-plan-with-an-origin-such-as-a-brief.md)), and why the faults are sorted ([insight 028](../docs/insights/028-a-plans-builder-reads-only-the-plan-a-finding-left-in-a-commit-message-is-invisible-and-one-folded-into-an-existing-test-costs-less.md)).
