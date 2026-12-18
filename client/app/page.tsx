'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle, ArrowDown, ArrowRight, Bell, BookOpen, CalendarDays, Check, CheckCircle2,
  ChevronDown, Circle, Clock3, FileText, Filter, Flag, Folder, Inbox, Layers3, Lightbulb,
  ListChecks, LoaderCircle, Menu, MoreHorizontal, Plus, Search, Settings2, Sparkles,
  StickyNote, Target, Trash2, Upload, X,
} from 'lucide-react';
import { api } from '@/lib/api';
import type { Category, Note, NoteSummary, Overview, Priority, Task, TaskStatus } from '@/types';

type Section = 'Dashboard' | 'Notes' | 'My Tasks' | 'AI Insights' | 'My Schedule';
const navItems: { label: Section; icon: typeof Layers3 }[] = [
  { label: 'Dashboard', icon: Layers3 }, { label: 'Notes', icon: StickyNote }, { label: 'My Tasks', icon: ListChecks },
  { label: 'AI Insights', icon: Sparkles }, { label: 'My Schedule', icon: CalendarDays },
];
const priorityNames: Record<Priority, string> = { URGENT: 'Urgent', HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low' };
const statusNames: Record<TaskStatus, string> = { TODO: 'To do', IN_PROGRESS: 'In progress', COMPLETED: 'Completed' };
const dateFmt = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const fullDateFmt = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' });
function formatDate(value?: string | null) { return value ? dateFmt.format(new Date(value)) : 'No due date'; }
function isOverdue(task: Task) { return Boolean(task.dueDate && new Date(task.dueDate) < new Date(new Date().setHours(0, 0, 0, 0)) && task.status !== 'COMPLETED'); }
function displaySource(task: Task) { return task.sources?.[0]?.note?.title || 'Manual task'; }
function findPossibleDuplicateTasks(tasks: Task[]) {
  const groups = new Map<string, Task[]>();
  for (const task of tasks) {
    const key = task.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
    if (key.length < 8) continue;
    const existing = [...groups.entries()].find(([groupKey]) => {
      const a = groupKey.split(' '); const b = key.split(' ');
      const overlap = a.filter((word) => b.includes(word)).length;
      return overlap >= Math.min(3, Math.ceil(Math.min(a.length, b.length) * 0.7));
    });
    if (existing) existing[1].push(task); else groups.set(key, [task]);
  }
  return [...groups.values()].filter((group) => group.length > 1);
}

export default function Home() {
  const [section, setSection] = useState<Section>('Dashboard');
  const [overview, setOverview] = useState<Overview | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<NoteSummary[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [briefing, setBriefing] = useState<{ title: string; items: string[] } | null>(null);
  const [connectionError, setConnectionError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()));
  const [detail, setDetail] = useState<Note | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [noteCategoryFilter, setNoteCategoryFilter] = useState('ALL');
  const [noteSourceFilter, setNoteSourceFilter] = useState('ALL');
  const [noteDateFilter, setNoteDateFilter] = useState('ALL');
  const [noteMode, setNoteMode] = useState<'text' | 'upload'>('text');
  const [captureTitle, setCaptureTitle] = useState('');
  const [captureContent, setCaptureContent] = useState('');
  const [captureSource, setCaptureSource] = useState<'PASTED' | 'MANUAL'>('PASTED');
  const [analyzeCapture, setAnalyzeCapture] = useState(true);
  const [captureFile, setCaptureFile] = useState<File | null>(null);
  const [taskDraft, setTaskDraft] = useState<Partial<Task> & { id?: string }>({});
  const [categoryName, setCategoryName] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [nextOverview, nextTasks, nextNotes, nextCategories, nextBriefing] = await Promise.all([
        api.overview(), api.tasks(), api.notes(), api.categories(), api.briefing(),
      ]);
      setOverview(nextOverview); setTasks(nextTasks); setNotes(nextNotes); setCategories(nextCategories); setBriefing(nextBriefing); setConnectionError('');
    } catch (error) {
      setConnectionError(error instanceof Error ? error.message : 'The API is unavailable.');
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void loadData(); }, [loadData]);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(null), 4200); return () => window.clearTimeout(timer); }, [toast]);
  useEffect(() => {
    if (section !== 'Notes') return;
    const timer = window.setTimeout(() => {
      void api.notes(search, noteDateFilter).then(setNotes).catch((error: unknown) => setConnectionError(error instanceof Error ? error.message : 'Could not search notes.'));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [section, search, noteDateFilter]);

  const showError = (error: unknown) => setToast({ text: error instanceof Error ? error.message : 'Something went wrong.', error: true });
  const showSuccess = (text: string) => setToast({ text });
  const activeTasks = useMemo(() => tasks.filter((task) => task.status !== 'COMPLETED'), [tasks]);
  const duplicateTaskGroups = useMemo(() => findPossibleDuplicateTasks(activeTasks), [activeTasks]);
  const visibleNotes = useMemo(() => notes.filter((note) =>
    (noteCategoryFilter === 'ALL' || (noteCategoryFilter === 'UNCATEGORISED' ? !note.category?.id : note.category?.id === noteCategoryFilter)) &&
    (noteSourceFilter === 'ALL' || note.sourceType === noteSourceFilter)
  ), [notes, noteCategoryFilter, noteSourceFilter]);
  const visibleTasks = useMemo(() => tasks.filter((task) => {
    const matchesText = `${task.title} ${task.description || ''} ${task.owner || ''}`.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'ALL' || (categoryFilter === 'UNCATEGORISED' ? !task.category?.id : task.category?.id === categoryFilter);
    const matchesPriority = priorityFilter === 'ALL' || task.priority === priorityFilter;
    return matchesText && matchesCategory && matchesPriority && (statusFilter === 'ALL' || task.status === statusFilter);
  }), [tasks, search, statusFilter, priorityFilter, categoryFilter]);
  const todayTasks = useMemo(() => activeTasks.filter((task) => task.dueDate && new Date(task.dueDate).toDateString() === new Date().toDateString()), [activeTasks]);
  const calendarTasks = useMemo(() => tasks.filter((task) => task.status !== 'COMPLETED' && task.dueDate), [tasks]);
  const reminderTasks = useMemo(() => activeTasks
    .filter((task) => task.dueDate)
    .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime()), [activeTasks]);

  async function openNote(id: string) {
    setDetailLoading(true); setDetail(null);
    try { setDetail(await api.note(id)); setDetailLoading(false); }
    catch (error) { setDetailLoading(false); showError(error); }
  }
  async function submitCapture(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    try {
      let note: Note;
      if (noteMode === 'upload') {
        if (!captureFile) throw new Error('Choose a document to upload.');
        note = await api.upload(captureFile, captureTitle);
      } else {
        if (!captureContent.trim()) throw new Error('Add some note content first.');
        note = await api.createNote({ title: captureTitle || undefined, originalContent: captureContent, sourceType: captureSource, analyze: analyzeCapture });
      }
      setCaptureOpen(false); setCaptureTitle(''); setCaptureContent(''); setCaptureFile(null); setAnalyzeCapture(true);
      await loadData();
      if (note.analysisError) setToast({ text: `Note saved, but analysis did not finish: ${note.analysisError}`, error: true });
      else showSuccess(note.processingStatus === 'PROCESSED' ? 'Captured, analysed and saved.' : 'Note saved.');
      if (note.id) await openNote(note.id);
    } catch (error) { showError(error); }
    finally { setBusy(false); }
  }
  async function retryAnalysis(id: string) {
    setBusy(true);
    try { const updated = await api.analyse(id); setDetail(updated); await loadData(); showSuccess('Analysis complete. Tasks are linked to their source note.'); }
    catch (error) { showError(error); }
    finally { setBusy(false); }
  }
  async function updateNoteCategory(categoryId: string) {
    if (!detail) return;
    try { setDetail(await api.updateNote(detail.id, { categoryId: categoryId || null })); await loadData(); showSuccess('Category updated.'); }
    catch (error) { showError(error); }
  }
  async function changeTask(id: string, changes: object) {
    try { await api.updateTask(id, changes); await loadData(); }
    catch (error) { showError(error); }
  }
  async function deleteTask(id: string) {
    if (!window.confirm('Delete this task? This cannot be undone.')) return;
    try { await api.deleteTask(id); await loadData(); showSuccess('Task deleted.'); }
    catch (error) { showError(error); }
  }
  async function deleteNote(note: Note) {
    if (!window.confirm(`Delete “${note.title}” and its extracted information?`)) return;
    try { await api.deleteNote(note.id); setDetail(null); await loadData(); showSuccess('Note deleted.'); }
    catch (error) { showError(error); }
  }
  async function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true);
    const form = new FormData(event.currentTarget);
    const data = {
      title: String(form.get('title') || '').trim(), description: String(form.get('description') || '').trim() || null,
      owner: String(form.get('owner') || '').trim() || null, dueDate: form.get('dueDate') ? new Date(`${form.get('dueDate')}T12:00:00`).toISOString() : null,
      priority: String(form.get('priority') || 'MEDIUM'), status: String(form.get('status') || 'TODO'),
      categoryId: String(form.get('categoryId') || '') || null,
    };
    try {
      if (taskDraft.id) await api.updateTask(taskDraft.id, data); else await api.createTask(data);
      setTaskOpen(false); setTaskDraft({}); await loadData(); showSuccess(taskDraft.id ? 'Task updated.' : 'Task created.');
    } catch (error) { showError(error); }
    finally { setBusy(false); }
  }
  async function addCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!categoryName.trim()) return;
    try { await api.createCategory(categoryName.trim()); setCategoryName(''); await loadData(); showSuccess('Category added.'); }
    catch (error) { showError(error); }
  }
  async function deleteCategory(id: string, isCustom: boolean) {
    if (!isCustom || !window.confirm('Delete this category? Notes and tasks will remain uncategorised.')) return;
    try { await api.deleteCategory(id); await loadData(); showSuccess('Category deleted.'); }
    catch (error) { showError(error); }
  }
  async function renameCategory(category: Category) {
    if (!category.isCustom) return;
    const name = window.prompt('Rename category', category.name)?.trim();
    if (!name || name === category.name) return;
    try { await api.updateCategory(category.id, name); await loadData(); showSuccess('Category renamed.'); }
    catch (error) { showError(error); }
  }

  const heading = section === 'My Tasks' ? 'My Tasks' : section;
  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Layers3 size={19} /></div><div className="brand-copy"><div className="brand-name">ORGANISER</div><div className="brand-sub">PERSONAL COMMAND CENTRE</div></div></div>
      <div className="nav-label">Workspace</div>
      <nav className="nav-list" aria-label="Main navigation">{navItems.map(({ label, icon: Icon }) => <button key={label} className={`nav-item ${section === label ? 'active' : ''}`} onClick={() => { setSection(label); setSearch(''); }}><Icon size={17} strokeWidth={1.8} /><span>{label}</span></button>)}</nav>
      <div className="side-spacer" />
      <div className="sidebar-note"><div className="side-note-title"><Sparkles size={14} /> Your knowledge, connected</div><div className="side-note-copy">Capture what matters. Organiser finds the actions, decisions and details worth keeping.</div></div>
      <div className="profile"><div className="avatar">N</div><div className="profile-copy"><div className="profile-name">Personal workspace</div><div className="profile-role">Individual account</div></div><MoreHorizontal size={17} style={{ marginLeft: 'auto', color: '#8390a5' }} /></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="breadcrumb"><span>Workspace</span><ArrowRight size={12} /><strong>{heading}</strong></div><div className="top-actions"><button className="icon-button" aria-label="Manage categories" title="Manage categories" onClick={() => setCategoryOpen(true)}><Settings2 size={16} /></button><button className="icon-button" aria-label="Reminders" title="Reminders" onClick={() => setReminderOpen(true)}><Bell size={16} />{reminderTasks.length > 0 && <span className="notification-dot" />}</button><button className="button primary" onClick={() => { setNoteMode('text'); setCaptureOpen(true); }}><Plus size={15} /> Capture</button></div></header>
      <div className="page">
        {connectionError && <div className="connection-banner"><AlertCircle size={16} /><span><strong>Connect your workspace.</strong> {connectionError} No sample activity is being shown.</span><button className="text-link" onClick={() => { setLoading(true); void loadData(); }}>Retry</button></div>}
        {section === 'Dashboard' && <>
          <div className="page-head"><div><div className="eyebrow">{fullDateFmt.format(new Date())}</div><h1 className="page-title">Your command centre</h1><p className="page-subtitle">A focused view of your notes, priorities and what needs attention.</p></div><button className="button primary" onClick={() => { setNoteMode('text'); setCaptureOpen(true); }}><Plus size={15} /> Capture information</button></div>
          <div className="metrics">
            <Metric icon={StickyNote} label="Notes captured" value={overview?.notes} caption="Your personal knowledge base" />
            <Metric icon={Target} label="Active tasks" value={overview?.activeTasks} caption="Across all your notes" />
            <Metric icon={Clock3} label="Due today" value={overview?.dueToday} caption={overview?.overdue ? `${overview.overdue} overdue` : 'No overdue tasks'} warning={Boolean(overview?.overdue)} />
            <Metric icon={CheckCircle2} label="Completed" value={overview?.completed} caption="Tasks finished" />
          </div>
          <div className="dashboard-grid">
            <div>
              <div className="briefing"><div className="briefing-label"><Sparkles size={15} /> Daily briefing <span className="tag blue">Live overview</span></div><div className="panel-subtitle" style={{ color: '#64738e', marginTop: 6 }}>{briefing?.title || 'A clear view of your responsibilities, based on your saved tasks.'}</div>{briefing?.items.length ? <ul className="briefing-list">{briefing.items.slice(0, 4).map((item, index) => <li key={index}>{item}</li>)}</ul> : <div className="panel-subtitle" style={{ marginTop: 10 }}>No urgent items are currently on your list.</div>}</div>
              <section className="panel"><div className="panel-head"><div><div className="panel-title">Today’s priorities</div><div className="panel-subtitle">Tasks with deadlines today</div></div><button className="text-link" onClick={() => setSection('My Tasks')}>View all <ArrowRight size={12} style={{ verticalAlign: 'middle' }} /></button></div>
                {loading ? <LoadingLine /> : todayTasks.length ? todayTasks.slice(0, 5).map((task) => <TaskLine key={task.id} task={task} onStatus={(status) => void changeTask(task.id, { status })} onSource={() => task.sources[0] && void openNote(task.sources[0].note.id)} />) : <EmptyState icon={CheckCircle2} title="No tasks due today" copy="Your schedule is clear. Add an action or capture a note to get started." action="Add a task" onAction={() => { setTaskDraft({}); setTaskOpen(true); }} />}
              </section>
              <section className="panel"><div className="panel-head"><div><div className="panel-title">Recently captured</div><div className="panel-subtitle">Knowledge added to Organiser</div></div><button className="text-link" onClick={() => setSection('Notes')}>All notes <ArrowRight size={12} style={{ verticalAlign: 'middle' }} /></button></div>
                {loading ? <LoadingLine /> : overview?.recentNotes.length ? overview.recentNotes.map((note) => <NoteLine key={note.id} note={note} onClick={() => void openNote(note.id)} />) : <EmptyState icon={Inbox} title="Your inbox is ready" copy="Capture a meeting, thought or instruction. Organiser will organise the useful parts." action="Capture a note" onAction={() => setCaptureOpen(true)} />}
              </section>
            </div>
            <div>
              <section className="panel"><div className="panel-head"><div><div className="panel-title">Upcoming deadlines</div><div className="panel-subtitle">Your next commitments</div></div><CalendarDays size={16} color="#7888a3" /></div>
                {overview?.upcoming.length ? overview.upcoming.slice(0, 5).map((task) => <div className="list-row" key={task.id}><div className="row-main"><div className="row-title">{task.title}</div><div className="row-meta"><PriorityBadge priority={task.priority} /><span>·</span>{task.owner || 'Owner not set'}</div></div><span className={`due ${isOverdue(task) ? 'overdue' : ''}`}>{formatDate(task.dueDate)}</span></div>) : <div className="empty-copy" style={{ textAlign: 'center', padding: '25px 0' }}>No upcoming deadlines yet.</div>}
              </section>
              <div className="panel"><div className="panel-head"><div><div className="panel-title">Quick actions</div><div className="panel-subtitle">Keep your momentum</div></div></div><div className="quick-actions">
                <button className="quick-card" onClick={() => { setCaptureSource('PASTED'); setNoteMode('text'); setCaptureOpen(true); }}><span className="quick-icon"><FileText size={15} /></span><div className="quick-title">Capture a note</div><div className="quick-copy">Paste or write an update</div></button>
                <button className="quick-card" onClick={() => { setTaskDraft({}); setTaskOpen(true); }}><span className="quick-icon"><ListChecks size={15} /></span><div className="quick-title">Create a task</div><div className="quick-copy">Add a personal action</div></button>
              </div></div>
              <section className="panel"><div className="panel-head"><div><div className="panel-title">Workspace at a glance</div><div className="panel-subtitle">How your information is organised</div></div></div><div className="list-row"><span className="metric-icon"><Folder size={15} /></span><div className="row-main"><div className="row-title">Categories</div><div className="row-meta">Organise notes and tasks</div></div><strong style={{ fontSize: 13 }}>{categories.length}</strong></div><div className="list-row"><span className="metric-icon"><Flag size={15} /></span><div className="row-main"><div className="row-title">Tasks without an owner</div><div className="row-meta">Review when you have context</div></div><strong style={{ fontSize: 13 }}>{activeTasks.filter((task) => !task.owner).length}</strong></div></section>
            </div>
          </div>
        </>}

        {section === 'Notes' && <>
          <div className="page-head"><div><div className="eyebrow">Your knowledge base</div><h1 className="page-title">Notes</h1><p className="page-subtitle">Original information, AI summaries and the actions connected to them.</p></div><button className="button primary" onClick={() => { setNoteMode('text'); setCaptureOpen(true); }}><Plus size={15} /> New note</button></div>
          <div className="toolbar"><div className="search-wrap"><Search size={15} /><input className="input" placeholder="Search notes and summaries…" value={search} onChange={(event) => setSearch(event.target.value)} /></div><select className="select" value={noteCategoryFilter} onChange={(event) => setNoteCategoryFilter(event.target.value)}><option value="ALL">All categories</option><option value="UNCATEGORISED">Uncategorised</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><select className="select" value={noteSourceFilter} onChange={(event) => setNoteSourceFilter(event.target.value)}><option value="ALL">All sources</option><option value="PASTED">Pasted</option><option value="MANUAL">Manual</option><option value="UPLOAD">Upload</option></select><select className="select" value={noteDateFilter} onChange={(event) => setNoteDateFilter(event.target.value)}><option value="ALL">Any date</option><option value="TODAY">Today</option><option value="7_DAYS">Past 7 days</option><option value="30_DAYS">Past 30 days</option></select><div className="tag">{visibleNotes.length} notes</div></div>
          {loading ? <LoadingLine /> : visibleNotes.length ? <div className="notes-grid">{visibleNotes.map((note) => <NoteCard key={note.id} note={note} onClick={() => void openNote(note.id)} />)}</div> : <EmptyState icon={BookOpen} title={search ? 'No matching notes' : 'Nothing captured yet'} copy={search ? 'Try another search phrase.' : 'Paste text, write a note or upload a document to start building your knowledge base.'} action={search ? undefined : 'Capture your first note'} onAction={() => setCaptureOpen(true)} />}
        </>}

        {section === 'My Tasks' && <>
          <div className="page-head"><div><div className="eyebrow">One place for every action</div><h1 className="page-title">My tasks</h1><p className="page-subtitle">Actions from your notes and tasks you create yourself, with source context preserved.</p></div><button className="button primary" onClick={() => { setTaskDraft({}); setTaskOpen(true); }}><Plus size={15} /> Add task</button></div>
          <div className="metrics" style={{ marginBottom: 17 }}><Metric icon={Circle} label="To do" value={tasks.filter((task) => task.status === 'TODO').length} /><Metric icon={Clock3} label="In progress" value={tasks.filter((task) => task.status === 'IN_PROGRESS').length} /><Metric icon={AlertCircle} label="Overdue" value={overview?.overdue} warning={Boolean(overview?.overdue)} /><Metric icon={CheckCircle2} label="Completed" value={overview?.completed} /></div>
          <div className="toolbar"><div className="search-wrap"><Search size={15} /><input className="input" placeholder="Search tasks…" value={search} onChange={(event) => setSearch(event.target.value)} /></div><select className="select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="ALL">All statuses</option><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option></select><select className="select" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option value="ALL">All priorities</option><option value="URGENT">Urgent</option><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option></select><select className="select" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="ALL">All categories</option><option value="UNCATEGORISED">Uncategorised</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><span className="tag">{visibleTasks.length} tasks</span></div>
          {loading ? <LoadingLine /> : visibleTasks.length ? <div className="surface" style={{ overflowX: 'auto' }}><table className="task-table"><thead><tr><th>Task</th><th>Priority</th><th>Due date</th><th>Status</th><th>Source note</th><th aria-label="Actions" /></tr></thead><tbody>{visibleTasks.map((task) => <TaskRow key={task.id} task={task} onStatus={(status) => void changeTask(task.id, { status })} onPriority={(priority) => void changeTask(task.id, { priority })} onSource={() => task.sources[0] && void openNote(task.sources[0].note.id)} onEdit={() => { setTaskDraft(task); setTaskOpen(true); }} onDelete={() => void deleteTask(task.id)} />)}</tbody></table></div> : <EmptyState icon={ListChecks} title={search ? 'No matching tasks' : 'No tasks yet'} copy="Capture a note to extract actions automatically, or add a task yourself." action="Add a task" onAction={() => { setTaskDraft({}); setTaskOpen(true); }} />}
        </>}

        {section === 'AI Insights' && <>
          <div className="page-head"><div><div className="eyebrow">Signals from your information</div><h1 className="page-title">AI insights</h1><p className="page-subtitle">A grounded view of workload patterns and AI priority suggestions.</p></div><span className="tag blue"><Sparkles size={12} style={{ marginRight: 5 }} /> Based on saved records</span></div>
          <div className="dashboard-grid"><div className="panel"><div className="panel-head"><div><div className="panel-title">Items worth a look</div><div className="panel-subtitle">Generated from current task data, not sample activity</div></div><Lightbulb size={17} color="#6e83ae" /></div>
            {activeTasks.filter(isOverdue).length > 0 && <Insight icon={AlertCircle} title={`${activeTasks.filter(isOverdue).length} overdue ${activeTasks.filter(isOverdue).length === 1 ? 'task' : 'tasks'}`} copy={activeTasks.filter(isOverdue).slice(0, 3).map((task) => `${task.title} (${formatDate(task.dueDate)})`).join(' · ')} />}
            {activeTasks.filter((task) => !task.owner).length > 0 && <Insight icon={Target} blue title={`${activeTasks.filter((task) => !task.owner).length} active tasks have no owner`} copy="These were left unassigned when no owner was explicit, so you can set one when you have context." />}
            {activeTasks.filter((task) => !task.dueDate).length > 0 && <Insight icon={CalendarDays} blue title={`${activeTasks.filter((task) => !task.dueDate).length} tasks have no confirmed due date`} copy="Organiser avoids inventing deadlines. Add a date if you know one." />}
            {activeTasks.filter((task) => task.priorityReason).length > 0 && <Insight icon={Sparkles} green title="AI priority rationale" copy={activeTasks.filter((task) => task.priorityReason).slice(0, 3).map((task) => `${task.title}: ${task.priorityReason}`).join(' · ')} />}
            {duplicateTaskGroups.length > 0 && <Insight icon={AlertCircle} title={`${duplicateTaskGroups.length} possible duplicate task groups`} copy={duplicateTaskGroups.slice(0, 3).map((group) => group.map((task) => task.title).join(' ↔ ')).join(' · ')} />}
            {!activeTasks.length && <EmptyState icon={Sparkles} title="Insights will appear as you work" copy="Capture notes or add tasks. Organiser will highlight deadlines, missing context and suggested priorities." />}
          </div><div><div className="panel"><div className="panel-head"><div><div className="panel-title">Task health</div><div className="panel-subtitle">Current active workload</div></div></div><div className="list-row"><span className="row-main row-title">Active tasks</span><strong>{activeTasks.length}</strong></div><div className="list-row"><span className="row-main row-title">With a deadline</span><strong>{activeTasks.filter((task) => task.dueDate).length}</strong></div><div className="list-row"><span className="row-main row-title">High / urgent priority</span><strong>{activeTasks.filter((task) => task.priority === 'HIGH' || task.priority === 'URGENT').length}</strong></div></div><div className="panel"><div className="panel-title">How to read these signals</div><p className="panel-subtitle" style={{ lineHeight: 1.7 }}>Priorities are recommendations, not facts. Owners and due dates are only populated when supported by the source note. You can edit any task to correct or add context.</p></div></div></div>
        </>}

        {section === 'My Schedule' && <>
          <div className="page-head"><div><div className="eyebrow">A simple timeline</div><h1 className="page-title">My schedule</h1><p className="page-subtitle">Upcoming actions, ordered by due date. Tasks without dates stay in your task list.</p></div><button className="button" onClick={() => setSection('My Tasks')}><ListChecks size={14} /> All tasks</button></div>
          <div className="schedule-layout">
            <section className="panel calendar-panel">
              <div className="calendar-head"><button className="icon-button calendar-nav" aria-label="Previous month" onClick={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ArrowDown size={15} style={{ transform: 'rotate(90deg)' }} /></button><div><div className="panel-title">{calendarMonth.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</div><div className="panel-subtitle">Select a day to view its tasks</div></div><button className="icon-button calendar-nav" aria-label="Next month" onClick={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ArrowRight size={15} /></button></div>
              <div className="calendar-weekdays">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day) => <span key={day}>{day}</span>)}</div>
              <div className="calendar-grid">{(() => {
                const year = calendarMonth.getFullYear();
                const month = calendarMonth.getMonth();
                const firstDay = new Date(year, month, 1).getDay();
                const daysInMonth = new Date(year, month + 1, 0).getDate();
                const cells = [];
                for (let index = 0; index < firstDay; index++) cells.push(<span className="calendar-cell calendar-cell-empty" key={`empty-${index}`} />);
                for (let day = 1; day <= daysInMonth; day++) {
                  const date = new Date(year, month, day);
                  const dayTasks = calendarTasks.filter((task) => new Date(task.dueDate!).toDateString() === date.toDateString());
                  const selected = selectedDate.toDateString() === date.toDateString();
                  const today = new Date().toDateString() === date.toDateString();
                  cells.push(<button key={day} className={`calendar-cell ${selected ? 'selected' : ''} ${today ? 'today' : ''}`} onClick={() => setSelectedDate(date)}><span className="calendar-day-number">{day}</span>{dayTasks.length > 0 && <span className="calendar-task-count">{dayTasks.length}</span>}<span className="calendar-dots">{dayTasks.slice(0, 3).map((task) => <span key={task.id} className={`calendar-task-dot priority-${task.priority}`} />)}</span></button>);
                }
                return cells;
              })()}</div>
            </section>
            <section className="panel schedule-agenda">
              <div className="panel-head"><div><div className="panel-title">{selectedDate.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}</div><div className="panel-subtitle">Selected day</div></div><CalendarDays size={17} color="#718875" /></div>
              {calendarTasks.filter((task) => new Date(task.dueDate!).toDateString() === selectedDate.toDateString()).length ? calendarTasks.filter((task) => new Date(task.dueDate!).toDateString() === selectedDate.toDateString()).map((task) => <div className="schedule-agenda-row" key={task.id}><div className="row-main"><div className="row-title">{task.title}</div><div className="row-meta"><PriorityBadge priority={task.priority} /><span>·</span>{task.owner || 'No owner assigned'}<span>·</span><span className={`status-pill status-${task.status}`}>{statusNames[task.status]}</span></div>{task.sources[0] && <button className="source-link" style={{ marginTop: 7 }} onClick={() => void openNote(task.sources[0].note.id)}>From: {displaySource(task)}</button>}</div><button className="icon-button" aria-label="Edit task" onClick={() => { setTaskDraft(task); setTaskOpen(true); }}><Settings2 size={14} /></button></div>) : <EmptyState icon={CalendarDays} title="Nothing scheduled" copy="No active tasks are due on this day." action="Add a task" onAction={() => { setTaskDraft({ dueDate: selectedDate.toISOString() }); setTaskOpen(true); }} />}
            </section>
          </div>
        </>}
      </div>
    </main>

    {captureOpen && <Modal title="Capture information" subtitle="Save the original source and let Organiser organise the important parts." onClose={() => !busy && setCaptureOpen(false)}>
      <form onSubmit={submitCapture}><div className="modal-body"><div style={{ display: 'flex', gap: 7, marginBottom: 16 }}><button type="button" className={`button small ${noteMode === 'text' ? 'primary' : ''}`} onClick={() => setNoteMode('text')}><FileText size={13} /> Paste or write</button><button type="button" className={`button small ${noteMode === 'upload' ? 'primary' : ''}`} onClick={() => setNoteMode('upload')}><Upload size={13} /> Upload document</button></div>
        <div className="form-grid"><div><label className="form-label" htmlFor="capture-title">Title <span style={{ color: '#98a1af', fontWeight: 400 }}>· optional</span></label><input id="capture-title" className="input" placeholder="Give this note a name" value={captureTitle} onChange={(event) => setCaptureTitle(event.target.value)} maxLength={180} /></div>
          {noteMode === 'text' ? <><div><label className="form-label" htmlFor="capture-content">Your information</label><textarea id="capture-content" className="textarea" placeholder="Paste meeting notes, instructions, an email, or an idea…" value={captureContent} onChange={(event) => setCaptureContent(event.target.value)} required /></div><div style={{ display: 'flex', gap: 8 }}><button type="button" className={`button small ${captureSource === 'PASTED' ? 'primary' : ''}`} onClick={() => setCaptureSource('PASTED')}>Pasted text</button><button type="button" className={`button small ${captureSource === 'MANUAL' ? 'primary' : ''}`} onClick={() => setCaptureSource('MANUAL')}>Manual note</button></div><label className="form-help" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><input type="checkbox" checked={analyzeCapture} onChange={(event) => setAnalyzeCapture(event.target.checked)} /> Analyse with AI and extract actions</label><p className="form-help" style={{ marginTop: -7 }}>If analysis fails, the original is still saved for retry.</p></> : <div><label className="form-label" htmlFor="capture-file">Document</label><input id="capture-file" className="input" type="file" accept=".pdf,.txt,.docx" onChange={(event) => setCaptureFile(event.target.files?.[0] || null)} required /><div className="form-help">PDF, TXT or DOCX · up to 10 MB. Text is extracted for analysis; the file itself is not retained.</div></div>}
        </div></div><div className="modal-foot"><span className="form-help">AI output is checked before it becomes tasks.</span><div style={{ display: 'flex', gap: 8 }}><button type="button" className="button" onClick={() => setCaptureOpen(false)} disabled={busy}>Cancel</button><button className="button primary" disabled={busy}>{busy ? <><LoaderCircle size={14} className="spin" /> Processing…</> : <>{analyzeCapture ? <Sparkles size={14} /> : <Check size={14} />} {analyzeCapture ? 'Capture & analyse' : 'Save note'}</>}</button></div></div></form>
    </Modal>}

    {taskOpen && <Modal title={taskDraft.id ? 'Edit task' : 'Create a task'} subtitle="Keep the action clear and its responsibility up to date." onClose={() => !busy && setTaskOpen(false)}>
      <form onSubmit={submitTask}><div className="modal-body"><div className="form-grid"><div><label className="form-label">Task title</label><input className="input" name="title" defaultValue={taskDraft.title || ''} placeholder="What needs to be done?" required maxLength={240} /></div><div><label className="form-label">Description</label><textarea className="textarea" name="description" defaultValue={taskDraft.description || ''} placeholder="Add context, if useful" style={{ minHeight: 78 }} /></div><div className="field-row"><div><label className="form-label">Owner</label><input className="input" name="owner" defaultValue={taskDraft.owner || ''} placeholder="Unassigned" /></div><div><label className="form-label">Due date</label><input className="input" type="date" name="dueDate" defaultValue={taskDraft.dueDate ? new Date(taskDraft.dueDate).toISOString().slice(0, 10) : ''} /></div></div><div className="field-row"><div><label className="form-label">Priority</label><select className="select" style={{ width: '100%' }} name="priority" defaultValue={taskDraft.priority || 'MEDIUM'}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="URGENT">Urgent</option></select></div><div><label className="form-label">Status</label><select className="select" style={{ width: '100%' }} name="status" defaultValue={taskDraft.status || 'TODO'}><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option></select></div></div><div><label className="form-label">Category</label><select className="select" style={{ width: '100%' }} name="categoryId" defaultValue={taskDraft.category?.id || ''}><option value="">Uncategorised</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
        </div></div><div className="modal-foot"><span className="form-help">Source note links are preserved on extracted tasks.</span><div style={{ display: 'flex', gap: 8 }}><button type="button" className="button" onClick={() => setTaskOpen(false)}>Cancel</button><button className="button primary" disabled={busy}>{busy ? 'Saving…' : 'Save task'}</button></div></div></form>
    </Modal>}

    {categoryOpen && <Modal title="Categories" subtitle="Keep your personal knowledge organised. Default categories can’t be deleted." onClose={() => setCategoryOpen(false)}>
      <div className="modal-body"><form onSubmit={addCategory} style={{ display: 'flex', gap: 8, marginBottom: 17 }}><input className="input" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="New category name" maxLength={40} required /><button className="button primary"><Plus size={14} /> Add</button></form><div style={{ display: 'grid', gap: 7 }}>{categories.map((category) => <div className="list-row" key={category.id} style={{ padding: '9px 0' }}><span className="metric-icon"><Folder size={14} /></span><span className="row-main row-title">{category.name}</span><span className="tag">{category.isCustom ? 'Custom' : 'Default'}</span>{category.isCustom && <button className="icon-button" aria-label={`Rename ${category.name}`} title="Rename category" onClick={() => void renameCategory(category)}><Settings2 size={14} /></button>}{category.isCustom && <button className="icon-button" aria-label={`Delete ${category.name}`} onClick={() => void deleteCategory(category.id, true)}><Trash2 size={14} /></button>}</div>)}</div></div><div className="modal-foot"><span className="form-help">Choose a category when editing a note or task.</span><button className="button" onClick={() => setCategoryOpen(false)}>Done</button></div>
    </Modal>}

    {reminderOpen && <Modal title="Reminders" subtitle="Tasks with approaching or overdue deadlines." onClose={() => setReminderOpen(false)}>
      <div className="modal-body">
        {reminderTasks.length ? <div className="reminder-list">{reminderTasks.map((task) => {
          const overdue = isOverdue(task);
          const today = task.dueDate && new Date(task.dueDate).toDateString() === new Date().toDateString();
          return <button key={task.id} className="reminder-row" onClick={() => { setReminderOpen(false); if (task.sources[0]) void openNote(task.sources[0].note.id); else setSection('My Schedule'); }}>
            <span className={`reminder-status ${overdue ? 'overdue' : today ? 'today' : ''}`} />
            <span className="row-main"><span className="row-title">{task.title}</span><span className="row-meta">{overdue ? 'Overdue' : today ? 'Due today' : 'Upcoming'} · {formatDate(task.dueDate)} · {task.owner || 'No owner assigned'}</span></span>
            <ArrowRight size={14} />
          </button>;
        })}</div> : <EmptyState icon={Bell} title="No deadline reminders" copy="Tasks with due dates will appear here." />}
      </div><div className="modal-foot"><span className="form-help">Based on saved task deadlines.</span><button className="button" onClick={() => { setReminderOpen(false); setSection('My Schedule'); }}>Open schedule</button></div>
    </Modal>}

    {(detail || detailLoading) && <Modal wide title={detail?.title || 'Loading note…'} subtitle={detail ? `${detail.sourceType.toLowerCase()} · ${new Date(detail.createdAt).toLocaleDateString()} · ${detail.processingStatus.toLowerCase()}` : 'Loading saved information'} onClose={() => { setDetail(null); setDetailLoading(false); }}>
      {detailLoading || !detail ? <div className="modal-body"><LoadingLine /></div> : <><div className="modal-body" style={{ paddingTop: 4 }}>
        <div className="detail-section"><div className="detail-heading">AI summary</div>{detail.summary ? <div className="detail-text">{detail.summary}</div> : <div className="detail-text" style={{ color: '#8a95a5' }}>This note has not been analysed yet.</div>}{detail.analysisError && <div className="connection-banner" style={{ marginTop: 10, marginBottom: 0 }}><AlertCircle size={14} />{detail.analysisError}</div>}{detail.processingStatus !== 'PROCESSED' && <button className="button small primary" style={{ marginTop: 11 }} onClick={() => void retryAnalysis(detail.id)} disabled={busy}>{busy ? 'Analysing…' : <><Sparkles size={13} /> Analyse this note</>}</button>}</div>
        <div className="detail-section" style={{ display: 'flex', alignItems: 'center', gap: 12 }}><div className="detail-heading" style={{ margin: 0 }}>Category</div><select className="select" style={{ width: 180 }} value={detail.categoryId || ''} onChange={(event) => void updateNoteCategory(event.target.value)}><option value="">Uncategorised</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
        {detail.tasks?.length > 0 && <div className="detail-section"><div className="detail-heading">Extracted actions · {detail.tasks.length}</div>{detail.tasks.map(({ task, supportingText }) => <div key={task.id} style={{ padding: '9px 0' }}><div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}><span className="row-title">{task.title}</span><span className={`status-pill status-${task.status}`}>{statusNames[task.status]}</span></div><div className="row-meta"><PriorityBadge priority={task.priority} /><span>·</span>{task.owner || 'No owner identified'}<span>·</span>{task.dueDate ? formatDate(task.dueDate) : task.dueDateText || 'No due date identified'}</div><div className="source-quote">“{supportingText}”</div></div>)}</div>}
        {detail.decisions?.length > 0 && <div className="detail-section"><div className="detail-heading">Decisions & commitments</div>{detail.decisions.map((item) => <div className="list-row" key={item.id}><CheckCircle2 size={15} color="#55906a" /><div className="detail-text">{item.description}</div></div>)}</div>}
        {detail.references?.length > 0 && <div className="detail-section"><div className="detail-heading">Useful reference</div>{detail.references.map((item) => <div className="list-row" key={item.id}><BookOpen size={15} color="#6c81ad" /><div className="detail-text">{item.description}</div></div>)}</div>}
        {detail.uncertainties?.length > 0 && <div className="detail-section"><div className="detail-heading">Unclear or missing details</div>{detail.uncertainties.map((item) => <div className="list-row" key={item.id}><AlertCircle size={15} color="#ba8742" /><div className="detail-text">{item.description}</div></div>)}</div>}
        <div className="detail-section"><div className="detail-heading">Original source · preserved</div><div className="detail-text">{detail.originalContent}</div></div>
      </div><div className="modal-foot"><button className="button danger" onClick={() => void deleteNote(detail)}><Trash2 size={14} /> Delete note</button><div style={{ display: 'flex', gap: 8 }}><span className="form-help" style={{ alignSelf: 'center' }}>{detail.tasks?.length || 0} linked task{detail.tasks?.length === 1 ? '' : 's'}</span><button className="button" onClick={() => setDetail(null)}>{detail.processingStatus === 'PROCESSED' ? 'Done' : 'Close'}</button></div></div></>}
    </Modal>}
    {toast && <div className={`toast ${toast.error ? 'error' : ''}`}>{toast.error ? <AlertCircle size={16} /> : <Check size={16} />}{toast.text}</div>}
  </div>;
}

function Metric({ icon: Icon, label, value, caption, warning = false }: { icon: typeof Layers3; label: string; value?: number; caption?: string; warning?: boolean }) {
  return <div className="metric-card"><div className="metric-top"><span>{label}</span><span className="metric-icon" style={warning ? { color: '#bf5f52', background: '#fff0ed' } : undefined}><Icon size={15} /></span></div><div className="metric-value">{value === undefined ? '—' : value}</div>{caption && <div className="metric-foot" style={warning ? { color: '#b7584d' } : undefined}>{caption}</div>}</div>;
}
function EmptyState({ icon: Icon, title, copy, action, onAction }: { icon: typeof Layers3; title: string; copy: string; action?: string; onAction?: () => void }) {
  return <div className="empty-state"><span className="empty-icon"><Icon size={19} /></span><div className="empty-title">{title}</div><div className="empty-copy">{copy}</div>{action && onAction && <button className="button small" onClick={onAction}>{action} <ArrowRight size={13} /></button>}</div>;
}
function LoadingLine() { return <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: 18, color: '#7d899a', fontSize: 11 }}><LoaderCircle size={15} className="spin" /> Loading your workspace…</div>; }
function NoteLine({ note, onClick }: { note: NoteSummary; onClick: () => void }) { return <button className="list-row" style={{ width: '100%', background: 'transparent', border: 0, textAlign: 'left' }} onClick={onClick}><span className="metric-icon"><FileText size={14} /></span><span className="row-main"><span className="row-title">{note.title}</span><span className="row-meta">{note.category?.name || 'Uncategorised'} <span>·</span> {new Date(note.updatedAt).toLocaleDateString()}</span></span><ArrowRight size={14} color="#8793a4" /></button>; }
function NoteCard({ note, onClick }: { note: NoteSummary; onClick: () => void }) {
  return <article className="note-card"><div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><h3 className="note-card-title">{note.title}</h3><span className={`tag ${note.processingStatus === 'PROCESSED' ? 'blue' : ''}`}>{note.processingStatus === 'PROCESSED' ? 'Analysed' : note.processingStatus === 'FAILED' ? 'Needs review' : 'Pending'}</span></div><p className="note-card-summary">{note.summary || note.originalContent || 'No summary yet.'}</p><div className="note-card-foot"><div className="note-card-meta"><span className="tag">{note.category?.name || 'Uncategorised'}</span><span>{note._count?.tasks || 0} actions</span><span>·</span><span>{new Date(note.updatedAt).toLocaleDateString()}</span></div><button className="note-open" onClick={onClick}>Open <ArrowRight size={12} style={{ verticalAlign: 'middle' }} /></button></div></article>;
}
function PriorityBadge({ priority }: { priority: Priority }) {
  return <span className={`priority-badge priority-badge-${priority.toLowerCase()}`}><Flag size={12} fill="currentColor" strokeWidth={2.4} /><span>{priorityNames[priority]}</span></span>;
}
function TaskLine({ task, onStatus, onSource }: { task: Task; onStatus: (status: TaskStatus) => void; onSource: () => void }) {
  return <div className="list-row task-line"><button className={`task-complete-button ${task.status === 'COMPLETED' ? 'completed' : ''}`} aria-label={task.status === 'COMPLETED' ? 'Mark task incomplete' : 'Mark task complete'} onClick={() => onStatus(task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED')} title={task.status === 'COMPLETED' ? 'Mark incomplete' : 'Mark complete'}>{task.status === 'COMPLETED' ? <CheckCircle2 size={17} color="#4c8c62" /> : <Circle size={17} color="#9ba6b5" />}</button><div className="row-main"><div className="row-title">{task.title}</div><div className="row-meta"><PriorityBadge priority={task.priority} /><span>·</span>{task.owner || 'Unassigned'}</div></div><span className={`due ${isOverdue(task) ? 'overdue' : ''}`}>{formatDate(task.dueDate)}</span>{task.sources[0] && <button className="source-link" onClick={onSource} title="Open source note">Source</button>}</div>;
}
function TaskRow({ task, onStatus, onPriority, onSource, onEdit, onDelete }: { task: Task; onStatus: (status: TaskStatus) => void; onPriority: (priority: Priority) => void; onSource: () => void; onEdit: () => void; onDelete: () => void }) {
  return <tr><td><div className="task-name-cell"><button className="task-complete-button" aria-label={task.status === 'COMPLETED' ? 'Mark task incomplete' : 'Mark task complete'} title={task.status === 'COMPLETED' ? 'Mark incomplete' : 'Mark complete'} onClick={() => onStatus(task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED')}>{task.status === 'COMPLETED' ? <CheckCircle2 size={17} /> : <Circle size={17} />}</button><div className="task-name-wrap"><div className="task-name">{task.title}</div>{task.description && <div className="task-desc">{task.description}</div>}</div></div></td><td><div className="priority-control"><PriorityBadge priority={task.priority} /><select className="table-select priority-select" value={task.priority} onChange={(event) => onPriority(event.target.value as Priority)}><option value="URGENT">Urgent</option><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option></select></div></td><td><span className={`due ${isOverdue(task) ? 'overdue' : ''}`}>{formatDate(task.dueDate)}</span></td><td><select className="table-select" value={task.status} onChange={(event) => onStatus(event.target.value as TaskStatus)}><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option></select></td><td>{task.sources[0] ? <button className="source-link" onClick={onSource} title={task.sources[0].supportingText}>{displaySource(task)}</button> : <span className="tag">Manual</span>}</td><td><div style={{ display: 'flex', gap: 4 }}><button className="icon-button" aria-label="Edit task" onClick={onEdit} style={{ width: 29, height: 29 }}><Settings2 size={13} /></button><button className="icon-button" aria-label="Delete task" onClick={onDelete} style={{ width: 29, height: 29 }}><Trash2 size={13} /></button></div></td></tr>;
}
function Insight({ icon: Icon, title, copy, blue, green }: { icon: typeof Layers3; title: string; copy: string; blue?: boolean; green?: boolean }) {
  return <div className="insight-card"><span className={`insight-icon ${blue ? 'blue' : ''} ${green ? 'green' : ''}`}><Icon size={15} /></span><div><div className="insight-title">{title}</div><div className="insight-copy">{copy}</div></div></div>;
}
function Modal({ title, subtitle, children, onClose, wide }: { title: string; subtitle?: string; children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  useEffect(() => { function handleEscape(event: KeyboardEvent) { if (event.key === 'Escape') onClose(); } window.addEventListener('keydown', handleEscape); return () => window.removeEventListener('keydown', handleEscape); }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true"><div className="modal-head"><div><div className="modal-title">{title}</div>{subtitle && <div className="modal-copy">{subtitle}</div>}</div><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={15} /></button></div>{children}</div></div>;
}
