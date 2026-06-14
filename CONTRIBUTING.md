# Contributing

Thanks for your interest in improving this plugin! Here's how to get started:

## Development

```bash
git clone https://github.com/ahmedeltataw/Orchestrator-LTR-RTL-Mirror-Translate.git
cd Orchestrator-LTR-RTL-Mirror-Translate
npm install
npm run watch    # Auto-rebuild on changes
```

Open **Figma** → **Plugins** → **Development** → click the plugin name to load it.

## Pull Request Process

1. Fork the repo and create your branch from `main`
2. Run `npx tsc --noEmit` and ensure **0 errors**
3. Run `npx jest` and ensure **all tests pass**
4. Run `npm run build` and ensure it succeeds
5. Update `README.md` if your changes affect usage

## Code Style

- TypeScript strict mode
- No `console.log` in production code — use `console.warn` with descriptive tags
- No hardcoded secrets — use `figma.clientStorage` or `process.env`
- No `eval`, `new Function`, `innerHTML`, or `child_process`
- All contributions must pass the build gates

## Commit Convention

```
type: brief description

Optional body explaining the what/why.
```

Types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`

## Testing

```bash
# Type check
npx tsc --noEmit

# Run unit tests
npx jest

# Production build
npm run build
```

## Questions?

Open an [issue](https://github.com/ahmedeltataw/Orchestrator-LTR-RTL-Mirror-Translate/issues) or reach out to the maintainer.
