import {useMemo,useState} from 'react';
import {ArrowUpRight, Bookmark, Highlighter, Search, BookOpen} from 'lucide-react';
import type {LibraryBook} from '../lib/storage';
import '../styles/journal.css';
export function Journal({books,onOpen}:{books:LibraryBook[];onOpen:(book:LibraryBook,cfi:string)=>void}){
  const [query,setQuery]=useState('');
  const passages=useMemo(()=>books.flatMap(book=>(book.highlights||[]).map(h=>({book,...h}))).sort((a,b)=>b.createdAt-a.createdAt),[books]);
  const visible=passages.filter(p=>`${p.text} ${p.note} ${p.book.title} ${p.book.author}`.toLowerCase().includes(query.trim().toLowerCase()));
  const bookmarks=books.reduce((sum,b)=>sum+(b.bookmarks?.length||0),0),finished=books.filter(b=>(b.progress||0)>=1).length;
  return <section className="journal-page"><div className="eyebrow"><span className="eyebrow-dot"/> A COLLECTION OF LITTLE MOMENTS</div><h1>Your reading journal<span>.</span></h1><p className="journal-intro">For the words you want to keep and the stories you carry with you.</p>
    <div className="journal-summary"><div><Highlighter size={17}/><strong>{passages.length.toString().padStart(2,'0')}</strong><span>SAVED PASSAGES</span></div><div><Bookmark size={17}/><strong>{bookmarks.toString().padStart(2,'0')}</strong><span>SAVED PLACES</span></div><div><BookOpen size={17}/><strong>{finished.toString().padStart(2,'0')}</strong><span>BOOKS COMPLETED*</span></div></div>
    <div className="journal-heading"><div><span className="eyebrow">WORDS WORTH REMEMBERING</span><h2>Your passages<span>.</span></h2></div><label className="journal-search"><Search size={15}/><input aria-label="Search saved passages" placeholder="Search your journal" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
    {visible.length?<div className="journal-grid">{visible.map(p=><article key={`${p.book.id}-${p.id}`}><div className="journal-card-top"><span>{p.chapter}</span><span>✳</span></div><blockquote>“{p.text}”</blockquote>{p.note&&<div className="journal-note"><small>YOUR NOTE</small><p>{p.note}</p></div>}<div className="journal-card-footer"><div><strong>{p.book.title}</strong><small>{p.book.author}</small></div><button onClick={()=>onOpen(p.book,p.cfi)} aria-label={`Open passage in ${p.book.title}`}><ArrowUpRight size={17}/></button></div></article>)}</div>:<div className="journal-empty"><span>✳</span><h3>{passages.length?'Nothing found yet.':'The beginning of something lovely.'}</h3><p>{passages.length?'Try a different search.':'Select a passage while reading to save a highlight or add a note. It will appear here.'}</p></div>}
    <p className="journal-footnote">*Completed means your saved reading progress reached the end. Progress is an estimate. Your journal stays on this device.</p>
  </section>;
}
