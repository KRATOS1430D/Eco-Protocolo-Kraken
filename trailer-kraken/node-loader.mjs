import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

// Lemo's renderer imports playwright-core from the library. Resolve that single
// package from this project so the library remains untouched.
export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'playwright-core') {
    return nextResolve(pathToFileURL(path.join(projectRoot, 'node_modules', 'playwright-core', 'index.mjs')).href, context);
  }
  return nextResolve(specifier, context);
}
