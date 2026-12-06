import type { Route } from "next";
import { redirect } from "next/navigation";

// Slow: the argument is already typed `Route`, so TypeScript infers the
// generic `RouteType` of `redirect` from the whole route union.
export function go(r: Route): never {
  return redirect(r);
}
