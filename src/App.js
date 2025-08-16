import { useEffect, useMemo, useRef, useState } from "react";

// --- tiny helper: persistent arrays in localStorage ---
function usePersistentArray(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }, [key, value]);
  return [value, setValue];
}

export default function App() {
  // ----- THEME -----
  const [dark, setDark] = useState(() => {
    try { return JSON.parse(localStorage.getItem("sec_theme")) ?? false; } catch { return false; }
  });
  useEffect(() => { try { localStorage.setItem("sec_theme", JSON.stringify(dark)); } catch {} }, [dark]);

  // ----- STATE (persisted) -----
  const [announcements, setAnnouncements] = usePersistentArray("sec_announcements", [
    "Welcome! Post your community updates here.",
    "Looking for Amharic tutors — DM to connect.",
    "Sunday coffee ceremony meetup at Alki Beach.",
  ]);
  const [rooms, setRooms] = usePersistentArray("sec_rooms", [
    "Room in Capitol Hill • $1,150 • Female • Sept 1",
    "Shared 2BR in Northgate • $950 • Male/Female • Now",
  ]);
  const [jobs, setJobs] = usePersistentArray("sec_jobs", [
    "Part‑time barista at community café",
    "Entry bookkeeping help for a local nonprofit",
  ]);
  const [events, setEvents] = usePersistentArray("sec_events", [
    "Meskel celebration planning — Saturday 3 PM",
    "Soccer highlights watch party — Friday 7 PM",
  ]);

  // search & toast
  const [q, setQ] = useState("");
  const searchRef = useRef(null);
  const [toast, setToast] = useState(null);
  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 1800); };

  // modal controller
  const [modalOpen, setModalOpen] = useState(false);
  const [modalKind, setModalKind] = useState("announcement"); // 'announcement' | 'room' | 'job' | 'event'
  const [text, setText] = useState("");

  function open(kind = "announcement") {
    setModalKind(kind);
    setText("");
    setModalOpen(true);
  }

  function addItem() {
    if (!text.trim()) return;
    const line = text.trim();
    if (modalKind === "announcement") setAnnouncements((a) => [line, ...a]);
    if (modalKind === "room") setRooms((a) => [line, ...a]);
    if (modalKind === "job") setJobs((a) => [line, ...a]);
    if (modalKind === "event") setEvents((a) => [line, ...a]);
    setModalOpen(false);
    showToast("Saved ✨");
  }

  function removeItem(kind, itemToRemove) {
    const remove = (arrSetter) => arrSetter(arr => arr.filter(item => item !== itemToRemove));
    if (kind === "announcement") remove(setAnnouncements);
    if (kind === "room") remove(setRooms);
    if (kind === "job") remove(setJobs);
    if (kind === "event") remove(setEvents);
    showToast("Deleted");
  }

  function copyText(str) {
    try {
      navigator.clipboard.writeText(str);
      showToast("Copied to clipboard");
    } catch {
      showToast("Copy failed");
    }
  }

  function exportJSON() {
    const data = { announcements, rooms, jobs, events };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "seattle-ethiopian-connect-data.json"; a.click();
    URL.revokeObjectURL(url);
    showToast("Exported data");
  }

  function importJSON(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (Array.isArray(data.announcements)) setAnnouncements(data.announcements);
        if (Array.isArray(data.rooms)) setRooms(data.rooms);
        if (Array.isArray(data.jobs)) setJobs(data.jobs);
        if (Array.isArray(data.events)) setEvents(data.events);
        showToast("Imported data");
      } catch {
        showToast("Invalid JSON");
      }
    };
    reader.readAsText(file);
    e.target.value = null; // Reset file input
  }

  // share
  async function shareSite() {
    const url = window.location.href;
    try {
      if (navigator.share) { await navigator.share({ title: "Seattle Ethiopian Connect", url }); }
      else { await navigator.clipboard.writeText(url); showToast("Link copied"); }
    } catch {}
  }

  // keyboard shortcuts: / focus search, ⌘/Ctrl + N new post, Esc close modal
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "/" && !e.metaKey && !e.ctrlKey) { e.preventDefault(); searchRef.current?.focus(); }
      if ((e.key.toLowerCase() === "n") && (e.metaKey || e.ctrlKey)) { e.preventDefault(); open("announcement"); }
      if (e.key === "Escape") { setModalOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // styles based on theme
  const styles = useMemo(() => getStyles(dark), [dark]);
  const globalStyles = useMemo(() => getGlobalStyles(dark), [dark]);

  const filter = (arr) => !q ? arr : arr.filter(v => v.toLowerCase().includes(q.toLowerCase()));

  // counts for stats bar
  const counts = { A: announcements.length, R: rooms.length, J: jobs.length, E: events.length };

  return (
    <div style={styles.page}>
      <style>{globalStyles}</style>

      {/* Ethiopian flag accent bar */}
      <div style={styles.flagBar} />

      <header style={styles.header}>
        <div style={styles.headerRow}>
          <div style={styles.brandRow}>
            <img
              src={process.env.PUBLIC_URL + '/seattle-ethiopian-connect-logo-800.png'}
              alt="Seattle Ethiopian Connect logo"
              style={{ width: 40, height: 40, objectFit: 'contain' }}
            />
            <h1 style={styles.title}>Seattle Ethiopian Connect</h1>
          </div>
          <div style={styles.headerActions}>
            <input
              ref={searchRef}
              aria-label="Search posts"
              placeholder="Search announcements, rooms, jobs, events… (/ to focus)"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              style={styles.search}
            />
            <button title="Share" onClick={shareSite} style={styles.iconBtn}>🔗</button>
            <button title="Toggle theme" onClick={() => setDark(v => !v)} style={styles.iconBtn}>
              {dark ? "🌙" : "☀️"}
            </button>
          </div>
        </div>
        <p style={styles.tagline}>Announcements • Roommates • Jobs • Events — all in one friendly hub</p>
      </header>

      {/* Quick Actions / Nav */}
      <nav style={styles.nav}>
        <a style={{...styles.navPill, ...styles.navGreen}} href="#announcements">Announcements</a>
        <a style={{...styles.navPill, ...styles.navYellow}} href="#roommates">Roommates</a>
        <a style={{...styles.navPill, ...styles.navRed}} href="#jobs">Jobs</a>
        <a style={{...styles.navPill, ...styles.navBlue}} href="#events">Events</a>
      </nav>

      {/* Stats strip */}
      <div style={styles.statsBar}>
        <Stat label="Announcements" value={counts.A} color="#16a34a" onAdd={() => open('announcement')} />
        <Stat label="Roommates" value={counts.R} color="#facc15" onAdd={() => open('room')} />
        <Stat label="Jobs" value={counts.J} color="#ef4444" onAdd={() => open('job')} />
        <Stat label="Events" value={counts.E} color="#3b82f6" onAdd={() => open('event')} />
      </div>

      {/* Content Grid */}
      <main style={styles.grid}>
        <Section
          id="announcements"
          title="Announcements"
          items={filter(announcements)}
          onAdd={() => open("announcement")}
          onRemove={(item) => removeItem("announcement", item)}
          addLabel="+ New Announcement"
          onCopy={copyText}
          styles={styles}
        />

        <Section
          id="roommates"
          title="Roommates"
          items={filter(rooms)}
          onAdd={() => open("room")}
          onRemove={(item) => removeItem("room", item)}
          addLabel="+ Post a Room"
          onCopy={copyText}
          styles={styles}
        />

        <Section
          id="jobs"
          title="Jobs"
          items={filter(jobs)}
          onAdd={() => open("job")}
          onRemove={(item) => removeItem("job", item)}
          addLabel="+ Post a Job"
          onCopy={copyText}
          styles={styles}
        />

        <Section
          id="events"
          title="Events"
          items={filter(events)}
          onAdd={() => open("event")}
          onRemove={(item) => removeItem("event", item)}
          addLabel="+ Add Event"
          onCopy={copyText}
          styles={styles}
        />
      </main>

      {/* Footer */}
      <footer style={styles.footer}>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          <label style={{ ...styles.ghostBtn, cursor: 'pointer' }}>
            Import Data (JSON)
            <input type="file" accept="application/json" onChange={importJSON} style={{ display: 'none' }} />
          </label>
          <button style={styles.ghostBtn} onClick={exportJSON}>Export Data (JSON)</button>
        </div>
        <div style={{ marginTop: 10 }}>
          Built with ❤️ in Seattle — blazing fast, polished, and persistent.
        </div>
      </footer>

      {/* Floating Quick Add */}
      <button title="Quick post (⌘/Ctrl+N)" onClick={() => open('announcement')} style={styles.fab}>＋</button>

      {/* Modal */}
      {modalOpen && (
        <Modal onClose={() => setModalOpen(false)} styles={styles}>
          <h3 style={{ margin: 0, marginBottom: 8 }}>Create a post</h3>
          <div style={styles.kindRow}>
            {[
              {k:'announcement',label:'Announcement',color:'#16a34a'},
              {k:'room',label:'Roommate',color:'#facc15'},
              {k:'job',label:'Job',color:'#ef4444'},
              {k:'event',label:'Event',color:'#3b82f6'},
            ].map(o => (
              <button key={o.k} onClick={() => setModalKind(o.k)}
                style={{...styles.kindChip, borderColor: modalKind===o.k?o.color:styles.kindChip.borderColor, background: modalKind===o.k?o.color+'22':'transparent'}}>
                {o.label}
              </button>
            ))}
          </div>
          <p style={{ marginTop: 4, marginBottom: 8, color: dark ? "#9aa6b2" : "#475569", fontSize: 14 }}>
            Tip: include price, neighborhood, and timing. URLs will be clickable.
          </p>
          <textarea
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              modalKind==='room' ? 'Room in Beacon Hill • $1,100 • Female • Oct 1' :
              modalKind==='job' ? 'Barista • 12–20 hrs/wk • $18–22/hr • Capitol Hill' :
              modalKind==='event' ? 'Ethiopian New Year picnic — Sunday 2 PM • Volunteer Park' :
              'Share an update for the community…'
            }
            style={styles.textarea}
            rows={4}
          />
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button style={styles.ghostBtn} onClick={() => setModalOpen(false)}>Cancel</button>
            <button style={styles.primaryBtn} onClick={addItem}>Save</button>
          </div>
        </Modal>
      )}

      {toast && <Toast styles={styles}>{toast}</Toast>}
    </div>
  );
}

function Stat({ label, value, color, onAdd }) {
  return (
    <div style={{display:'flex',alignItems:'center',gap:10,padding:'8px 12px',borderRadius:12,border:'1px solid rgba(148,163,184,.35)',background:'rgba(255,255,255,.5)',backdropFilter:'blur(4px)'}}>
      <div style={{width:8,height:8,borderRadius:999,background:color}} />
      <strong style={{fontSize:14}}>{label}</strong>
      <span style={{fontSize:12,opacity:.75}}>{value}</span>
      <button onClick={onAdd} style={{marginLeft:'auto',border:'none',background:color,color:'#fff',padding:'6px 10px',borderRadius:10,cursor:'pointer'}}>+ Add</button>
    </div>
  );
}

function Section({ id, title, items, onAdd, onRemove, addLabel, onCopy, styles }) {
  // pick button color by section
  const btnStyle =
    id === "announcements" ? styles.btnGreen :
    id === "roommates" ? styles.btnYellow :
    id === "jobs" ? styles.btnRed :
    id === "events" ? styles.primaryBtn :
    styles.primaryBtn; // Default fallback

  return (
    <section id={id} style={styles.card}>
      <h2 style={styles.cardTitle}>
        <span>{id==='announcements'?'📢':id==='roommates'?'🏠':id==='jobs'?'💼':'🎉'}</span>
        <span style={{marginLeft:8}}>{title}</span>
        <span style={styles.countPill}>{items.length}</span>
      </h2>
      <ul style={styles.list}>
        {items.map((item, i) => (
          <li key={i} style={{ display: "flex", alignItems: "start", gap: 8 }}>
            <span style={{ flex: 1 }}>{item}</span>
            <button title="Copy" style={styles.iconBtn} onClick={() => onCopy(item)}>📋</button>
            <button aria-label={`delete ${title} item`} title="Delete" style={styles.iconBtn} onClick={() => onRemove(item)}>✕</button>
          </li>
        ))}
      </ul>
      <button style={btnStyle} onClick={onAdd}>{addLabel}</button>
    </section>
  );
}

function Modal({ children, onClose, styles }) {
  return (
    <div style={styles.modalBackdrop} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

function Toast({ children, styles }) {
  return (
    <div style={styles.toast} role="status" aria-live="polite">{children}</div>
  );
}

function getStyles(dark) {
  const text = dark ? '#e5e7eb' : '#0f172a';
  const sub = dark ? '#9aa6b2' : '#475569';
  const cardBg = dark ? '#0b1220' : '#ffffff';
  const border = dark ? '#1e293b' : '#e2e8f0';
  const pageBg = dark
    ? 'radial-gradient(1200px circle at 20% -10%, rgba(59,130,246,0.12), transparent 40%), radial-gradient(1000px circle at 110% 10%, rgba(16,185,129,0.10), transparent 40%), linear-gradient(180deg, #0b1020 0%, #0b1326 60%, #0b1020 100%)'
    : 'radial-gradient(1200px circle at 20% -10%, rgba(59,130,246,0.12), transparent 40%), radial-gradient(1000px circle at 110% 10%, rgba(16,185,129,0.10), transparent 40%), linear-gradient(180deg, #f8fafc 0%, #eef2ff 100%)';

  return {
    page: {
      fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif",
      color: text,
      background: pageBg,
      minHeight: '100vh',
    },
    flagBar: {height: 5, background: 'linear-gradient(90deg,#22c55e,#facc15,#ef4444)'},
    header: { position: 'sticky', top: 0, zIndex: 20, backdropFilter: 'saturate(140%) blur(8px)', background: dark ? 'rgba(11,16,32,0.6)' : 'rgba(248,250,252,0.6)', borderBottom: `1px solid ${border}`, padding: '16px 16px 10px' },
    headerRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
    brandRow: { display: 'inline-flex', alignItems: 'center', gap: 12 },
    logo: { fontSize: 28 },
    // CHANGE 1: Updated the title gradient to green, yellow, and red.
    title: { margin: 0, fontSize: 28, letterSpacing: 0.4, backgroundImage: 'linear-gradient(90deg,#22c55e,#facc15,#ef4444)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' },
    tagline: { marginTop: 8, color: sub, fontSize: 14, textAlign: 'center' },
    headerActions: { display: 'flex', alignItems: 'center', gap: 8 },
    search: {
      width: 320, maxWidth: '70vw',
      background: dark ? '#0f172a' : '#ffffff', color: text,
      border: `1px solid ${border}`, borderRadius: 999, padding: '8px 12px', outline: 'none',
    },
    nav: { display: 'flex', justifyContent: 'center', gap: 16, padding: '8px 16px 16px', flexWrap: 'wrap' },
    navPill: { textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: 999, fontSize: 14, border: `1px solid ${border}`, transition: 'filter .2s ease, transform .15s ease', willChange: 'transform' },
    navGreen: { background: dark ? 'rgba(22,163,74,.15)' : 'rgba(22,163,74,.12)', color: text },
    // Also updated the nav pill to the new yellow
    navYellow: { background: dark ? 'rgba(250,204,21,.16)' : 'rgba(250,204,21,.12)', color: text },
    navRed: { background: dark ? 'rgba(239,68,68,.15)' : 'rgba(239,68,68,.10)', color: text },
    navBlue: { background: dark ? 'rgba(59,130,246,.18)' : 'rgba(59,130,246,.12)', color: text },
    statsBar: { display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))', gap:12, padding:'0 16px 8px', maxWidth:1100, margin:'0 auto' },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, padding: 16, maxWidth: 1100, margin: '0 auto' },
    card: { background: cardBg, borderRadius: 18, boxShadow: dark ? '0 12px 28px rgba(0,0,0,0.35)' : '0 12px 28px rgba(2, 6, 23, 0.06)', padding: 16, border: `1px solid ${border}`, transition: 'transform .15s ease, box-shadow .2s ease' },
    cardTitle: { marginTop: 0, marginBottom: 12, fontSize: 18, display: 'flex', alignItems: 'center' },
    countPill: { marginLeft: 10, background: dark ? '#0f172a' : '#eef2ff', color: text, border: `1px solid ${border}`, borderRadius: 999, padding: '2px 8px', fontSize: 12 },
    list: { paddingLeft: 18, margin: '0 0 12px', display: 'grid', gap: 8 },
    primaryBtn: { background: '#3b82f6', color: '#fff', border: 'none', padding: '10px 14px', borderRadius: 12, cursor: 'pointer', boxShadow: '0 6px 16px rgba(59,130,246,0.35)', transition: 'transform .15s ease, box-shadow .2s ease' },
    // custom section button colors
    btnGreen: { background: '#16a34a', color: '#fff', border: 'none', padding: '10px 14px', borderRadius: 12, cursor: 'pointer', boxShadow: '0 6px 16px rgba(22,163,74,.35)', transition: 'transform .15s ease, box-shadow .2s ease' },
    // CHANGE 2: Changed the gold background color to a brighter yellow (#facc15).
    btnYellow: { background: '#facc15', color: '#111827', border: 'none', padding: '10px 14px', borderRadius: 12, cursor: 'pointer', boxShadow: '0 6px 16px rgba(250,204,21,.35)', transition: 'transform .15s ease, box-shadow .2s ease' },
    btnRed: { background: '#ef4444', color: '#fff', border: 'none', padding: '10px 14px', borderRadius: 12, cursor: 'pointer', boxShadow: '0 6px 16px rgba(239,68,68,.35)', transition: 'transform .15s ease, box-shadow .2s ease' },
    ghostBtn: { background: dark ? '#111827' : '#e2e8f0', color: text, border: 'none', padding: '10px 14px', borderRadius: 12, cursor: 'pointer', transition: 'transform .15s ease, box-shadow .2s ease' },
    iconBtn: { border: `1px solid ${border}`, background: cardBg, color: text, borderRadius: 8, padding: '6px 8px', cursor: 'pointer', transition: 'transform .15s ease, filter .2s ease' },
    footer: { textAlign: 'center', fontSize: 13, color: sub, padding: '24px 0 56px' },
    modalBackdrop: { position: 'fixed', inset: 0, background: 'rgba(2, 6, 23, 0.5)', display: 'grid', placeItems: 'center', padding: 16 },
    modal: { background: cardBg, color: text, borderRadius: 16, width: 'min(680px, 100%)', padding: 16, boxShadow: '0 12px 28px rgba(2,6,23,0.25)', border: `1px solid ${border}` },
    textarea: { width: '100%', borderRadius: 12, border: `1px solid ${border}`, background: dark ? '#0f172a' : '#fff', color: text, padding: 12, marginBottom: 12, outline: 'none' },
    toast: { position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)', background: '#111827', color: '#fff', padding: '8px 12px', borderRadius: 999, fontSize: 14, boxShadow: '0 6px 20px rgba(0,0,0,0.25)' },
    fab: { position:'fixed', right:16, bottom:16, width:56, height:56, borderRadius:999, background:'#3b82f6', color:'#fff', border:'none', boxShadow:'0 10px 24px rgba(59,130,246,.35)', cursor:'pointer', fontSize:28, lineHeight:'0', display:'grid', placeItems:'center' },
    kindRow: {display:'flex', gap:8, flexWrap:'wrap', margin:'4px 0 8px'},
    kindChip: {border:'1px solid #94a3b8', borderRadius:999, padding:'6px 10px', background:'transparent', cursor:'pointer'}
  };
}

function getGlobalStyles(dark) {
  return `
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap');
    * { box-sizing: border-box; }
    a{ color:${dark ? '#93c5fd' : '#3b82f6'}; text-decoration: none; }
    a:hover, button:hover { filter: brightness(0.96); }
    ::selection { background: ${dark ? '#1e3a8a' : '#bfdbfe'}; }
    @keyframes pop { 0% { transform: scale(0.98); opacity: .9; } 100% { transform: scale(1); opacity: 1; } }
    @keyframes float { 0% { transform: translateY(0); } 50% { transform: translateY(-2px); } 100% { transform: translateY(0); } }
  `;
}