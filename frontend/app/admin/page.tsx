"use client";
import {useCallback,useEffect,useState} from "react";
import {useLocale} from "@/components/LocaleProvider";
import {apiFetch} from "@/lib/api-client";

type AdminData={
  counts:{farmers:number;owners:number;tubewells:number;bookings:number;payments:number};
  users:{id:string;full_name:string;phone:string|null;role:string;is_suspended:boolean;created_at:string}[];
  tubewells:{id:string;name:string;village:string;owner_id:string;is_active:boolean}[];
  bookings:{id:string;status:string;requested_date:string;created_at:string}[];
  payments:{id:string;status:string;amount:number;payment_method:string;created_at:string}[];
  activity:{id:string;actor_id:string|null;action:string;entity_type:string;entity_id:string|null;created_at:string}[];
};
export default function AdminPage() {
  const {language,t}=useLocale();
  const [data,setData]=useState<AdminData|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState("");
  const load=useCallback(async()=>{const response=await apiFetch("/api/admin");const result=await response.json();if(!response.ok)throw new Error(language==="en"?"Could not load the report.":result.error||"रिपोर्ट नहीं खुली।");setData(result);},[language]);
  useEffect(()=>{void Promise.resolve().then(load).catch(reason=>setError(reason.message));},[load]);
  const suspend=async(userId:string,isSuspended:boolean)=>{
    setBusy(userId);setError("");
    try{const response=await apiFetch("/api/admin",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({user_id:userId,is_suspended:!isSuspended})});const result=await response.json();if(!response.ok)throw new Error(language==="en"?"Account status could not be changed.":result.error||"खाता स्थिति नहीं बदली।");await load();}
    catch(reason){setError(reason instanceof Error?reason.message:(language==="en"?"Account status could not be changed.":"खाता स्थिति नहीं बदली।"));}finally{setBusy("");}
  };
  return <main className="min-h-dvh bg-slate-100 px-5 py-7"><div className="mx-auto max-w-4xl"><h1 className="text-3xl font-black">{t("platformAdmin")}</h1>
    <p className="mt-2 text-slate-600">{language==="en"?"Platform administrators only. Lists show the latest 100 accounts and activity items.":"केवल प्लेटफ़ॉर्म प्रशासक के लिए। सूची में नवीनतम 100 खाते और गतिविधियाँ दिखाई जाती हैं।"}</p>
    {error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}
    {!data&&!error&&<p className="mt-5">{language==="en"?"Loading report...":"रिपोर्ट लोड हो रही है..."}</p>}
    {data&&<>
      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">{Object.entries(data.counts).map(([label,value])=><article key={label} className="rounded-xl bg-white p-4"><p className="text-sm capitalize text-slate-500">{label}</p><p className="mt-2 text-3xl font-black">{value}</p></article>)}</section>
      <section className="mt-7 rounded-2xl bg-white p-4"><h2 className="text-xl font-black">{t("accounts")}</h2><div className="mt-3 space-y-2">{data.users.map(user=><article key={user.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3"><div><p className="font-bold">{user.full_name} · {user.role}</p><p className="text-sm text-slate-600">{user.phone||(language==="en"?"No phone":"फोन नहीं")} · {user.is_suspended?(language==="en"?"Suspended":"रोक दिया गया"):(language==="en"?"Active":"चालू")}</p></div><button disabled={busy===user.id} onClick={()=>suspend(user.id,user.is_suspended)} className="rounded-lg bg-slate-800 px-3 py-2 font-bold text-white disabled:opacity-50">{user.is_suspended?t("reactivate"):t("suspend")}</button></article>)}</div></section>
      <section className="mt-5 rounded-2xl bg-white p-4"><h2 className="text-xl font-black">{language==="en"?"Tubewells and status":"ट्यूबवेल और स्थिति"}</h2>{data.tubewells.map(well=><p key={well.id} className="border-b py-3">{well.name} · {well.village} · {well.is_active?(language==="en"?"Active":"चालू"):(language==="en"?"Inactive":"बंद")}</p>)}</section>
      <section className="mt-5 rounded-2xl bg-white p-4"><h2 className="text-xl font-black">{t("activity")}</h2>{!data.activity.length&&<p className="mt-2 text-slate-600">{language==="en"?"No audit activity has been recorded yet.":"अभी कोई audit गतिविधि दर्ज नहीं है।"}</p>}{data.activity.map(item=><p key={item.id} className="border-b py-3">{item.action} · {item.entity_type} · {item.created_at.slice(0,10)}</p>)}</section>
    </>}
  </div></main>;
}
