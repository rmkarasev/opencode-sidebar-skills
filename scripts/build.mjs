import { build } from "esbuild"
import { readFile } from "node:fs/promises"
import { mkdirSync, rmSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { transformAsync } from "@babel/core"
import presetSolid from "babel-preset-solid"
import presetTypeScript from "@babel/preset-typescript"

const outdir = fileURLToPath(new URL("../dist", import.meta.url))
const outfile = fileURLToPath(new URL("../dist/tui.js", import.meta.url))

function solidTransformPlugin() {
  return {
    name: "opentui-solid-transform",
    setup(build) {
      build.onLoad({ filter: /\.[cm]?[jt]sx$/ }, async (args) => {
        const source = await readFile(args.path, "utf8")
        const result = await transformAsync(source, {
          filename: args.path,
          configFile: false,
          babelrc: false,
          presets: [
            [presetSolid, { moduleName: "@opentui/solid", generate: "universal" }],
            presetTypeScript,
          ],
        })
        return { contents: result?.code ?? source, loader: "js" }
      })
    },
  }
}

rmSync(outdir, { recursive: true, force: true })
mkdirSync(outdir, { recursive: true })

const result = await build({
  entryPoints: [fileURLToPath(new URL("../src/tui.tsx", import.meta.url))],
  bundle: true,
  format: "esm",
  platform: "neutral",
  target: "esnext",
  sourcemap: "external",
  outfile,
  external: ["@opencode-ai/plugin/tui", "@opentui/core", "@opentui/keymap", "@opentui/solid", "solid-js"],
  alias: {
    "solid-js/dist/server.js": "solid-js/dist/solid.js",
    "solid-js/store/dist/server.js": "solid-js/store/dist/store.js",
  },
  plugins: [solidTransformPlugin()],
})

if (result.errors.length > 0) {
  console.error(result.errors)
  process.exit(1)
}
