// The sub-path the store is served under, set once in next.config.ts ("" when it
// sits at the root of its domain). next/link and the router add it by themselves;
// images, fetch() calls and links handed to payment providers do not, so they go
// through withBase().
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Prefix a path inside this site ("/products/a.jpg") with the base path. Full URLs pass through. */
export function withBase(path: string): string {
  return path.startsWith("/") && !path.startsWith("//") ? `${basePath}${path}` : path;
}
