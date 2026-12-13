# Proposal

Issue: #280

## Why

Everything since v0.1.0 is only in the `edge` image. Servers that follow `latest`
lack, among much else, the MCP server (#142, #144): connecting Claude to such a
server fails, because `/mcp` falls through to the web app.

## What Changes

- `CHANGELOG.md`: the section `## [Unreleased]` is completed with every change since
  v0.1.0 and becomes `## [0.2.0]`, with a new empty `## [Unreleased]` above it.
- README and website name 0.2.0 as the newest release and move what it brought out of
  the planned roadmap steps.
- After the merge, the merge commit is tagged `v0.2.0`; CI publishes the images
  `0.2.0`, `0.2` and `latest` and the GitHub release.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None: the release follows the existing requirements of `delivery-pipeline`, and the
texts those of `product-presentation`.

## Impact

`CHANGELOG.md`, `README.md` and `website/index.html` only.
