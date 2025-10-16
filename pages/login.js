
import { useState } from 'react';

export default function Login() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
      if (res.ok) {
        window.location.href = '/';
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container" style={{ maxWidth: 520 }}>
      <div className="header" style={{ justifyContent: 'center' }}>
        <div className="brand">
          <img src="/logo.svg" alt="Logo" onError={(e)=>{e.currentTarget.src='/logo.png'}}/>
          <h1>Lesson Feedback</h1>
        </div>
      </div>

      <div className="card">
        <h3>Login</h3>
        <p className="small">Enter the tutor password to continue.</p>
        <form onSubmit={onSubmit}>
          <label>Password</label>
          <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" required />
          <div style={{ height: 8 }} />
          <button className="primary" disabled={loading}>{loading ? 'Checking…' : 'Login'}</button>
        </form>
        {error && <div className="error" style={{ marginTop: 10 }}>{error}</div>}
      </div>
    </div>
  );
}
