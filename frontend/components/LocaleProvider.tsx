"use client";
import {createContext,useContext,useSyncExternalStore} from "react";
import type {Language,TranslationKey} from "@/locales";
import {translate} from "@/locales";

type LocaleContextValue={language:Language;setLanguage:(language:Language)=>void;t:(key:TranslationKey)=>string};
const LocaleContext=createContext<LocaleContextValue>({
  language:"hi",setLanguage:()=>{},t:key=>translate("hi",key),
});
const changeEvent="jal-language-change";
function subscribe(callback:()=>void) {
  window.addEventListener(changeEvent,callback);
  window.addEventListener("storage",callback);
  return ()=>{window.removeEventListener(changeEvent,callback);window.removeEventListener("storage",callback);};
}
function getLanguageSnapshot():Language {
  return localStorage.getItem("jal-language")==="en"?"en":"hi";
}
function getServerLanguageSnapshot():Language{return "hi";}
export function LocaleProvider({children}:{children:React.ReactNode}) {
  const language=useSyncExternalStore(subscribe,getLanguageSnapshot,getServerLanguageSnapshot);
  const setLanguage=(next:Language)=>{localStorage.setItem("jal-language",next);window.dispatchEvent(new Event(changeEvent));};
  return <LocaleContext.Provider value={{language,setLanguage,t:key=>translate(language,key)}}>{children}</LocaleContext.Provider>;
}
export function useLocale(){return useContext(LocaleContext);}
