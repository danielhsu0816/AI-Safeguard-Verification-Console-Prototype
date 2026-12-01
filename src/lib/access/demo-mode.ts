// Prototype access switch. Set AUTH_REQUIRED = true to restore sign-in and role-based access before any production use.
export const AUTH_REQUIRED = false;
export const DEMO_MODE = !AUTH_REQUIRED;
export const DEMO_USER = {
  id: "00000000-0000-4000-8000-00000000d3e0",
  email: "demo.researcher@synthetic.invalid",
  name: "Demo Researcher",
  roleLabel: "Prototype Admin · Reviewer (synthetic demo)",
  roles: ["admin", "reviewer"] as string[],
} as const;
