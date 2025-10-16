
export default function handler(req, res) {
  const out = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (k.startsWith('NEXT_PUBLIC_')) out[k] = v;
  }
  res.status(200).json(out);
}
