export async function register() {
  // Avoid any client-analytics init during dev to prevent noisy aborted-connection logs.
  if (process.env.NODE_ENV !== "production") return;

  if (typeof window === "undefined") return;

  try {
    const posthog = (await import("posthog-js")).default;

    posthog.init("phc_v1zGl740rSRNUNCouxKTzOdK31AIcRRWXNf4VMpfa4y", {
      api_host: "https://us.i.posthog.com",
      defaults: "2025-05-24",
    });
  } catch {
    // Swallow init/network errors (including aborted connections).
  }
}
