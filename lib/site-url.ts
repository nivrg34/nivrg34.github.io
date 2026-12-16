const siteOrigin =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : process.env.CF_PAGES_URL) ??
  "http://localhost:3000";

export const siteUrl = new URL(siteOrigin);
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function sitePath(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const isFilePath = /\.[^/]+$/.test(normalizedPath);
  const trailingSlash =
    normalizedPath !== "/" &&
    !isFilePath &&
    (basePath.length > 0 || process.env.GITHUB_PAGES === "true")
      ? "/"
      : "";
  return `${basePath}${normalizedPath}${trailingSlash}`;
}

export function absoluteSiteUrl(path: string): string {
  return new URL(sitePath(path), siteUrl).toString();
}
