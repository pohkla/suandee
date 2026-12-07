export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  const project = process.env.SUPABASE_URL?.trim().replace(/\/$/, '');
  const publicKey = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
  const secret = process.env.SUPABASE_SECRET_KEY?.trim();
  const adminId = process.env.SUANDEE_ADMIN_USER_ID?.trim();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(project ?? '') ||
      !publicKey || !secret?.startsWith('sb_secret_') || !adminId) {
    return res.status(503).json({ error: 'admin_unavailable' });
  }

  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  try {
    const userResponse = await fetch(project + '/auth/v1/user', {
      headers: { apikey: publicKey, authorization },
      signal: AbortSignal.timeout(10000)
    });
    if (!userResponse.ok) return res.status(401).json({ error: 'unauthorized' });
    const user = await userResponse.json();
    if (user.id !== adminId) return res.status(403).json({ error: 'forbidden' });
    if (req.method === 'GET') return res.status(200).json({ allowed: true });

    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = req.body?.password;
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
      return res.status(400).json({ error: 'invalid_input' });
    }

    const created = await fetch(project + '/auth/v1/admin/users', {
      method: 'POST',
      headers: { apikey: secret, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, email_confirm: true }),
      signal: AbortSignal.timeout(10000)
    });
    if (!created.ok) {
      const detail = await created.json().catch(() => ({}));
      const conflict = ['email_exists', 'user_already_exists'].includes(detail.error_code ?? detail.code);
      return res.status(conflict ? 409 : 502).json({ error: 'create_failed' });
    }
    return res.status(201).json({ created: true });
  } catch {
    return res.status(502).json({ error: 'auth_unavailable' });
  }
}
