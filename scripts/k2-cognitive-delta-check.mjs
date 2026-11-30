#!/usr/bin/env node
/** Compatibility for the historical CLI and ESM import; use evidence-based-belief-revision-check.mjs for new consumers. */
export * from './evidence-based-belief-revision-check.mjs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const result=spawnSync(process.execPath,[fileURLToPath(new URL('./evidence-based-belief-revision-check.mjs',import.meta.url)),...process.argv.slice(2)],{stdio:'inherit'});
 if(result.error)throw result.error;
 process.exitCode=result.status??1;
}
