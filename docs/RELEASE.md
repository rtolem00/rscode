# Release gate

This fork preserves Code - OSS 1.151.1 and does not ship a transitional build. No production update URL, signing identity or release automation is active for RS Code. Keep the upstream release process separate. Do not trigger inherited publishing jobs.

Before release, require a native application on the three targets, a complete disposition and dependency audit, full contract and regression evidence, extension and accessibility review, removal of all temporary boundaries and retired application runtime dependencies, and verified packages. Review provenance, license obligations, notices, fonts, icons and all branding. Produce an SBOM, reproducible build instructions and checksums. Use approved signing identities and verify clean installation, updates, rollback and uninstall before publishing.

Keep the executable name rscode. Revisit names, installer IDs, data directories and OS registrations together to avoid accidental upgrades or profile collisions. Preserve extension and settings interfaces. The reference product.json remains unchanged. Separate upstream sync PRs must pin a newly verified stable release, inventory deltas and rerun the full baseline. Never silently move the original anchor.
