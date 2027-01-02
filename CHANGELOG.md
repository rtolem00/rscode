# Rust Studio Code change log

## 2027-01-02 · Unreleased engineering checkpoint

* Pinned Code - OSS 1.151.1 and preserved the development head separately.
* Added file inventory, a partial dependency graph, supervisor evidence replay, Linux reference reporting and independent local verification.
* Exercised binary64 index rotation, integer coercion and numeric ranges against original TypeScript inputs. The editor continues to use the original code.
* Added integration cases that caught two previously undetected range mutations. The initial eight development pull requests landed on main. Production callers are unchanged. No editor release has been made.
* Added numeric bounds with shared signed-zero handling, cache and notebook checks, and 5,444 differential cases. All ten deliberate defects were caught by each new test suite.
* Added the per-workspace Counter and checked it against live extension-host search callbacks. Callback retention on early cancellation remains tracked in the reference.
* Preserved ordered triangle membership in the Rust library. Verified all five original cases and added signed-zero and near-edge regression checks. Production hover behavior remains in TypeScript.
* Added the native running mean. Replayed both language-feature defaults and the delay calculation. Four fixed samples catch a rounding change from 114 ms to 113 ms.
