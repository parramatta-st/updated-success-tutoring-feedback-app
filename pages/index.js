
import { useEffect, useMemo, useState } from 'react';
import { useData, substitute } from '../lib/data-context';

function LogoTitle() {
  return (
    <div className="brand">
      <img src="/logo.svg" alt="Logo" onError={(e)=>{e.currentTarget.src='/logo.png'}}/>
      <h1>Lesson Feedback</h1>
    </div>
  );
}

export default function Home() {
  const { info, loading, contacts, curriculum, contactsUrl, curriculumUrl } = useData();
  const [tab, setTab] = useState('feedback');

  return (
    <div className="container">
      <div className="header">
        <LogoTitle/>
        <div className="tabs">
          <button className={tab==='feedback'?'primary':''} onClick={()=>setTab('feedback')}>Feedback</button>
          <button className={tab==='contacts'?'primary':''} onClick={()=>setTab('contacts')}>Contacts</button>
          <button onClick={async()=>{ await fetch('/api/logout'); window.location.href='/login'; }} className="secondary">Logout</button>
        </div>
      </div>

      {info && <div className="info">{info}<br/><span className="small">Contacts: {contactsUrl || 'n/a'}<br/>Curriculum: {curriculumUrl || 'n/a'}</span></div>}

      {tab === 'feedback' ? (
        <FeedbackFlow />
      ) : (
        <ContactsAdmin />
      )}

      <footer>
        <div className="hr"></div>
        <div>© {new Date().getFullYear()} Lesson Feedback. Internal tool.</div>
      </footer>
    </div>
  );
}

function FeedbackFlow() {
  const { loading, contacts, curriculum } = useData();
  const [studentId, setStudentId] = useState('');
  const [year, setYear] = useState('');
  const [subject, setSubject] = useState('');
  const [strand, setStrand] = useState('');
  const [lesson, setLesson] = useState('');
  const [draft, setDraft] = useState('');
  const [sendState, setSendState] = useState({ status: 'idle', message: '' });

  const students = contacts;
  const selectedStudent = useMemo(() => students.find(s => (s.id || `${s.firstName}|${s.parentEmail}`).toString() === studentId), [students, studentId]);

  // Year options based on selected student (or all contacts)
  const allYearsSet = useMemo(() => new Set(contacts.flatMap(c => c.years || [])), [contacts]);
  const studentYears = useMemo(() => selectedStudent ? (selectedStudent.years || []) : Array.from(allYearsSet), [selectedStudent, allYearsSet]);
  const yearOptions = Array.from(new Set(studentYears)).sort();

  // Subjects by year
  const subjects = useMemo(() => {
    return Array.from(new Set(curriculum.filter(r => !year || r.year === year).map(r => r.subject))).sort();
  }, [curriculum, year]);

  // Strands by year + subject
  const strands = useMemo(() => {
    const s = Array.from(new Set(curriculum.filter(r => (!year || r.year === year) && (!subject || r.subject === subject)).map(r => r.strand))).sort();
    return s;
  }, [curriculum, year, subject]);

  // Lessons for Y/S/Strand
  const lessons = useMemo(() => {
    return curriculum.filter(r => (!year || r.year === year) && (!subject || r.subject === subject) && (!strand || r.strand === strand)).map(r => r.lesson);
  }, [curriculum, year, subject, strand]);

  const selectedRow = useMemo(() => {
    return curriculum.find(r => r.year === year && r.subject === subject && r.strand === strand && r.lesson === lesson);
  }, [curriculum, year, subject, strand, lesson]);

  useEffect(() => {
    // reset dependent selections
    setSubject('');
    setStrand('');
    setLesson('');
    setDraft('');
  }, [year]);

  useEffect(() => {
    setStrand('');
    setLesson('');
    setDraft('');
  }, [subject]);

  useEffect(() => {
    setLesson('');
    setDraft('');
  }, [strand]);

  const templates = [
    { id: 't1', label: 'Template 1', value: selectedRow?.template1 || '' },
    { id: 't2', label: 'Template 2', value: selectedRow?.template2 || '' },
    { id: 't3', label: 'Template 3', value: selectedRow?.template3 || '' },
  ];

  const topic = selectedRow?.topic || '';
  const substitutedTemplates = templates.map(t => ({ ...t, rendered: substitute(t.value, { name: selectedStudent?.firstName, topic }) }));

  const subjectLine = useMemo(() => {
    const firstName = selectedStudent?.firstName || 'Student';
    const lessonNum = (lesson || '').toString();
    const num = lessonNum.replace(/[^0-9]/g, '') || lessonNum; // if not numeric, use as-is
    if (!subject || !strand || !lesson) return '';
    return `${firstName} – ${subject} • ${strand} • Lesson ${num}`;
  }, [selectedStudent, subject, strand, lesson]);

  async function sendEmail() {
    if (!selectedStudent || !subject || !strand || !lesson) return;
    setSendState({ status: 'sending', message: '' });
    try {
      const greetingName = selectedStudent.parentName?.trim() || 'Parent';
      const body = `Hi ${greetingName},\n\n${draft}\n\nKind regards,\n`;
      const res = await fetch('/api/send-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: selectedStudent.parentEmail,
          parentName: selectedStudent.parentName,
          studentFirstName: selectedStudent.firstName,
          subjectName: subject,
          strandName: strand,
          lesson: lesson,
          topic,
          body,
        })
      });
      const data = await res.json();
      if (res.ok) {
        setSendState({ status: 'sent', message: 'Email sent successfully.' });
      } else {
        setSendState({ status: 'error', message: data.error || 'Failed to send email' });
      }
    } catch (e) {
      setSendState({ status: 'error', message: e.message });
    }
  }

  return (
    <div>
      {loading.contacts || loading.curriculum ? (
        <div className="card"><div>Loading data…</div></div>
      ) : null}

      <div className="card">
        <h3>Feedback Flow</h3>
        <div className="grid-3">
          <div>
            <label>Student</label>
            <select value={studentId} onChange={e=>setStudentId(e.target.value)}>
              <option value="">Select student…</option>
              {students.map(s => {
                const id = (s.id || `${s.firstName}|${s.parentEmail}`).toString();
                return <option key={id} value={id}>{s.firstName} {s.lastName ? s.lastName : ''} ({s.parentEmail})</option>
              })}
            </select>
          </div>
          <div>
            <label>Year</label>
            <select value={year} onChange={e=>setYear(e.target.value)} disabled={!studentId}>
              <option value="">Select year…</option>
              {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label>Subject</label>
            <select value={subject} onChange={e=>setSubject(e.target.value)} disabled={!year}>
              <option value="">Select subject…</option>
              {subjects.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label>Strand</label>
            <select value={strand} onChange={e=>setStrand(e.target.value)} disabled={!subject}>
              <option value="">Select strand…</option>
              {strands.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label>Lesson</label>
            <select value={lesson} onChange={e=>setLesson(e.target.value)} disabled={!strand}>
              <option value="">Select lesson…</option>
              {lessons.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label>Topic</label>
            <input value={topic} readOnly placeholder="Will load from curriculum CSV"/>
          </div>
        </div>
      </div>

      <div style={{ height: 12 }}/>

      <div className="grid-3">
        {['Template 1','Template 2','Template 3'].map((label, idx) => (
          <div className="card" key={label}>
            <h3>{label}</h3>
            <textarea value={templates[idx].value} readOnly placeholder="Will load from curriculum CSV"/>
            <div style={{ height: 8 }}/>
            <button className="secondary" disabled={!selectedStudent || !selectedRow} onClick={()=>setDraft(substitutedTemplates[idx].rendered)}>Use this</button>
          </div>
        ))}
        <div className="card">
          <h3>Custom message</h3>
          <textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Write a custom message…"/>
          <div className="small">Use {"{name}"} and {"{topic}"} placeholders.</div>
        </div>
      </div>

      <div style={{ height: 12 }}/>

      <div className="card">
        <h3>Email Preview</h3>
        <div className="grid-3">
          <div>
            <label>To</label>
            <input readOnly value={selectedStudent?.parentEmail || ''} />
          </div>
          <div>
            <label>Subject</label>
            <input readOnly value={subjectLine} placeholder="Will auto-fill when you select Year/Subject/Strand/Lesson"/>
          </div>
        </div>
        <div style={{ height: 8 }}/>
        <div className="preview">
          <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{draft}</pre>
        </div>
        <div style={{ height: 8 }}/>
        <div className="flex right">
          <button className="primary" disabled={!draft || !selectedStudent || !subject || !strand || !lesson} onClick={sendEmail}>
            {sendState.status === 'sending' ? 'Sending…' : 'Send to Parent'}
          </button>
        </div>
        {sendState.status === 'sent' && <div className="success" style={{ marginTop: 8 }}>{sendState.message}</div>}
        {sendState.status === 'error' && <div className="error" style={{ marginTop: 8 }}>{sendState.message}</div>}
      </div>
    </div>
  );
}

function ContactsAdmin() {
  const { contacts, setContacts, contactsUrl, curriculumUrl, loadContacts, mergeContactsFrom, replaceContactsFrom } = useData();
  const [sheetUrl, setSheetUrl] = useState(contactsUrl || '');
  const [currUrl, setCurrUrl] = useState(curriculumUrl || '');
  const [remember, setRemember] = useState(false);

  function updateCell(idx, key, value) {
    setContacts((rows) => {
      const next = rows.slice();
      next[idx] = { ...next[idx], [key]: value };
      return next;
    });
  }

  function deleteRow(idx) {
    setContacts((rows) => rows.filter((_, i) => i !== idx));
  }

  function addContact(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const firstName = form.get('firstName')?.toString().trim();
    const parentEmail = form.get('parentEmail')?.toString().trim();
    if (!firstName || !parentEmail) return;
    const lastName = form.get('lastName')?.toString().trim();
    const parentName = form.get('parentName')?.toString().trim();
    const years = (form.get('years')?.toString() || '').split(/\s*[|,]\s*/).filter(Boolean);
    setContacts((rows) => [{ id:'', firstName, lastName, parentName, parentEmail, years }, ...rows]);
    (e.target).reset();
  }

  async function onMerge() {
    if (!sheetUrl) return;
    await mergeContactsFrom(sheetUrl);
    if (remember && typeof window !== 'undefined') {
      localStorage.setItem('contacts_csv_url', sheetUrl);
    }
  }

  async function onReplace() {
    if (!sheetUrl) return;
    await replaceContactsFrom(sheetUrl);
    if (remember && typeof window !== 'undefined') {
      localStorage.setItem('contacts_csv_url', sheetUrl);
    }
  }

  useEffect(() => {
    // Initialize remember from localStorage
    if (typeof window !== 'undefined') {
      const remembered = localStorage.getItem('contacts_csv_url');
      if (remembered) {
        setRemember(true);
        setSheetUrl(remembered);
      }
    }
  }, []);

  return (
    <div>
      <div className="card">
        <h3>Google Sheets Import</h3>
        <div className="row">
          <div className="col" style={{ minWidth: 360 }}>
            <label>Published CSV URL (Contacts)</label>
            <input value={sheetUrl} onChange={e=>setSheetUrl(e.target.value)} placeholder="https://docs.google.com/.../export?format=csv&gid=0" />
            <div className="small">This overrides the contacts sheet for testing. It will auto-load on first page load from <span className="kbd">NEXT_PUBLIC_CONTACTS_CSV_URL</span>.</div>
            <div style={{ marginTop: 8 }}>
              <label style={{ display:'inline-flex', gap:8, alignItems:'center' }}>
                <input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)} /> Remember contacts link on this device
              </label>
            </div>
          </div>
          <div className="col" style={{ minWidth: 360 }}>
            <label>Published CSV URL (Curriculum)</label>
            <input value={currUrl} onChange={e=>setCurrUrl(e.target.value)} placeholder="https://docs.google.com/.../export?format=csv&gid=0" />
            <div className="small">For testing alternate curriculum links. The app always auto-loads from <span className="kbd">NEXT_PUBLIC_CURRICULUM_CSV_URL</span> at startup.</div>
          </div>
        </div>
        <div style={{ height: 8 }}/>
        <div className="flex">
          <button onClick={onMerge}>Merge Contacts</button>
          <button onClick={onReplace}>Replace Contacts</button>
          <button className="secondary" onClick={()=>loadContacts(sheetUrl)}>Load Contacts (one-off)</button>
        </div>
      </div>

      <div style={{ height: 12 }}/>

      <div className="card">
        <h3>Contacts</h3>
        <table className="table">
          <thead>
            <tr><th>First</th><th>Last</th><th>Parent</th><th>Parent Email</th><th>Years</th><th></th></tr>
          </thead>
          <tbody>
            {contacts.map((c, idx) => (
              <tr key={(c.id || idx)}>
                <td><input value={c.firstName} onChange={e=>updateCell(idx,'firstName', e.target.value)} /></td>
                <td><input value={c.lastName||''} onChange={e=>updateCell(idx,'lastName', e.target.value)} /></td>
                <td><input value={c.parentName||''} onChange={e=>updateCell(idx,'parentName', e.target.value)} /></td>
                <td><input value={c.parentEmail} onChange={e=>updateCell(idx,'parentEmail', e.target.value)} /></td>
                <td><input value={(c.years||[]).join(', ')} onChange={e=>updateCell(idx,'years', e.target.value.split(/\s*[|,]\s*/).filter(Boolean))} /></td>
                <td><button onClick={()=>deleteRow(idx)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="hr"></div>
        <form onSubmit={addContact} className="grid-3">
          <div>
            <label>First name *</label>
            <input name="firstName" required />
          </div>
          <div>
            <label>Last name</label>
            <input name="lastName" />
          </div>
          <div>
            <label>Parent name</label>
            <input name="parentName" />
          </div>
          <div>
            <label>Parent email *</label>
            <input name="parentEmail" type="email" required />
          </div>
          <div>
            <label>Years (comma or |)</label>
            <input name="years" placeholder="Year 3, Year 4" />
          </div>
          <div className="flex right" style={{ alignItems:'end' }}>
            <button className="primary" type="submit">Add contact</button>
          </div>
        </form>
      </div>
    </div>
  );
}
