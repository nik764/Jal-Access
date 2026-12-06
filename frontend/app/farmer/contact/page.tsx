"use client";
import {useEffect,useState} from "react";
import {useLocale} from "@/components/LocaleProvider";
import {apiFetch} from "@/lib/api-client";

type Connection={tubewell:{id:string;name:string;village:string;owner?:{full_name:string;phone:string}}};
export default function ContactPage() {
  const {language,t}=useLocale();
  const [connections,setConnections]=useState<Connection[]>([]);
  const [selected,setSelected]=useState("");
  const [error,setError]=useState("");
  useEffect(()=>{
    apiFetch("/api/tubewells").then(async response=>{const result=await response.json();if(!response.ok)throw new Error(result.error);setConnections(result.tubewells||[]);const saved=localStorage.getItem("jal-selected-tubewell");setSelected(result.tubewells?.some((item:Connection)=>item.tubewell.id===saved)?saved||"":result.tubewells?.[0]?.tubewell.id||"");})
      .catch(reason=>setError(reason.message||"मालिक की जानकारी नहीं मिली।"));
  },[]);
  const well=connections.find(item=>item.tubewell.id===selected)?.tubewell;
  return <main className="min-h-dvh bg-[#f4f9f6] px-5 py-8"><div className="mx-auto max-w-lg"><h1 className="text-3xl font-black">{t("contactOwner")}</h1>
    {connections.length>1&&<select value={selected} onChange={event=>setSelected(event.target.value)} className="mt-5 h-14 w-full rounded-xl border bg-white px-3">{connections.map(item=><option key={item.tubewell.id} value={item.tubewell.id}>{item.tubewell.name} · {item.tubewell.village}</option>)}</select>}
    {error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}
    {well?<section className="mt-5 rounded-2xl bg-white p-5"><h2 className="text-xl font-bold">{well.owner?.full_name||(language==="en"?"Tubewell owner":"ट्यूबवेल मालिक")}</h2><p className="mt-1 text-slate-600">{well.name} · {well.village}</p>
      {well.owner?.phone?<a href={`tel:${well.owner.phone}`} className="mt-5 flex h-16 items-center justify-center rounded-xl bg-[#16854b] text-xl font-bold text-white">{language==="en"?"Call owner":"मालिक को फोन करें"}</a>:<p className="mt-5 rounded-lg bg-amber-50 p-3">{language==="en"?"Owner phone number is not available.":"मालिक का फोन नंबर उपलब्ध नहीं है।"}</p>}
    </section>:!error&&<p className="mt-5 rounded-xl bg-white p-4">पहले joining code से किसी ट्यूबवेल से जुड़ें।</p>}
  </div></main>;
}
