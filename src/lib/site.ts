const FALLBACK = "https://solvra-angola.vercel.app";

export function siteUrl() {
  const configured =
    process.env.SITE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");

  return (configured || FALLBACK).replace(/\/+$/, "");
}
