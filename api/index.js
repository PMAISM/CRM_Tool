// placeholder — overwritten during build by esbuild
// Must exist in git so Vercel detects it as a serverless function before buildCommand runs.
export default (req, res) => res.status(503).json({ error: 'Build in progress' });
