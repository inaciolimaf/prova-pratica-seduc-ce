// Frontend rules (docs/system/frontend.md, "Rules and guarantees"). The `no-restricted-syntax` rules are guarantees:
// - of routes: each route file uses its own route object (`Route.useParams()`), never `useParams({ from })`;
// - of reuse: what already has a component, helper or token is not rewritten by hand. Each one has a
//   single allowed file, the one that implements the thing.
// Formatting belongs to prettier (`npm run format`); `eslint-config-prettier` turns off what conflicts.
import { readdirSync } from "node:fs";
import { URL } from "node:url";
import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

const ROUTE_RULES = [
  {
    selector: "CallExpression[callee.name='useParams'][arguments.0.type='ObjectExpression']",
    message: "Use `Route.useParams()` from the route file itself, never `useParams({ from })`.",
  },
  {
    selector: "CallExpression[callee.name='useSearch'][arguments.0.type='ObjectExpression']",
    message: "Use `Route.useSearch()` from the route file itself, never `useSearch({ from })`.",
  },
];

const HEX_COLOR = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/;
const REUSE_RULES = {
  color: [
    {
      selector: `Literal[value=${HEX_COLOR}]`,
      message:
        "A fixed color does not follow the theme: use a token from `src/styles.css` (`text-ink`, `text-muted`, `bg-board`, `bg-marker`, `text-red`, `bg-red-soft`...).",
    },
    {
      selector: `TemplateElement[value.raw=${HEX_COLOR}]`,
      message: "A fixed color does not follow the theme: use a token from `src/styles.css`.",
    },
  ],
  number: [
    {
      selector: "CallExpression[callee.property.name='toLocaleString']",
      message: "Use `formatNumber`/`formatSize`/`formatDate` from `src/lib/formatting.ts`.",
    },
  ],
  sheet: [
    {
      selector: "Literal[value=/shadow-card/]",
      message: "Use `<Card>` (or `CARD_CLASS`, when the card is not a div) from `src/components/ui`.",
    },
    {
      selector: "TemplateElement[value.raw=/shadow-card/]",
      message: "Use `<Card>` (or `CARD_CLASS`, when the card is not a div) from `src/components/ui`.",
    },
  ],
  keyboard: [
    {
      selector: "CallExpression[callee.property.name='addEventListener'][arguments.0.value='keydown']",
      message:
        "No global keydown listener: give the action a real `<Button>` or link, which the keyboard already reaches.",
    },
  ],
};

// Module boundaries (docs/system/frontend.md). A module (`src/modules/<domain>/`) is only seen from outside
// through its `index.ts`; `components/`, `lib/` and `api/` are the base the modules use and import no module.
const MODULES = readdirSync(new URL("./src/modules", import.meta.url), { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name);
const ONLY_THROUGH_INDEX =
  "Import the module through its `index.ts` (`modules/<domain>`), never an internal file.";
const OUTSIDE_MODULES = {
  patterns: [
    {
      group: ["**/modules/*/components/**", "**/modules/*/hooks*", "**/modules/*/lib*", "**/modules/*/*"],
      message: ONLY_THROUGH_INDEX,
    },
  ],
};
const IN_BASE = {
  patterns: [
    {
      regex: "(^|/)modules(/|$)",
      message:
        "`components/`, `lib/` and `api/` are shared: they do not import a domain. Move it to a module.",
    },
  ],
};
/** Inside `modules/<domain>`: any relative path within the module itself; from another one, only the index. */
function inModule(own) {
  const others = MODULES.filter((m) => m !== own).join("|");
  return { patterns: [{ regex: `^(\\.\\./)+(${others})/.+`, message: ONLY_THROUGH_INDEX }] };
}
// Spec 04 §2: each screen is one `Board`. `Card` and `CARD_CLASS` stay only for floating surfaces, which live in
// `components/` (the confirmation dialog) or are listed below.
const SKELETON = [
  {
    group: ["**/components/ui", "**/components/ui/index", "**/components/ui/Card"],
    importNames: ["Card", "CARD_CLASS"],
    message: "A screen is one `Board` (`src/components/board`), not cards (spec 04 §2).",
  },
];
/** One `no-restricted-imports` per file: flat config keeps only the last one that matches. */
const restricted = (...groups) => ["error", { patterns: groups.flatMap((g) => g.patterns ?? g) }];

/** The syntax rules of `src/`, minus the groups the file implements. */
function syntax(...allowed) {
  const groups = Object.entries(REUSE_RULES).filter(([name]) => !allowed.includes(name));
  return ["error", ...ROUTE_RULES, ...groups.flatMap(([, rules]) => rules)];
}

export default tseslint.config(
  { ignores: ["dist", "node_modules", "src/api/types.ts", "playwright-report", "test-results", "coverage"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-hooks/exhaustive-deps": "error",
      "no-restricted-syntax": ["error", ...ROUTE_RULES],
    },
  },
  {
    // A component over 100 lines becomes smaller components or a hook (the backend caps functions at 30).
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "max-lines-per-function": ["error", { max: 100, skipBlankLines: true, skipComments: true }],
      "no-restricted-syntax": syntax(),
    },
  },
  { files: ["src/lib/formatting.ts"], rules: { "no-restricted-syntax": syntax("number") } },
  { files: ["src/components/ui/Card.tsx"], rules: { "no-restricted-syntax": syntax("sheet") } },
  {
    // A file over 300 lines is split by responsibility (same cap as the backend).
    files: ["src/**/*.{ts,tsx}"],
    rules: { "max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }] },
  },
  { files: ["src/**/*.{ts,tsx}"], rules: { "no-restricted-imports": restricted(OUTSIDE_MODULES, SKELETON) } },
  {
    files: ["src/components/**", "src/lib/**", "src/api/**"],
    // The base may use `Card`: it is where floating surfaces are built.
    rules: { "no-restricted-imports": restricted(IN_BASE) },
  },
  ...MODULES.map((m) => ({
    files: [`src/modules/${m}/**`],
    rules: { "no-restricted-imports": restricted(inModule(m), SKELETON) },
  })),
  prettier,
);
