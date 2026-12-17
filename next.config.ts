import type { NextConfig } from 'next';

/** Set to /field-editor for the GitHub Pages build, which is served from that subpath. */
const basePath = process.env.BASE_PATH ?? '';

const nextConfig: NextConfig = {
  output: 'export',
  basePath,
  /** Omnia's GameIcon and src/lib/images.ts read the game images from here. Omnia named the variable. */
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_DFFOO_CDN: `${basePath}/images` },
  agentRules: false,
  /** Omnia UI ships TypeScript and CSS Modules source. */
  transpilePackages: ['@dff-oo/omnia-ui'],
};

export default nextConfig;
