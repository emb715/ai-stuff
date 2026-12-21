// @ts-check
// Boundary rules for sketch-to-ship. Each layer may depend only on layers
// below it:
//   design-system < contract < features < app < mocks (demo entry only)
// plus labs, which only the demo entry can reach.
//
// ESLint replaces (does not merge) a rule's options when two config objects
// match the same file, so each layer lists its full set of restrictions.
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

const mockLayer = { group: ["**/mocks", "**/mocks/**", "msw", "msw/*"], message: "The mock layer is demo-only. Only the demo entry (src/mocks) may use it." };
const labsLayer = { group: ["**/labs/**"], message: "Labs register only from the demo entry (src/mocks/labs.tsx)." };
const sketchMocks = { group: ["**/*.sketch", "**/*.sketch.*"], message: "Sketch mocks belong to labs. Promote the idea to server-honest handlers and a contract change first." };
const appInternals = { group: ["**/app/*", "!**/app/ports"], message: "Features import only app/ports (api client, effects port, current user)." };
const features = { group: ["**/features/**"], message: "This layer sits below features and must not import them." };
const upward = { group: ["../*"], message: "This layer imports nothing from the rest of the app." };

/**
 * @param {...{ group: string[], message: string }} patterns
 * @returns {["error", { patterns: { group: string[], message: string }[] }]}
 */
const restrict = (...patterns) => ["error", { patterns }];

const noHex = {
  selector: "Literal[value=/#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b/]",
  message: "No raw hex colours. Use a design system token.",
};
const noHexTemplate = {
  selector: "TemplateElement[value.raw=/#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b/]",
  message: "No raw hex colours. Use a design system token.",
};

export default defineConfig(
  { ignores: ["dist/**", "dist-demo/**", "node_modules/**", "checks/**"] },
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: { parser: tseslint.parser },
  },

  // Everything in src: no raw colours, no sketch mocks, no labs.
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": ["error", noHex, noHexTemplate],
      "no-restricted-imports": restrict(labsLayer, sketchMocks),
    },
  },
  // Design system: tokens live here, so hex values are allowed. Imports nothing from the app.
  {
    files: ["src/design-system/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": "off",
      "no-restricted-imports": restrict(upward),
    },
  },
  // Contract: zod only. The only place that knows URLs.
  {
    files: ["src/contract/**/*.ts"],
    rules: {
      "no-restricted-imports": restrict(upward, {
        group: ["react", "react-*", "@tanstack/*", "msw", "msw/*"],
        message: "The contract depends on zod only.",
      }),
    },
  },
  // Features: design system, contract and app ports only. No env, no raw fetch, no demo branches.
  {
    files: ["src/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": restrict(mockLayer, labsLayer, sketchMocks, appInternals),
      "no-restricted-globals": [
        "error",
        { name: "fetch", message: "Call the typed client from app/ports." },
        { name: "XMLHttpRequest", message: "Call the typed client from app/ports." },
      ],
      "no-restricted-syntax": [
        "error",
        noHex,
        noHexTemplate,
        { selector: "MemberExpression[object.type='MetaProperty'][property.name='env']", message: "Features never read env. Put config in the app layer." },
        { selector: "MemberExpression[object.name='process'][property.name='env']", message: "Features never read env. Put config in the app layer." },
        { selector: "MemberExpression[object.name='window'][property.name='fetch']", message: "Call the typed client from app/ports." },
        { selector: "ImportExpression[source.value=/mocks|labs|sketch|msw/]", message: "Features never load the mock layer, labs or sketch mocks, not even lazily." },
        { selector: "Identifier[name=/^(is)?demo/i]", message: "No demo branches in features. The demo differs only in where /api answers come from." },
        { selector: "MemberExpression[object.name='window'][property.name=/^(open|location)$/]", message: "Use the effects port (useEffects) for navigation away, new windows and downloads." },
        { selector: "MemberExpression[object.name='navigator'][property.name='clipboard']", message: "Use the effects port (useEffects().copy)." },
      ],
    },
  },
  // App: never imports the mock layer, labs or sketch mocks.
  {
    files: ["src/app/**/*.{ts,tsx}", "src/routes/**/*.{ts,tsx}", "src/main.tsx"],
    rules: {
      "no-restricted-imports": restrict(labsLayer, sketchMocks, {
        group: ["**/mocks/*", "msw", "msw/*"],
        message: "Only main.tsx may load the mock layer, and only through a dynamic import behind VITE_DEMO.",
      }),
    },
  },
  // Mock layer: may register labs; never imports features or sketch mocks.
  {
    files: ["src/mocks/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": restrict(sketchMocks, features),
    },
  },
  // Labs: anything goes, including sketch mocks. Never the mock layer.
  {
    files: ["src/labs/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": ["error", noHex, noHexTemplate],
      "no-restricted-imports": restrict(mockLayer),
    },
  },
  // File-based routing must never pick up labs.
  {
    files: ["src/routes/**/labs*", "src/routes/**/labs/**", "src/routes/**/*.sketch.*"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: "Program", message: "Labs live in src/labs and register from the demo entry, never in src/routes." },
      ],
    },
  },
);
