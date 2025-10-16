
// Robust CSV parser handling CRLF/CR/LF, quoted cells, commas, and extra whitespace
export function parseCSV(text) {
  if (!text) return [];
  const norm = text.replace(/\r\n|\r/g, "\n");
  const rows = [];
  let cell = '';
  let row = [];
  let inQuotes = false;
  for (let i = 0; i < norm.length; i++) {
    const ch = norm[i];
    const next = norm[i+1];
    if (inQuotes) {
      if (ch === '"') {
        if (next === '"') { // escaped quote
          cell += '"'; i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  // last cell
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  if (rows.length === 0) return [];

  // Trim whitespace
  const trimmed = rows.map(r => r.map(c => (c ?? '').trim()));

  const header = trimmed[0].map(h => (h || '').toLowerCase().trim());
  const data = trimmed.slice(1).filter(r => r.some(c => c && c.length));

  return data.map(r => {
    const obj = {};
    for (let i = 0; i < header.length; i++) {
      const key = header[i] || `col${i}`;
      obj[key] = (r[i] ?? '').trim();
    }
    return obj;
  });
}

export function normalizeStrand(s) {
  if (!s) return s;
  const t = s.trim();
  return t.replace(/^the\s+/i, ''); // remove leading "The "
}

// Contacts mapping
export function mapContacts(rows) {
  return rows.map(r => {
    const get = (k) => {
      const v = r[k] ?? r[k.toLowerCase()] ?? r[k.toUpperCase()];
      return typeof v === 'string' ? v.trim() : v;
    };
    const id = get('id') || '';
    const firstName = get('firstname') || get('first_name') || '';
    const lastName = get('lastname') || get('last_name') || '';
    const parentName = get('parentname') || get('parent_name') || '';
    const parentEmail = get('parentemail') || get('parent_email') || '';
    const yearsRaw = get('years') || '';
    const years = yearsRaw.split(/\s*[|,]\s*/).filter(Boolean);
    return { id, firstName, lastName, parentName, parentEmail, years };
  }).filter(c => c.parentEmail && c.firstName);
}

// Curriculum mapping
export function mapCurriculum(rows) {
  return rows.map(r => {
    const get = (k) => {
      const v = r[k] ?? r[k.toLowerCase()] ?? r[k.toUpperCase()];
      return typeof v === 'string' ? v.trim() : v;
    };
    const year = get('year');
    const subject = get('subject');
    const strandOrig = get('strand');
    const strand = normalizeStrand(strandOrig);
    const lesson = get('lesson');
    const topic = get('topic');
    const template1 = get('template1') || '';
    const template2 = get('template2') || '';
    const template3 = get('template3') || '';
    return { year, subject, strand, strandOrig, lesson, topic, template1, template2, template3 };
  }).filter(r => r.year && r.subject && r.strand && r.lesson);
}

export function unique(arr) {
  return Array.from(new Set(arr));
}

export function stringifyStable(obj) {
  return JSON.stringify(obj, Object.keys(obj).sort());
}
