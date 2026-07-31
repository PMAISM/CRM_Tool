// This file is overwritten during build by esbuild.
// It must exist in git so Vercel detects it as a serverless function
// during the pre-build source scan.
module.exports = (req, res) => res.status(503).json({ error: 'Build in progress' });
