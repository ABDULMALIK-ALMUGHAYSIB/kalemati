// Bundles the test files (so extensionless imports resolve) and runs them.
import { build } from "esbuild";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

// fileURLToPath, not url.pathname — the project path contains percent-encoded
// characters that a raw pathname would not decode.
const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = mkdtempSync(path.join(tmpdir(), "kalemati-tests-"));
const files = readdirSync(here).filter((name) => name.endsWith(".test.mjs"));

let failed = false;

for (const file of files) {
  const outfile = path.join(outDir, file.replace(".test.mjs", ".bundle.mjs"));
  await build({
    entryPoints: [path.join(here, file)],
    bundle: true,
    platform: "node",
    format: "esm",
    outfile,
    resolveExtensions: [".js", ".mjs", ".jsx"],
    logLevel: "error"
  });

  try {
    await import(pathToFileURL(outfile).href);
  } catch (error) {
    failed = true;
    console.error(`\n${file} FAILED\n`, error.message);
  }
}

process.exit(failed ? 1 : 0);
