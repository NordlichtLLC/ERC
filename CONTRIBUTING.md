# Contributing to Nordlicht ERC

Thank you for your interest in contributing to Nordlicht ERC.

This document describes the development workflow and conventions used in this project.

## 1. Development Workflow

The project uses a branching strategy based on two permanent branches:

- `main` — stable production-ready code.
- `develop` — primary development branch.

All new work must be performed in separate branches created from `develop`.

Changes are integrated into `develop` through Pull Requests.

Direct commits to `main` and `develop` are not permitted.

## 2. Branch Naming Convention

All temporary branches must follow this naming convention:

`<type>/<short-description>`

| Type | Purpose |
|---|---|
| `feature` | New functionality |
| `enhancement` | Improvements to existing functionality |
| `bugfix` | Bug fixes |
| `refactor` | Code restructuring without intended behavior changes |
| `docs` | Documentation changes |
| `test` | Test-related changes |
| `release` | Release preparation |
| `hotfix` | Urgent production fixes |
| `chore` | Project maintenance and configuration |

Examples:

- `feature/employee-management`
- `enhancement/employee-search`
- `bugfix/session-expiration`
- `refactor/employee-service`
- `docs/api-documentation`
- `test/authentication`
- `release/0.3.0`
- `hotfix/authentication-error`
- `chore/configure-eslint`

Branch names must use lowercase letters and hyphens.

## 3. Commit Convention

Commit messages should be concise and clearly describe the changes.

The project uses Conventional Commits.

Format:

`<type>(<scope>): <description>`

Examples:

- `feat(employees): add employee creation`
- `fix(auth): resolve session expiration`
- `refactor(users): simplify user service`
- `docs(api): update endpoint documentation`
- `test(auth): add authentication tests`
- `chore(deps): update dependencies`

## 4. Pull Request Guidelines

- All changes must be submitted through Pull Requests.
- Pull Requests targeting `develop` must originate from temporary development branches.
- Pull Requests targeting `main` must originate from `develop` or an appropriate release/hotfix branch.
- CI checks must pass before merging.
- Pull Requests must have a clear title and description.
- Related Issues should be referenced when applicable.

## 5. Code Quality

All contributions must:

- Follow the existing project architecture and conventions.
- Pass ESLint checks.
- Follow the configured formatting rules.
- Avoid introducing unnecessary dependencies.
- Include appropriate error handling.
- Avoid committing secrets, credentials or environment files.

## 6. Testing

- New functionality should include appropriate tests.
- Existing tests must pass before submitting a Pull Request.
- Bug fixes should include regression tests when practical.
- CI checks must pass before merging.