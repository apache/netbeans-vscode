const { build, context } = require("esbuild");

const baseConfig = {
  bundle: true,
  minify: process.env.NODE_ENV === "production",
  sourcemap: process.env.NODE_ENV !== "production",
};

const scriptConfig = {
  ...baseConfig,
  target: "es2020",
  format: "esm",
  entryPoints: ["./src/propertiesView/script.ts"],
  outfile: "./out/script.js",
};

async function main() {
  if (process.argv.includes("--watch")) {
    // npm run watch pipes TypeScript diagnostics here.
    process.stdin.pipe(process.stdout);
    const ctx = await context(scriptConfig);
    await ctx.watch();
    console.log("[watch] watching Properties webview");
  } else {
    await build(scriptConfig);
    console.log("build complete");
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
