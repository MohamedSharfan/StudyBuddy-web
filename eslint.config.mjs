import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

export default [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    // Use @/components/ui/Link: it turns off automatic prefetching, which costs a server request per link.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/ui/Link.tsx"],
    rules: { "no-restricted-imports": ["error", { paths: [{ name: "next/link", message: "Import Link from @/components/ui/Link instead." }] }] },
  },
  { ignores: [".next/**", "node_modules/**", "generated/**", "src/generated/**"] },
];
