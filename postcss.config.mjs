// Used by `next dev --webpack` (this PC blocks Next's native compiler, so Turbopack can't run locally).
// Turbopack builds (e.g. on Vercel) use the @tailwindcss/turbopack rule in next.config.ts instead,
// so the plugin is skipped there to avoid running Tailwind twice.
const config = {
  plugins: process.env.TURBOPACK ? {} : { "@tailwindcss/postcss": {} },
};

export default config;
