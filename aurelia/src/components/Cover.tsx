import {useEffect, useState} from 'react';
import type {LibraryBook} from '../lib/storage';
export function Cover({book, className = ''}: {book: LibraryBook; className?: string}) {
  const [url, setUrl] = useState('');
  useEffect(() => { if (!book.cover) {setUrl(''); return;} const object = URL.createObjectURL(book.cover); setUrl(object); return () => URL.revokeObjectURL(object); }, [book.cover]);
  return <div className={`book-cover ${className}`}>{url ? <img src={url} alt={`Cover of ${book.title}`} /> : <div className="cover-fallback"><span>THE MOONQUILL LIBRARY</span><strong>{book.title}</strong><i>✳</i><small>{book.author}</small></div>}</div>;
}
