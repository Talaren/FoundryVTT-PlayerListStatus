# Repository Guidelines

## Development

- Use [module.json](module.json) for the module ID, entry points and supported Foundry versions. Check `compatibility.verified` before testing.
- Follow the [local setup guide](README.md#development) to copy or link the runtime files into `Data/modules/playerListStatus/`. Foundry loads the ES modules directly.
- Follow [.editorconfig](.editorconfig) and the existing file conventions. Use four spaces for JavaScript and CSS, semicolons in JavaScript, and `const` or `let` for local variables.
- Keep editor settings, machine-specific paths and credentials out of Git. GitHub Actions uses repository secrets for publishing.

## Player List Status

- Keep hook wiring in [scripts/playerliststatus.js](scripts/playerliststatus.js). Use PascalCase for classes and their `.mjs` files, camelCase for functions and variables, uppercase with underscores for constants, and double quotes for strings.
- Register keys during `playerListStatusInit`, which passes the registry to consumers. At `ready`, the library sets `game.playerListStatus` and passes it to `playerListStatusReady`. A macro run after startup misses both hooks.
- In `PlayerListRegistry`, `resetFlags` defaults to true for temporary statuses. Persistent statuses opt out. Duplicate keys require `override: true`. The default position is `PLAYERLIST.POSITIONS.AFTER_PLAYERNAME`.
- Use the position symbols from [PlayerListPositions.mjs](scripts/PlayerListPositions.mjs). Their descriptions form the stored flag paths under `user.flags.playerListStatus`. Preserve these paths across updates.
- In `PlayerListStatus`, `on` and `off` report whether a change was queued. `status` includes pending changes. Await `setStatus` for confirmation. Keep writes ordered per user and key.
- Each client clones its own HTML template from the registry. Store the active flag as `true` for templates and render string values as text. Refresh active templates locally when `changeValue` replaces them.
- Handle `renderPlayerList` on Foundry 10–12 and `renderPlayers` on 13+. Only replace nodes marked `[data-player-list-status]`. Preserve Foundry’s online dot and idle class. Only the legacy layout measures extra width using `--players-width`.

## Testing

- Run `node --test tests/*.test.mjs` from the repository root with Node.js 26 to reproduce the `Test and package` tests. Add regression coverage when changing behavior.
- For manual checks, enable the module in a test world on the verified Foundry version. Connect as GM and player in separate browser sessions and check both player lists.
- Register a test key during `playerListStatusInit` or enable Player Status as a consumer. Exercise `on`, `off`, `status`, `setStatus`, `changeValue` and `changePosition` after the API is ready.
- Check all three positions, active and inactive users, disconnects and reconnects. For rendering changes, inspect the status nodes in each player row and compare them with `user.flags.playerListStatus`. Verify that the list fades again after the last visible status clears.

## Packaging

- [Test and release](.github/workflows/main.yml) packages `module.json`, `LICENSE` and `scripts/`. Keep documentation, tests and editor files out of the release ZIP.
- When a release is published, the workflow uses the tag for the packaged version and download URL. The manifest URL tracks the latest release.
- Bump the version in `module.json` for behavior or API changes and review compatibility. Leave the source manifest and download URLs to the release workflow.

## Commit & Pull Request Guidelines

- Write a short imperative commit subject. Reference the related issue or PR when applicable.
- Sign every commit, including amended commits, with an SSH key registered on GitHub as a signing key.
- Configure each clone with `git config --local gpg.format ssh` and `git config --local commit.gpgSign true`.
- Select the signing key with `git config --local user.signingKey "key::$PUBLIC_KEY"`, where `PUBLIC_KEY` holds the matching public key from `ssh-add -L`. Keep the private key in the SSH agent.
- Run `git verify-commit HEAD` after each commit using a trusted `gpg.ssh.allowedSignersFile`. Resolve signing or verification failures before pushing. Never bypass signing with `--no-gpg-sign`.
- After pushing, confirm that GitHub marks each new commit as **Verified**.
- Include a summary, links to related issues, verification steps and results in the PR. For UI changes, show the behavior before and after with screenshots or a short recording.
- Keep README examples in sync with the public API and user-facing behavior.

## Protecting `main` and reviewing pull requests

- Use a pull request for every change to `main`. GitHub requires verified commit signatures and blocks force pushes and deletion. These rules also apply to administrators.
- Check the latest PR commit for successful results from GitHub Actions (`Test and package`, `Analyze actions`, `Analyze javascript-typescript`) and GitHub Advanced Security (`CodeQL`).
- Before each merge, perform a separate code review of the final diff against `main`. Review the changes for regressions, security issues and missing tests. Recheck the diff and checks if the PR changes.
- Report the reviewed commit, findings in order of severity with file and line references, and any untested paths. State explicitly when there are no findings and give a clear recommendation to merge or request changes.
- GitHub requires zero approvals. Give the recommendation to the maintainer in chat and leave the merge decision to them.
