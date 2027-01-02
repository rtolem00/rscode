# Rust Studio Code roadmap

**Can AI agents move a mature editor to Rust without changing what its users experience?** [Ricardo Toledo](https://github.com/rtolem00) leads RS Code and sets the standard for answering that question. Agents implement, test and independently review changes. Microsoft and the Code - OSS contributors built the reference editor.

We are building a native editor for Windows, Linux and macOS. Along the way we want other engineering teams to be able to **reproduce our results and use the tests in their own migrations**. The public record starts with what our checks missed.

[Try the first experiment](docs/where-the-port-breaks-01.md) · [Report a result](https://github.com/rtolem00/rscode/issues/26) · [Engineering status](MIGRATION.md) · [Work queue](migration/migration-queue.json)

## What readers will be able to verify

| Stage | Engineering work | Public demonstration |
| --- | --- | --- |
| 1 · Isolated behavior, underway | Pin the upstream release, resolve dependencies, port eligible leaves and challenge the tests with deliberately broken copies. | **Where the Port Breaks** begins with search request IDs. Next, predict what happens to a point on a triangle when vertex order changes [in #25](https://github.com/rtolem00/rscode/issues/25). |
| 2 · Editor behavior | Work through storage, text buffers, document models, search and undo in dependency order. | Replay one edit, search and undo on the same Unicode document. Compare UTF-16 positions, changes and final contents with the reference. Label the exact paths that still run upstream code. |
| 3 · Workflows | Verify workspace services, cancellation, extension APIs, process boundaries and application lifecycle. | Run a real extension search, cancel it and start another. Compare the events and resource cleanup. Document third-party runtime requirements and platform gaps. |
| 4 · Native desktop | After the nonvisual layers, evaluate native rendering and accessibility, then verify packaging and removal of transitional dependencies. | Demonstrate the same workflow on each supported OS. Publish the builds, machines, workloads and raw measurements behind any performance claim. |

These are demonstration milestones. [Dependency readiness](MIGRATION.md) determines assignments. No deadline or public interest overrides eligibility, independent QA, separate coverage requirements or the [manual merge procedure](docs/adr/0002-reference-and-review.md).

## Where the Port Breaks

Each entry opens with a prediction a reader can test. Include a pinned revision, exact inputs, a command, expected and observed results, a deliberately wrong variant or a real discrepancy, and the limit of the conclusion. Label injected faults explicitly. Explain what changed in the tests and which caller still needs work. A short example must say whether it runs the actual code.

**Project lead — Ricardo Toledo ([@rtolem00](https://github.com/rtolem00)).** Give implementation, review, upstream and outside contributors their respective credit. Identify agent work. Use the series title, entry title, project lead, date and permanent evidence link when sharing an entry. Never imply a personal byline or endorsement without the author's agreement.

| Review window from the first entry | Owner and action | Evidence sought |
| --- | --- | --- |
| Days 1–30 | Documentation engineer maintains the first replay. Independent QA verifies reported differences. | Three distinct outside developers run a repository check. If setup gets in the way, test a shorter path on a clean machine. |
| Days 31–60 | Test engineer turns confirmed differences into regressions. Documentation engineer links the fixes and prepares the next useful example. | Six cumulative outside reruns and one substantive challenge or correction. If readers only watch, ask one precise prediction before revealing the trace. |
| Days 61–90 | Supervisor reviews reproducibility and outside use. Try the method on a second codebase with permission if nobody has reused it. | Ten cumulative outside reruns and a linked example of another team using a test or method. Publish what remains unverified even if a target was missed. |

For every meaningful PR the documentation engineer captures a replay or links an existing one. Explain when no behavior changed. Group related changes into one useful entry. At each monthly review the supervisor records linked evidence and unresolved corrections in [the public tracker](https://github.com/rtolem00/rscode/issues/26). Use a dated correction linked to the original claim and its regression test. Credit reporters on request. Keep sensitive reports [private](docs/SECURITY.md).

Count a person once for a reproducible outside run with a revision, environment, command and result. Exclude project agents, maintainers, arithmetic illustrations, stars and reposts. Count reuse only with a link to an independent application. These are targets, separate from the [migration manifest](migration/migration-manifest.json). No outside results are asserted by this plan.

## Distribution and identity

Keep the editor, comparison fixtures, failures and fixes open for inspection. Preserve the [MIT notice](LICENSE.txt), [third-party notices](ThirdPartyNotices.txt), fork history and compatibility-sensitive identifiers. Any future commercial service needs its own rights and isolation review. Reproducing the public claims must stay possible without a paid service.

Before broader promotion, review naming collisions, trademark permissions, package names and domains with the project owner. Keep the current repository and identifiers stable pending that decision. Prepare a short demonstration and a permanent link for a project-lead page outside the fork. Cross-posts, personal profile changes and third-party submissions require separate authorization. The original evidence and corrections live here.
