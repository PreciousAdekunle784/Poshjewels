import type { PoolConfig } from "pg";
export function databaseUrl(): string;
export function poolConfig(url: string, max: number): PoolConfig;
export function explain(err: unknown, url?: string): string;
