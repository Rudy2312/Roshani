"use strict";

function getSupabaseConfig() {
  const isProd = Boolean(process.env.VERCEL || process.env.NODE_ENV === "production");
  if (!isProd && process.env.ROSHANI_LOCAL_ONLY === "1") {
    return { baseUrl: "", secret: "", publishable: "" };
  }

  const baseUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const secret = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const publishable = (process.env.SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim();

  if (baseUrl) {
    let parsed;
    try {
      parsed = new URL(baseUrl);
    } catch (e) {
      throw new Error(`Invalid SUPABASE_URL configuration: ${e.message}`);
    }
    if (isProd && parsed.protocol !== "https:") {
      throw new Error("Invalid SUPABASE_URL protocol in production: must use https://");
    }
    if (!isProd && parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new Error("Invalid SUPABASE_URL protocol: must be https:// or http://");
    }
  }

  return { baseUrl, secret, publishable };
}

module.exports = {
  getSupabaseConfig,
};
