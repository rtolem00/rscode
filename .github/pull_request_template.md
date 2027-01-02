<!-- Thank you for submitting a Pull Request. Please:
* Read our Pull Request guidelines:
  https://github.com/microsoft/vscode/wiki/How-to-Contribute#pull-requests
* Associate an issue with the Pull Request.
* Ensure that the code is up-to-date with the `main` branch.
* Include a description of the proposed changes and how to test them.
-->

## RS Code change

Link the tracking issue and migration ID. Name the original and destination files, behavioral contract, resolved dependencies, risks and relevant documentation. Identify the scope as development infrastructure, isolated library work or a production replacement.

## Local review of the proposed merge

- [ ] Verified fork, current main commit, PR head and tested merge tree
- [ ] Recorded local commands, platform, tool versions, original tests and fixtures
- [ ] Attached independent unit and integration counts, coverage, contract and differential evidence
- [ ] Recorded regression, security, licensing, performance and applicable application checks
- [ ] Linked independent QA findings and fixes for this exact tree
- [ ] Listed all unverified stages, production consumers, remaining blockers and next actions

Explain each inapplicable check. Recheck the base and head before merging manually in the browser. Preserve commit history. A development merge alone cannot retire a reference implementation or close a blocked migration.

## Public evidence

Which behavior can another engineer verify? Link a pinned example or give the input, command, expected result and observed limit. Distinguish an injected fault from a discovered defect. Explain if behavior is unchanged. Identify the upstream source, human and agent roles, and any correction to an earlier claim. See the [roadmap](https://github.com/rtolem00/rscode/blob/main/ROADMAP.md).
