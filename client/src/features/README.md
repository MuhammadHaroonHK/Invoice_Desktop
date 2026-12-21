# Features

One folder per product domain (`auth`, `dashboard`, `invoices`, ...).
A feature is a vertical slice: it owns its UI, state, API calls and models.

```
<feature>/
  pages/         route-level screens (registered in app/router.tsx)
  components/    UI used only by this feature
  hooks/         React Query hooks + local state
  api/           endpoint functions — the backend contract
  model/         types, zod schemas, response mappers
  index.ts       public surface: what app/ and routes may import
```

Rules

1. Features never import another feature's internals. Compose them in `app/`.
2. Everything that leaves the feature goes through `index.ts`.
3. Screens never call `fetch`. They use a hook, which uses an `api/` module.
4. API modules return domain models — map the payload in `model/`.
5. Shared, domain-free UI belongs in `components/ui` (primitives) or
   `components/shared` (app-level reusable components), not here.
6. Colors, fonts, spacing and radii come from `styles/tokens.css`; do not
   hard-code hex values or font families in feature code.
