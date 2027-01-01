import { globSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import ts from "typescript";

// Writes a `.d.mts` file next to each `.d.ts` file, for the ES module build.
// Relative imports in `.d.mts` files need a file extension.

const toPosix = (file) => file.split(path.sep).join("/");

const declarations = new Set(
  globSync("dist/types/src/**/*.d.ts", {
    exclude: ["**/*.test.d.ts"],
  }).map((file) => toPosix(path.resolve(file))),
);
const resolutionOptions = { moduleResolution: ts.ModuleResolutionKind.Bundler };

for (const file of declarations) {
  const source = readFileSync(file, "utf8");
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest);
  const edits = [];

  function visit(node) {
    let specifier;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      specifier = node.moduleSpecifier;
    } else if (
      ts.isImportTypeNode(node) &&
      ts.isLiteralTypeNode(node.argument)
    ) {
      specifier = node.argument.literal;
    } else if (ts.isExternalModuleReference(node)) {
      specifier = node.expression;
    }

    if (
      specifier &&
      ts.isStringLiteral(specifier) &&
      /^\.\.?\//.test(specifier.text)
    ) {
      const { resolvedModule } = ts.resolveModuleName(
        specifier.text,
        file,
        resolutionOptions,
        ts.sys,
      );
      const target = resolvedModule?.resolvedFileName;
      if (!declarations.has(target)) {
        throw new Error(
          `Cannot resolve "${specifier.text}" in ${file} to an ESM declaration`,
        );
      }

      const relativePath = toPosix(path.relative(path.dirname(file), target));
      const modulePath = relativePath.startsWith("../")
        ? relativePath
        : `./${relativePath}`;
      edits.push({
        start: specifier.getStart(ast),
        end: specifier.end,
        text: JSON.stringify(modulePath.replace(/\.d\.ts$/, ".mjs")),
      });
    }
    ts.forEachChild(node, visit);
  }

  visit(ast);
  let output = source;
  for (const { start, end, text } of edits.reverse()) {
    output = output.slice(0, start) + text + output.slice(end);
  }
  writeFileSync(
    file.replace(/\.d\.ts$/, ".d.mts"),
    output.replace(/\/\/# sourceMappingURL=[^\r\n]*(?:\r?\n)?$/, ""),
  );
}
