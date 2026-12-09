import {Check,ArrowRight} from 'lucide-react';
import {siteThemes,type SiteTheme} from '../lib/siteThemes';
import {ThemeStudio} from './ThemeStudio';
import type {CustomThemeState} from '../lib/customThemes';

export function SiteThemes({active,base,custom,onCustomChange,onSelect,onLibrary}:{active:SiteTheme|null;base:SiteTheme;custom:CustomThemeState;onCustomChange:(next:CustomThemeState)=>boolean;onSelect:(theme:SiteTheme)=>void;onLibrary:()=>void}){
  return <section className="theme-gallery" aria-labelledby="theme-title">
    <div className="theme-gallery-head"><div><div className="eyebrow"><span className="eyebrow-dot"/> THE ART OF MAKING SPACE</div><h1 id="theme-title">A world of your <em>own.</em></h1><p>Choose the atmosphere around your stories. Each edition has its own character, while your books and reading settings stay just as you left them.</p></div><div className="gallery-index" aria-hidden="true"><span>THE MOONQUILL EDITIONS</span><strong>04</strong><small>PERSONAL SPACES<br/>TO EXPLORE</small></div></div>
    <div className="theme-gallery-rule"><span>THE COLLECTION</span><span>SELECT AN EDITION ↓</span></div>
    <div className="theme-grid">{siteThemes.map((theme,index)=><article className={`theme-option option-${theme.id}`} key={theme.id}>
      <div className="theme-option-art" aria-hidden="true"><div className="theme-option-art-inner">{theme.id==='sanctuary'?<span>☾</span>:theme.id==='luxe'?<><i/><b>MQ</b></>:null}</div><span className="theme-option-number">0{index+1} / 04</span></div>
      <div className="theme-option-info"><div className="theme-option-meta"><span>{theme.tag}</span><span>{theme.mood}</span></div><h2>{theme.name}</h2><p>{theme.description}</p><button className="theme-select" onClick={()=>onSelect(theme.id)} aria-label={active===theme.id?`${theme.name}, current edition`:`Choose ${theme.name} edition`} aria-pressed={active===theme.id}>{active===theme.id?<><Check size={15}/> Current edition</>:<>Choose edition <ArrowRight size={15}/></>}</button></div>
    </article>)}</div>
    <ThemeStudio base={base} state={custom} onChange={onCustomChange}/>
    <div className="theme-gallery-note"><span>✳</span><p><strong>Two spaces, entirely yours.</strong> These editions style the app. Customize your bookshelf separately in Shelf Studio, and your reading page inside any book.</p><button className="text-link" onClick={onLibrary}>Visit your library <ArrowRight size={15}/></button></div>
  </section>;
}
