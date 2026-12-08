import "server-only";
import { databaseProvider } from "./database";

/**
 * The single entry point the storefront uses for catalogue data: the store database, managed from
 * the admin dashboard (/admin). Pages and components only see the types in ./types.
 */
export const commerce = databaseProvider;
export * from "./types";
