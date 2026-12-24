// Used by `npm run build:compat` (webpack). The default Turbopack build uses
// the @tailwindcss/turbopack loader configured in next.config.ts.
const config = process.env.NEXT_COMPAT_BUILD ? { plugins: { "@tailwindcss/postcss": {} } } : { plugins: {} };
export default config;
