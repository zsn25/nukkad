import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false, // no developer button on top of the page
  agentRules: false, // don't generate AGENTS.md
};
export default config;
