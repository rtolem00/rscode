# 0001 · Start with the platform-independent base layer

Accepted for isolated verification on 2027-01-02. The inspected release has a separate Rust CLI under cli/ with its own dependency lock, build script and notices. The workspace excludes it to avoid changing its dependency resolution. Keep the two locks. The editor executable name is reserved for the eventual native application.

The foundational crate follows src/vs/base/common. It cannot import platform, editor, browser, Node or workbench code. Expose sibling Rust modules matching upstream responsibilities. A call into another migrated primitive is an ordinary Rust call. Introduce another crate only for a distinct boundary. Keep the broad destinations in migration/source-mapping.json provisional until their symbols and cycles are resolved.

The TypeScript application remains the production reference. Execute original code in differential tests. An isolated native library is insufficient for production integration. Keep callers in place until the corresponding native dependency closures are available. Record a separate integration blocker for each. No application bridge, GUI framework, service endpoint or extension runtime is selected.
