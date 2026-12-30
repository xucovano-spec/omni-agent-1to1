import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "references/**",
      "ui_design_system/**",
      "templates/**",
      "data/**",
      "agent_notes/**",
      "next-env.d.ts",
    ],
  },
];

export default eslintConfig;
