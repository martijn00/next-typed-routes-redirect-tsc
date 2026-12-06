# Typed routes: a `Route` argument to `redirect()` makes `tsc` super-linear

Reproduction for [vercel/next.js#102942](https://github.com/vercel/next.js/issues/102942).

With `typedRoutes: true`, calling `redirect(r)` from `next/navigation` where `r` is already typed `Route` makes `tsc` check time grow faster than linearly with the number of dynamic routes. The generated `.next/types/link.d.ts` declares `redirect<RouteType>(url: RouteImpl<RouteType>)`, so TypeScript infers `RouteType` from the whole `Route` union and then checks it against every dynamic route template. It only gets slow when a static route has as many segments as the dynamic routes, so the static member can match those templates. Passing the type argument explicitly (`redirect<string>(r)`) accepts the same `Route` value and checks in a few milliseconds. `useRouter().push()`, `replace()`, `prefetch()` and `permanentRedirect()` use the same generic shape.

## Versions

- `next` 16.6.0-canary.5 (latest canary on 2026-12-06), App Router, `typedRoutes: true`
- `typescript` 5.9.3
- Node.js 24.20.0, pnpm 12.14.0, macOS arm64

## What the repository contains

- `app/w/x/y/z/page.tsx`: one static route with four segments.
- `app/[a]/[b]/[c]/[d]/page.tsx` and `app/[a]/[b]/[c]/[d]/page1` to `page32`: 33 dynamic routes with four segments. `scripts/gen-routes.mjs` generates them; run `pnpm gen-routes 48` (or any number) to change the count, then `pnpm typegen` again.
- `app/go.ts`: the slow case.

  ```ts
  import type { Route } from "next";
  import { redirect } from "next/navigation";

  export function go(r: Route): never {
    return redirect(r);
  }
  ```

- `app/go-explicit.ts`: the same function with `redirect<string>(r)`. `tsconfig.explicit.json` is the default config without `app/go.ts`.

## Steps

```sh
pnpm install
pnpm typegen            # next typegen, writes .next/types without a build
pnpm typecheck          # tsc --noEmit --extendedDiagnostics, includes app/go.ts
pnpm typecheck:explicit # the same project without app/go.ts
```

## Actual output

`pnpm typecheck` with 33 dynamic routes:

```text
Files:                         606
Instantiations:              39761
Memory used:               222309K
Check time:                 12.99s
Total time:                 13.30s
```

Removing the one file `app/go.ts` takes the check time from 13 seconds to 0.05 seconds.

## Expected output

The check time should be close to the project without that call, as in `pnpm typecheck:explicit`:

```text
Files:                         605
Instantiations:               2954
Memory used:               193056K
Check time:                  0.05s
Total time:                  0.35s
```

## Scaling

Check time of `pnpm typecheck` and `pnpm typecheck:explicit` after `pnpm gen-routes <N>` and `pnpm typegen`. N is the number of `pageN` folders, so the app has N + 1 dynamic routes. The machine was under heavy load from other processes during these runs, so the absolute numbers are noisy, but the trend repeated across runs.

| N  | `redirect(r)` with `r: Route` | `redirect<string>(r)` |
| -- | ----------------------------- | --------------------- |
| 8  | 1.19 s                        | 0.07 s                |
| 16 | 3.35 to 3.69 s                | 0.05 s                |
| 32 | 12.99 to 17.98 s              | 0.06 s                |
| 48 | 27.93 s                       | 0.06 s                |

A string literal with four or more segments hits the same inference: `redirect("/w/x/y/z")` alone took 0.63 s with N = 8, 3.64 s with N = 32 and 95.5 s with N = 64, and `redirect("/1/2/3/4/page7")` took 10.2 s with N = 32. `redirect("/")` takes 0.15 s. In the app described in the issue, which has 357 dynamic routes, the call in `app/go.ts` did not finish after six minutes.

Note that `redirect<string>(...)` is only a workaround for values already typed `Route`: with an explicit `string` type argument, valid dynamic string literals such as `"/1/2/3/4/page7"` are rejected.
