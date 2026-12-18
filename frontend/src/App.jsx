import { useEffect, useRef, useState } from 'react'
import { Bot, FileText, UploadCloud, Send, Trash2, Sparkles, PanelLeftClose, Plus, ShieldCheck, LoaderCircle, MessageSquareText, BookOpen, AlertCircle } from 'lucide-react'
import { getHealth, getDocuments, uploadDocument, deleteDocument, askQuestion } from './api'

const starters = [
  'Summarize the key points in my documents',
  'What decisions or recommendations are mentioned?',
  'List the important dates and figures'
]

export default function App() {
  const [docs, setDocs] = useState([])
  const [selected, setSelected] = useState([])
  const [messages, setMessages] = useState([])
  const [question, setQuestion] = useState('')
  const [conversationId, setConversationId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [health, setHealth] = useState(null)
  const fileRef = useRef(null)
  const bottomRef = useRef(null)
  const chatRequestId = useRef(0)
  const abortControllerRef = useRef(null);
 

  async function refresh() {
    try { const [d, h] = await Promise.all([getDocuments(), getHealth()]); setDocs(d); setHealth(h) }
    catch (e) { setError(e.message) }
  }
  useEffect(() => { refresh() }, [])
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, busy])

  async function handleUpload(event) {
    const files = Array.from(event.target.files || [])
    if (!files.length) return
    setUploading(true); setError('')
    try {
      for (const file of files) {
        const result = await uploadDocument(file)
        setSelected(prev => [...new Set([...prev, result.id])])
      }
      await refresh()
    } catch (e) { setError(e.message) }
    finally { setUploading(false); event.target.value = '' }
  }
  async function removeDoc(id) {
    if (!confirm('Delete this document and its indexed content?')) return
    try { await deleteDocument(id); setSelected(s => s.filter(x => x !== id)); await refresh() }
    catch (e) { setError(e.message) }
  }
 
async function send(text = question) {
  const clean = text.trim();

  if (!clean || busy) return;

  if (!docs.length) {
    setError('Upload a PDF or TXT document before asking a question.');
    return;
  }

  const controller = new AbortController();
  abortControllerRef.current = controller;

  setError('');
  setQuestion('');
  setMessages(prev => [...prev, { role: 'user', content: clean }]);
  setBusy(true);

  try {
    const result = await askQuestion(
      {
        question: clean,
        conversation_id: conversationId,
        document_ids: selected.length ? selected : null
      },
      controller.signal
    );

    if (controller.signal.aborted) return;

    setConversationId(result.conversation_id);

    setMessages(prev => [
      ...prev,
      {
        role: 'assistant',
        content: result.answer,
        sources: result.sources
      }
    ]);

  } catch (e) {
    if (e.name === 'AbortError') return;

    setMessages(prev => [
      ...prev,
      {
        role: 'assistant',
        content: `I couldn't complete that request. ${e.message}`,
        sources: []
      }
    ]);

  } finally {
    if (abortControllerRef.current === controller) {
      abortControllerRef.current = null;
      setBusy(false);
    }
  }
}

 
 function newChat() {
  abortControllerRef.current?.abort();
  abortControllerRef.current = null;

  setMessages([]);
  setQuestion('');
  setConversationId(null);
  setError('');
  setBusy(false);
}

  return <div className="min-h-screen bg-[#090d18] text-slate-100">
    <header className="h-[72px] border-b border-white/10 flex items-center justify-between px-5 md:px-8 bg-[#0b1020]/90">
      <div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 grid place-items-center shadow-lg shadow-violet-900/30"><Sparkles size={21}/></div><div><div className="font-semibold tracking-tight text-lg">DocuMind <span className="text-violet-400">AI</span></div><div className="text-[11px] text-slate-500 tracking-widest uppercase">Your knowledge, in conversation</div></div></div>
      <div className="flex items-center gap-2 text-xs"><span className={`w-2 h-2 rounded-full ${health?.ollama === 'online' ? 'bg-emerald-400' : 'bg-amber-400'}`}/><span className="text-slate-400 hidden sm:inline">AI {health?.ollama || 'checking'}</span><span className="hidden sm:inline border border-white/10 rounded-full px-3 py-1.5 text-slate-400"><ShieldCheck size={13} className="inline mr-1"/> Local-first workspace</span></div>
    </header>
    <div className="max-w-[1500px] mx-auto flex min-h-[calc(100vh-72px)]">
      <aside className="w-[300px] shrink-0 border-r border-white/10 bg-[#0c1222] p-5 hidden md:flex flex-col">
        <button onClick={newChat} className="w-full rounded-xl bg-violet-600 hover:bg-violet-500 transition px-4 py-3 flex items-center justify-center gap-2 font-medium text-sm shadow-lg shadow-violet-950/40"><Plus size={17}/> New conversation</button>
        <div className="mt-8 flex items-center justify-between"><div className="text-xs font-semibold tracking-widest uppercase text-slate-500">Knowledge base</div><span className="text-xs text-slate-500">{docs.length} files</span></div>
        <button onClick={() => fileRef.current?.click()} disabled={uploading} className="mt-3 rounded-xl border border-dashed border-violet-400/40 bg-violet-500/5 hover:bg-violet-500/10 p-5 text-center transition disabled:opacity-50">
          {uploading ? <LoaderCircle className="mx-auto animate-spin text-violet-300"/> : <UploadCloud className="mx-auto text-violet-300" size={23}/>}
          <div className="text-sm font-medium mt-2">{uploading ? 'Processing files…' : 'Add documents'}</div><div className="text-xs text-slate-500 mt-1">PDF or TXT · up to 15 MB each</div>
        </button>
        <input ref={fileRef} type="file" accept=".pdf,.txt,application/pdf,text/plain" multiple className="hidden" onChange={handleUpload}/>
        <div className="mt-5 space-y-2 overflow-y-auto">
          {docs.map(doc => <div key={doc.id} className="group flex items-start gap-2 rounded-xl p-3 hover:bg-white/5 border border-transparent hover:border-white/5">
            <FileText size={17} className="text-violet-300 mt-0.5 shrink-0"/>
            <label className="min-w-0 flex-1 cursor-pointer"><div className="text-sm truncate" title={doc.filename}>{doc.filename}</div><div className="text-[11px] text-slate-500 mt-1">{doc.chunk_count} chunks · {doc.file_type.toUpperCase()}</div><input type="checkbox" checked={selected.includes(doc.id)} onChange={e => setSelected(s => e.target.checked ? [...s, doc.id] : s.filter(x => x !== doc.id))} className="accent-violet-500 mt-2"/> <span className="text-[11px] text-slate-500">Include in chat</span></label>
            <button title="Delete document" onClick={() => removeDoc(doc.id)} className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400"><Trash2 size={15}/></button>
          </div>)}
          {!docs.length && <div className="text-center py-8 text-xs text-slate-600">Your uploaded documents will appear here.</div>}
        </div>
        <div className="mt-auto pt-5 border-t border-white/10 text-[11px] text-slate-600 leading-relaxed">Answers are generated from retrieved document passages. Verify important information against the cited source.</div>
      </aside>

      <main className="flex-1 min-w-0 flex flex-col">
        <div className="border-b border-white/5 px-5 md:px-8 py-4 flex items-center justify-between"><div><div className="text-sm font-medium">Document assistant</div><div className="text-xs text-slate-500 mt-0.5">{selected.length ? `${selected.length} selected source${selected.length > 1 ? 's' : ''}` : 'Searching all uploaded documents'}</div></div><div className="text-xs text-slate-500 flex items-center gap-2"><BookOpen size={14}/> RAG-powered answers</div></div>
        {error && <div className="mx-5 md:mx-8 mt-4 rounded-lg border border-rose-500/20 bg-rose-500/10 text-rose-200 text-sm px-4 py-3 flex gap-2"><AlertCircle size={17} className="shrink-0"/>{error}<button className="ml-auto" onClick={() => setError('')}>×</button></div>}
        <section className="flex-1 overflow-y-auto px-5 md:px-8 py-8">
          {!messages.length ? <div className="max-w-3xl mx-auto pt-10 md:pt-20">
            <div className="w-14 h-14 rounded-2xl bg-violet-500/15 border border-violet-400/20 grid place-items-center mx-auto"><Bot size={27} className="text-violet-300"/></div>
            <h1 className="text-3xl md:text-4xl font-semibold text-center tracking-tight mt-6">Ask your documents <span className="text-violet-400">anything.</span></h1>
            <p className="text-slate-400 text-center mt-3 max-w-xl mx-auto leading-relaxed">Turn scattered information into clear answers. Upload your files and explore their knowledge through a grounded AI conversation.</p>
            <div className="grid sm:grid-cols-3 gap-3 mt-10">{starters.map((s,i) => <button key={s} onClick={() => send(s)} className="text-left p-4 rounded-xl bg-white/[0.03] border border-white/10 hover:border-violet-400/40 hover:bg-violet-500/5 transition"><div className="text-violet-300 text-xs mb-3">0{i+1} / SUGGESTED</div><div className="text-sm text-slate-300 leading-relaxed">{s}</div></button>)}</div>
            {!docs.length && <p className="text-center text-xs text-slate-600 mt-8 md:hidden">Open this app on a larger screen to upload and manage documents.</p>}
          </div> : <div className="max-w-3xl mx-auto space-y-7">{messages.map((m,i) => <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : ''}`}>
            {m.role === 'assistant' && <div className="w-8 h-8 shrink-0 rounded-lg bg-violet-500/20 grid place-items-center text-violet-300"><Bot size={17}/></div>}
            <div className={`max-w-[88%] ${m.role === 'user' ? 'rounded-2xl rounded-tr-sm bg-violet-600 px-4 py-3' : 'min-w-0'}`}><div className={`text-sm leading-7 whitespace-pre-wrap ${m.role === 'assistant' ? 'text-slate-200' : 'text-white'}`}>{m.content}</div>
              {!!m.sources?.length && <div className="mt-4 border-t border-white/10 pt-3"><div className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">Retrieved sources</div><div className="grid gap-2">{m.sources.map((s,j) => <div key={j} className="rounded-lg border border-white/10 bg-white/[0.03] p-3"><div className="text-xs text-violet-300 font-medium">{s.label} · {s.filename} · Page {s.page ?? '—'}</div><p className="text-xs text-slate-400 mt-1 leading-relaxed">{s.excerpt}{s.excerpt.length >= 350 ? '…' : ''}</p></div>)}</div></div>}
            </div>
            {m.role === 'user' && <div className="w-8 h-8 shrink-0 rounded-lg bg-slate-700 grid place-items-center text-xs font-semibold">YOU</div>}
          </div>)}
          {busy && <div className="flex gap-3"><div className="w-8 h-8 rounded-lg bg-violet-500/20 grid place-items-center text-violet-300"><Bot size={17}/></div><div className="text-sm text-slate-400 flex items-center gap-2"><LoaderCircle size={15} className="animate-spin"/> Reading sources and preparing an answer…</div></div>}
          <div ref={bottomRef}/></div>}
        </section>
        <div className="px-5 md:px-8 pb-6 pt-3"><div className="max-w-3xl mx-auto"><form onSubmit={e => { e.preventDefault(); send() }} className="flex items-end gap-3 p-2 rounded-2xl border border-white/10 bg-[#11182a] focus-within:border-violet-400/40 shadow-xl shadow-black/20"><textarea value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={e => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} rows={1} placeholder="Ask a question about your documents…" className="flex-1 resize-none bg-transparent outline-none text-sm text-slate-100 placeholder:text-slate-600 px-3 py-3 max-h-32"/><button type="submit" disabled={busy || !question.trim()} className="w-10 h-10 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed grid place-items-center transition"><Send size={17}/></button></form><div className="text-center text-[10px] text-slate-600 mt-3">AI can make mistakes. Check cited passages before relying on an answer. · Shift + Enter for new line</div></div></div>
      </main>
    </div>
  </div>
}
