
export default function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { password } = req.body || {};
  const expected = process.env.TUTOR_PASSWORD || '';
  if (!expected) return res.status(500).json({ error: 'TUTOR_PASSWORD not configured' });
  if (password !== expected) return res.status(401).json({ error: 'Invalid password' });

  const hash = simpleHash(expected);
  res.setHeader('Set-Cookie', `auth=${hash}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000; Secure`);
  res.status(200).json({ ok: true });
}

function simpleHash(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return String(h >>> 0);
}
