# Repository Guidelines

## Project Structure & Module Organization
- Root manifest: `module.json` (id, version, compatibility, entrypoints).
- Source code: `scripts/`
  - Entrypoint: `scripts/playerliststatus.js` (hooks, registry wiring).
  - Core classes: `scripts/PlayerListStatus.mjs`, `scripts/PlayerListRegistry.mjs`.
  - Constants: `scripts/PlayerListPositions.mjs` (exported `POSITIONS`).
- Docs: `README.md`; License: `LICENSE`.
- CI: `.github/workflows/` (CodeQL, release packaging).

## Build, Test, and Development Commands
- Build: no build step required (plain ES modules shipped as-is).
- Local run: develop against a Foundry VTT world.
  - Example (symlink into your Foundry data folder):
    - `ln -s "$(pwd)" /path/to/FoundryVTT/Data/modules/playerlist-status`
  - Enable the module in Foundry and watch the Player List.
- Package ZIP (manual, if needed):
  - `zip -r module.zip module.json LICENSE scripts/`
- Releases: GitHub Actions replaces URLs in `module.json` and uploads `module.zip`.

## Coding Style & Naming Conventions
- Language: modern JavaScript (ES modules).
- Indentation: 4 spaces; include semicolons; double quotes for strings.
- Files: classes in `PascalCase.mjs` (e.g., `PlayerListStatus.mjs`); entry file `playerliststatus.js`.
- Names: classes `PascalCase`, functions/variables `camelCase`, exported constants `UPPER_SNAKE`.
- Avoid side effects in modules; do all Foundry hook wiring in the entry file.

## Testing Guidelines
- Run `node --test tests/*.test.mjs` to reproduce the module tests in the required `Test and package` check.
- For manual verification, launch Foundry VTT with this module enabled.
  - Register a test key on `playerListStatusInit` and verify render positions.
  - Exercise API: `game.playerListStatus.on/off/status/changeValue/changePosition`.
- If adding complex logic, consider unit tests or a minimal test harness.

## Commit & Pull Request Guidelines
- Commits: clear, imperative subject (e.g., "Add AFK position width calc").
- Sign every commit, including amended commits, with an SSH key registered on GitHub as a signing key.
- Configure each clone with `git config --local gpg.format ssh` and `git config --local commit.gpgSign true`.
- Select the signing key with `git config --local user.signingKey "key::$PUBLIC_KEY"`, where `PUBLIC_KEY` holds the matching public key from `ssh-add -L`. Keep the private key in the SSH agent.
- Run `git verify-commit HEAD` after each commit using a trusted `gpg.ssh.allowedSignersFile`. Resolve signing or verification failures before pushing. Never bypass signing with `--no-gpg-sign`.
- After pushing, confirm that GitHub marks each new commit as **Verified**.
- PRs: include purpose, summary of changes, before/after screenshots or short GIF for UI, and references to issues.
- Versioning: bump `version` in `module.json` when behavior/APIs change; update `compatibility` if applicable.
- Keep `README.md` API examples in sync with code.

## Protecting `main` and reviewing pull requests
- Use a pull request for every change to `main`. GitHub requires verified commit signatures and blocks force pushes and deletion. These rules also apply to administrators.
- Check the latest PR commit for successful results from GitHub Actions (`Test and package`, `Analyze actions`, `Analyze javascript-typescript`) and GitHub Advanced Security (`CodeQL`).
- Before each merge, perform a separate code review of the final diff against `main`. Review the changes for regressions, security issues and missing tests. Recheck the diff and checks if the PR changes.
- Report the reviewed commit, findings in order of severity with file and line references, and any untested paths. State explicitly when there are no findings and give a clear recommendation to merge or request changes.
- GitHub requires zero approvals. Give the recommendation to the maintainer in chat and leave the merge decision to them.

## Security & Configuration Tips
- Do not commit secrets. CI uses repository secrets for publishing.
- Keep `module.json` `manifest`/`download` URLs untouched; the release workflow rewrites them per tag.
