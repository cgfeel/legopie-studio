import { existsSync } from "node:fs"
import {
  cp,
  lstat,
  mkdir,
  readdir,
  readFile,
  readlink,
  rm,
  symlink,
  unlink,
  writeFile,
} from "node:fs/promises"
import { dirname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

import * as tar from "tar"

const appRoot = dirname(dirname(fileURLToPath(import.meta.url)))
const repoRoot = dirname(dirname(appRoot))
const siteRoot = join(repoRoot, "apps", "site")
const standaloneRoot = join(siteRoot, ".next", "standalone")
const distRoot = join(appRoot, "dist")
const serverRoot = join(distRoot, "server")
const publishRoot = join(distRoot, "publish")
const nestedAppRoot = join(serverRoot, "apps", "site")
const standaloneServer = join(standaloneRoot, "apps", "site", "server.js")

if (!existsSync(standaloneServer)) {
  const flatServer = join(standaloneRoot, "server.js")
  if (existsSync(flatServer)) {
    console.error(
      "Next standalone output is flat. Expected apps/site/server.js under outputFileTracingRoot."
    )
  } else {
    console.error(
      "No Next standalone server found. Run `pnpm --filter @legopie/site build` first."
    )
  }
  process.exit(1)
}

await rm(distRoot, { recursive: true, force: true })
await mkdir(serverRoot, { recursive: true })
await cp(standaloneRoot, serverRoot, { recursive: true })
await normalizeStandaloneSymlinks(standaloneRoot, serverRoot)
await pruneOptionalSharp(serverRoot)
await cp(
  join(siteRoot, ".next", "static"),
  join(nestedAppRoot, ".next", "static"),
  {
    recursive: true,
  }
)

const publicRoot = join(siteRoot, "public")
if (existsSync(publicRoot)) {
  await cp(publicRoot, join(nestedAppRoot, "public"), { recursive: true })
}

// npm always excludes node_modules from a tarball. Store the complete traced
// runtime in a nested archive and extract it once on the user's machine.
await mkdir(join(publishRoot, "runtime"), { recursive: true })
const runtimeEntries = await readdir(serverRoot)
await tar.c(
  {
    cwd: serverRoot,
    file: join(publishRoot, "runtime", "server.tar.gz"),
    gzip: true,
  },
  runtimeEntries
)

await cp(join(appRoot, "bin"), join(publishRoot, "bin"), { recursive: true })
await cp(join(repoRoot, "LICENSE"), join(publishRoot, "LICENSE"))
await cp(join(repoRoot, ".env.example"), join(publishRoot, ".env.example"))
if (existsSync(join(repoRoot, "README.md"))) {
  await cp(join(repoRoot, "README.md"), join(publishRoot, "README.md"))
}

const sourcePackage = JSON.parse(
  await readFile(join(appRoot, "package.json"), "utf8")
)
const publishPackage = {
  name: sourcePackage.name,
  version: sourcePackage.version,
  private: false,
  type: "module",
  description: sourcePackage.description,
  license: "MIT",
  bin: sourcePackage.bin,
  files: ["bin", "runtime", "README.md", "LICENSE", ".env.example"],
  engines: sourcePackage.engines,
  dependencies: {
    tar: sourcePackage.dependencies.tar,
  },
  publishConfig: { access: "public" },
}
await writeFile(
  join(publishRoot, "package.json"),
  `${JSON.stringify(publishPackage, null, 2)}\n`
)

console.log(`Prepared npm publish package at ${publishRoot}`)

async function normalizeStandaloneSymlinks(standaloneSrc, serverDst) {
  const links = []
  async function walk(dir) {
    const entries = await readdir(dir, { withFileTypes: true })
    for (const entry of entries) {
      const path = join(dir, entry.name)
      if (entry.isSymbolicLink()) {
        links.push(path)
      } else if (entry.isDirectory()) {
        await walk(path)
      }
    }
  }
  await walk(serverDst)

  for (const linkPath of links) {
    const target = await readlink(linkPath)
    if (!target.startsWith("/")) continue
    const srcTarget = resolve(target)
    const relToStandalone = relative(standaloneSrc, srcTarget)
    if (relToStandalone.startsWith("..") || relToStandalone === "") {
      throw new Error(
        `Symlink escapes the standalone runtime: ${linkPath} -> ${target}`
      )
    }
    const translatedTarget = join(serverDst, relToStandalone)
    const linkDir = dirname(linkPath)
    const relativeTarget = relative(linkDir, translatedTarget)
    await unlink(linkPath)
    await symlink(relativeTarget, linkPath)
    // Keep lstat referenced so the import is intentional for platform checks.
    void (await lstat(linkPath))
  }
}

async function pruneOptionalSharp(root) {
  async function walk(dir) {
    const entries = await readdir(dir, { withFileTypes: true })
    for (const entry of entries) {
      const path = join(dir, entry.name)
      if (entry.isSymbolicLink()) {
        if (entry.name === "sharp" || entry.name === "@img") {
          await unlink(path)
        }
        continue
      }
      if (!entry.isDirectory()) continue
      if (entry.name === "sharp" || entry.name === "@img") {
        await rm(path, { recursive: true, force: true })
        continue
      }
      await walk(path)
    }
  }
  await walk(root)
}
