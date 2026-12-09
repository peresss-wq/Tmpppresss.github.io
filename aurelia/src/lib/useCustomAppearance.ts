import {useEffect,useMemo,useState} from 'react';
import {getAsset} from './storage';
import {themeVars,type CustomTheme,type ThemeFont} from './customThemes';

/** Blob URLs and loaded fonts belong to this mounted presentation, never to the persisted definition. */
export function useCustomAppearance(theme:CustomTheme|undefined,family:'MoonquillSiteActive'|'MoonquillSitePreview'){
  const [image,setImage]=useState(''),[fontReady,setFontReady]=useState(false),[assetError,setAssetError]=useState('');
  useEffect(()=>{let alive=true,url='';setImage('');setAssetError('');if(theme?.backgroundId)getAsset(theme.backgroundId).then(blob=>{if(!alive)return;if(!blob){setAssetError('A theme background is missing on this device.');return;}url=URL.createObjectURL(blob);setImage(url);}).catch(()=>{if(alive)setAssetError('Could not load a theme background.');});return()=>{alive=false;if(url)URL.revokeObjectURL(url);};},[theme?.backgroundId]);
  useEffect(()=>{let alive=true,face:FontFace|undefined;setFontReady(false);if(theme?.fontId)getAsset(theme.fontId).then(async blob=>{if(!blob)throw new Error('Missing font');const loaded=await new FontFace(family,await blob.arrayBuffer()).load();if(alive){face=loaded;document.fonts.add(loaded);setFontReady(true);}}).catch(()=>{if(alive)setAssetError('A theme font is missing or could not be loaded.');});return()=>{alive=false;if(face)document.fonts.delete(face);};},[theme?.fontId,family]);
  const style=useMemo(()=>{if(!theme)return undefined;const vars=themeVars(theme) as Record<string,string|number>;if(image)vars['--custom-background-image']=`url("${image}")`;const font=(f:ThemeFont)=>f==='custom'?(fontReady?`"${family}", Georgia, serif`:'Georgia, serif'):undefined;for(const [key,value] of [['--custom-logo-font',theme.logoFont],['--custom-hero-font',theme.heroFont],['--custom-heading-font',theme.headingFont],['--custom-nav-font',theme.navFont],['--custom-button-font',theme.buttonFont],['--custom-book-font',theme.bookFont]] as const){const override=font(value);if(override)vars[key]=override;}return vars as React.CSSProperties;},[theme,image,fontReady,family]);
  return {style,assetError};
}
