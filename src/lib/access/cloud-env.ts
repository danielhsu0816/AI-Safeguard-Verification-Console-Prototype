// True when this build has a Lovable Cloud connection. Without one (for example a fresh local clone
// with no .env), the app runs the isolated Local Synthetic Demo instead of creating a Cloud client.
export const HAS_CLOUD_ENV = Boolean(import.meta.env["VITE_SUPABASE_URL"] && import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"]);
export const LOCAL_SYNTHETIC_DEMO = !HAS_CLOUD_ENV;
