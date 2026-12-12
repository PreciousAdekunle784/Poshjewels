import type { PoolConfig } from "pg";
export function databaseUrl(): string;
export function poolConfig(url: string, max: number): PoolConfig;
export function explain(err: unknown, url?: string): string;
export declare const LOCK_DOWN: string;
export declare function explainTips(err: unknown, url?: string): string[];
