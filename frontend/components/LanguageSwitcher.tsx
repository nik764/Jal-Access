"use client";
import {useState} from "react";
import {Languages} from "lucide-react";
import {useLocale} from "@/components/LocaleProvider";
import {apiFetch} from "@/lib/api-client";

export default function LanguageSwitcher({authenticated=false}:{authenticated?:boolean}) {
  const {language,setLanguage}=useLocale();
  const [error,setError]=useState("");
  const choose=async()=>{
    const next=language==="hi"?"en":"hi";
    setLanguage(next);setError("");
    if(authenticated) {
      const response=await apiFetch("/api/profile",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({language:next})});
      if(!response.ok)setError(next==="hi"?"भाषा सहेजी नहीं गई।":"Language could not be saved.");
    }
  };
  return <div className="text-right">
    <button onClick={choose} className="flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm font-bold text-slate-800"><Languages size={18}/>{language==="hi"?"English":"हिन्दी"}</button>
    {error&&<p role="alert" className="mt-1 text-xs text-red-700">{error}</p>}
  </div>;
}
