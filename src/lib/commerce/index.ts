import "server-only";
import type { CommerceProvider } from "./types";
import { developmentProvider } from "./development";

/**
 * The single entry point the storefront uses for catalogue data.
 *
 * COMMERCE_PROVIDER=development (default) serves the sample catalogue in ./dev-data.ts.
 * The Medusa provider is part of the next phase; it will implement the same CommerceProvider
 * interface, so no page or component changes when it is connected.
 */
function selectProvider(): CommerceProvider {
  const name = process.env.COMMERCE_PROVIDER ?? "development";
  if (name === "development") return developmentProvider;
  throw new Error(`Commerce provider "${name}" is not available yet. Set COMMERCE_PROVIDER=development until the Medusa integration is added.`);
}

export const commerce = selectProvider();
export * from "./types";
