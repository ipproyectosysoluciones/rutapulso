// Vitest globals types for spec files. A triple-slash reference resolves
// through the package exports map, which the `types` compilerOption cannot
// do here (typeRoots in tsconfig.json restricts `types` entries to
// node_modules/@types, so "vitest/globals" fails with TS2688).
/// <reference types="vitest/globals" />
