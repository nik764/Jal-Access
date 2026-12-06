"use client";
import {FormEvent,useEffect,useState} from "react";
import {useLocale} from "@/components/LocaleProvider";
import {apiFetch} from "@/lib/api-client";

type Profile={full_name:string;phone:string|null;village:string|null;language:"hi"|"en"};
export default function FarmerProfilePage() {
  const {language,t,setLanguage}=useLocale();
  const [profile,setProfile]=useState<Profile|null>(null);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  useEffect(()=>{void Promise.resolve().then(async()=>{const response=await apiFetch("/api/profile");const result=await response.json();if(!response.ok)throw new Error(result.error);setProfile(result.profile);}).catch(reason=>setError(reason.message));},[]);
  const save=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();if(!profile)return;
    setBusy(true);setError("");setNotice("");
    const form=new FormData(event.currentTarget);
    try {
      const response=await apiFetch("/api/profile",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({full_name:form.get("full_name"),village:form.get("village"),language:form.get("language")})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||"Profile could not be saved.");
      setProfile(result.profile);setLanguage(result.profile.language);setNotice(language==="en"?"Profile saved.":"जानकारी सहेजी गई।");
    }catch(reason){setError(reason instanceof Error?reason.message:"प्रोफ़ाइल सहेजी नहीं गई।");}finally{setBusy(false);}
  };
  return <main className="min-h-dvh bg-[#f4f9f6] px-5 py-8"><div className="mx-auto max-w-lg"><h1 className="text-3xl font-black">{language==="en"?"My profile":"मेरी जानकारी"}</h1>
    {!profile&&!error&&<p className="mt-5">{t("loading")}</p>}
    {profile&&<form onSubmit={save} className="mt-6 space-y-4 rounded-2xl bg-white p-5">
      <label className="block font-bold">{t("fullName")}<input name="full_name" required maxLength={100} defaultValue={profile.full_name} className="mt-2 h-14 w-full rounded-lg border px-3"/></label>
      <label className="block font-bold">{t("mobile")}<input disabled value={profile.phone||""} className="mt-2 h-14 w-full rounded-lg border bg-slate-100 px-3"/></label>
      <label className="block font-bold">{t("village")}<input name="village" maxLength={100} defaultValue={profile.village||""} className="mt-2 h-14 w-full rounded-lg border px-3"/></label>
      <label className="block font-bold">{language==="en"?"Language":"भाषा"}<select name="language" defaultValue={profile.language} className="mt-2 h-14 w-full rounded-lg border bg-white px-3"><option value="hi">हिन्दी</option><option value="en">English</option></select></label>
      <button disabled={busy} className="h-14 w-full rounded-lg bg-[#16854b] font-bold text-white">{busy?(language==="en"?"Saving...":"सहेज रहे हैं..."):(language==="en"?"Save profile":"जानकारी सहेजें")}</button>
    </form>}
    {notice&&<p role="status" className="mt-4 rounded-xl bg-green-50 p-4 text-green-800">{notice}</p>}
    {error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}
  </div></main>;
}
