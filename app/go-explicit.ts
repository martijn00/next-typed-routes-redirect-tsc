import type { Route } from "next";
import { redirect } from "next/navigation";

// Fast: the same `Route` argument, but the type argument is given, so
// TypeScript skips inferring `RouteType` from the route union.
export function goExplicit(r: Route): never {
  return redirect<string>(r);
}
