import { FlatCompat } from "@eslint/eslintrc";
import { fileURLToPath } from "node:url";

const compat = new FlatCompat({
  baseDirectory: fileURLToPath(new URL(".", import.meta.url)),
});

const config = [
  // Captured, minified third-party renderer; maintained via the preparation script.
  { ignores: [".next/**", "out/**", "next-env.d.ts", "public/igloo/assets/**"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
];

export default config;
