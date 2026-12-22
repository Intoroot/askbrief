# Contributing to Briefkit

Thanks for your interest in contributing to Briefkit! This guide will help you get started.

## Getting Started

1. **Fork** the repository on GitHub
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/briefkit.git
   cd briefkit
   ```
3. **Install dependencies**:
   ```bash
   npm install
   ```
4. **Set up environment**:
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local` with your PostgreSQL connection string and a session secret.
5. **Start the dev server**:
   ```bash
   npm run dev
   ```

## Making Changes

1. Create a branch for your work:
   ```bash
   git checkout -b feature/my-feature
   ```
2. Make your changes
3. Test your changes locally
4. Commit with a clear message:
   ```bash
   git commit -m "Add feature description"
   ```

## Pull Requests

- Open an issue first for major changes so we can discuss the approach
- Keep PRs focused — one feature or fix per PR
- Update the README if your change adds or modifies a feature
- Make sure the build passes (`npm run build`)

## Code Style

- TypeScript for all new code
- Use existing patterns in the codebase as reference
- Tailwind CSS for styling — no external CSS files
- Components go in `components/`, utilities in `lib/`

## Reporting Bugs

Open an issue with:
- What you expected to happen
- What actually happened
- Steps to reproduce
- Your environment (OS, browser, Node.js version)

## Feature Requests

Open an issue describing:
- The problem you're trying to solve
- Your proposed solution
- Any alternatives you've considered

## License

By contributing, you agree that your contributions will be licensed under the [Apache License 2.0](LICENSE).
