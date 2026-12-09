/** Site art direction is separate from shelf and EPUB reading settings. */
export const siteThemes = [
  {id:'sanctuary',name:'Quiet Sanctuary',tag:'THE ORIGINAL',description:'An airy, neutral space for stories.',mood:'SAGE · IVORY'},
  {id:'moon-bunny',name:'Moon Bunny',tag:'MOONIVERSE EXCLUSIVE',description:'A celestial library under a dreaming moon.',mood:'MIDNIGHT · PALE GOLD'},
  {id:'cottage',name:'Vintage Cottagecore',tag:'THE BOTANICAL EDITION',description:'An old garden, pressed flowers and stories.',mood:'PARCHMENT · WISTERIA'},
  {id:'luxe',name:'Modern Luxe',tag:'THE EDITORIAL EDITION',description:'A study in quiet confidence and form.',mood:'INK · WARM STONE'},
] as const;
export type SiteTheme = typeof siteThemes[number]['id'];
export const siteThemeKey='moonquill-site-theme';
export function isSiteTheme(value:unknown):value is SiteTheme{return siteThemes.some(theme=>theme.id===value);}
export function loadSiteTheme():SiteTheme{try{const value=localStorage.getItem(siteThemeKey);return isSiteTheme(value)?value:'sanctuary';}catch{return 'sanctuary';}}
export function saveSiteTheme(value:SiteTheme){localStorage.setItem(siteThemeKey,value);}
