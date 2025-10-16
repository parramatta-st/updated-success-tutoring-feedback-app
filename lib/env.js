
export async function getPublicEnv() {
  // Try compile-time values first
  const env = {
    NEXT_PUBLIC_CONTACTS_CSV_URL: process.env.NEXT_PUBLIC_CONTACTS_CSV_URL,
    NEXT_PUBLIC_CURRICULUM_CSV_URL: process.env.NEXT_PUBLIC_CURRICULUM_CSV_URL,
    NEXT_PUBLIC_SHEET_REFRESH_MS: process.env.NEXT_PUBLIC_SHEET_REFRESH_MS,
  };
  const haveAll = !!(env.NEXT_PUBLIC_CONTACTS_CSV_URL && env.NEXT_PUBLIC_CURRICULUM_CSV_URL);
  if (typeof window !== 'undefined' && !haveAll) {
    try {
      const res = await fetch('/api/public-env');
      if (res.ok) {
        const data = await res.json();
        return { ...env, ...data };
      }
    } catch (e) {
      console.warn('Failed to fetch /api/public-env', e);
    }
  }
  return env;
}
