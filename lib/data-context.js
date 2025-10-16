
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { parseCSV, mapContacts, mapCurriculum, unique, stringifyStable } from './csv';
import { getPublicEnv } from './env';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [contacts, setContacts] = useState([]);
  const [curriculum, setCurriculum] = useState([]);
  const [contactsUrl, setContactsUrl] = useState('');
  const [curriculumUrl, setCurriculumUrl] = useState('');
  const [refreshMs, setRefreshMs] = useState(0);
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState({ contacts: true, curriculum: true });

  const lastContactsJson = useRef('');
  const lastCurriculumJson = useRef('');

  // Load env & data at startup
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const env = await getPublicEnv();
      let cUrl = env.NEXT_PUBLIC_CONTACTS_CSV_URL || '';
      let kUrl = env.NEXT_PUBLIC_CURRICULUM_CSV_URL || '';

      // Optional remembered contacts link
      if (typeof window !== 'undefined') {
        const remembered = localStorage.getItem('contacts_csv_url');
        if (remembered) cUrl = remembered;
      }

      setContactsUrl(cUrl);
      setCurriculumUrl(kUrl);
      setRefreshMs(parseInt(env.NEXT_PUBLIC_SHEET_REFRESH_MS || '0', 10) || 0);

      await Promise.all([
        loadContacts(cUrl, cancelled),
        loadCurriculum(kUrl, cancelled),
      ]);

      if (!cancelled) {
        const readAt = new Date().toLocaleString();
        setInfo(`Using Google Sheets (read at ${readAt})`);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Optional auto-refresh
  useEffect(() => {
    if (!refreshMs || refreshMs <= 0) return;
    let cancelled = false;
    const tick = async () => {
      if (contactsUrl) await loadContacts(contactsUrl, cancelled, true);
      if (curriculumUrl) await loadCurriculum(curriculumUrl, cancelled, true);
    };
    const id = setInterval(tick, refreshMs);
    return () => { cancelled = true; clearInterval(id); };
  }, [refreshMs, contactsUrl, curriculumUrl]);

  const withCacheBuster = (url) => {
    if (!url) return url;
    const u = new URL(url, typeof window === 'undefined' ? 'http://localhost' : window.location.origin);
    u.searchParams.set('cb', Date.now().toString());
    return url.includes('http') ? u.href : `${url}${url.includes('?') ? '&' : '?'}cb=${Date.now()}`;
  };

  async function loadContacts(url, cancelled=false, isRefresh=false) {
    if (!url) return;
    if (!isRefresh) setLoading((s) => ({ ...s, contacts: true }));
    try {
      const res = await fetch(withCacheBuster(url));
      const text = await res.text();
      if (cancelled) return;
      const rows = parseCSV(text);
      const mapped = mapContacts(rows);
      const json = JSON.stringify(mapped);
      if (json !== lastContactsJson.current) {
        lastContactsJson.current = json;
        setContacts(mapped);
      }
    } catch (e) {
      console.error('Failed to load contacts CSV', e);
    } finally {
      if (!cancelled) setLoading((s) => ({ ...s, contacts: false }));
    }
  }

  async function loadCurriculum(url, cancelled=false, isRefresh=false) {
    if (!url) return;
    if (!isRefresh) setLoading((s) => ({ ...s, curriculum: true }));
    try {
      const res = await fetch(withCacheBuster(url));
      const text = await res.text();
      if (cancelled) return;
      const rows = parseCSV(text);
      const mapped = mapCurriculum(rows);
      const json = JSON.stringify(mapped);
      if (json !== lastCurriculumJson.current) {
        lastCurriculumJson.current = json;
        setCurriculum(mapped);
      }
    } catch (e) {
      console.error('Failed to load curriculum CSV', e);
    } finally {
      if (!cancelled) setLoading((s) => ({ ...s, curriculum: false }));
    }
  }

  // Contacts admin helpers
  async function mergeContactsFrom(url) {
    const res = await fetch(withCacheBuster(url));
    const text = await res.text();
    const rows = parseCSV(text);
    const incoming = mapContacts(rows);
    const byId = new Map(contacts.map(c => [c.id || `${c.firstName}|${c.parentEmail}`.toLowerCase(), c]));
    for (const c of incoming) {
      const key = (c.id || `${c.firstName}|${c.parentEmail}`).toLowerCase();
      byId.set(key, { ...byId.get(key), ...c });
    }
    const merged = Array.from(byId.values());
    setContacts(merged);
  }

  async function replaceContactsFrom(url) {
    const res = await fetch(withCacheBuster(url));
    const text = await res.text();
    const rows = parseCSV(text);
    const incoming = mapContacts(rows);
    setContacts(incoming);
  }

  const value = useMemo(() => ({
    contacts, setContacts,
    curriculum, setCurriculum,
    contactsUrl, setContactsUrl,
    curriculumUrl, setCurriculumUrl,
    refreshMs, setRefreshMs,
    info, setInfo,
    loading,
    loadContacts, loadCurriculum,
    mergeContactsFrom, replaceContactsFrom,
  }), [contacts, curriculum, contactsUrl, curriculumUrl, refreshMs, info, loading]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within a DataProvider');
  return ctx;
}

export function substitute(template, { name, topic }) {
  return (template || '').replaceAll('{name}', name || '').replaceAll('{topic}', topic || '');
}
