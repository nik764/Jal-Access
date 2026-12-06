"use client";
import {useEffect,useState} from "react";
import {useLocale} from "@/components/LocaleProvider";
import {apiFetch} from "@/lib/api-client";

type Booking={id:string;requested_date:string;requested_start_time:string;requested_end_time:string;status:string;estimated_amount:number|null;final_amount:number|null;rejection_reason:string|null;suggested_date:string|null;suggested_start_time:string|null;suggested_end_time:string|null;tubewells?:{name:string}};
const names:Record<string,string>={pending:"मंजूरी बाकी",confirmed:"पक्की",rejected:"नामंजूर",cancelled:"रद्द",completed:"पूरी"};
export default function BookingsPage() {
  const {language,t}=useLocale();
  const [bookings,setBookings]=useState<Booking[]>([]);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState("");
  const load=async()=>{const response=await apiFetch("/api/bookings");const result=await response.json();if(!response.ok)throw new Error(result.error||"बुकिंग नहीं खुलीं।");setBookings(result.bookings||[]);};
  useEffect(()=>{void Promise.resolve().then(load).catch(reason=>setError(reason.message));},[]);
  const cancel=async(id:string)=>{
    setBusy(id);setError("");
    try{const response=await apiFetch(`/api/bookings/${id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:"cancelled"})});const result=await response.json();if(!response.ok)throw new Error(result.error||"बुकिंग रद्द नहीं हुई।");await load();}
    catch(reason){setError(reason instanceof Error?reason.message:"बुकिंग रद्द नहीं हुई।");}finally{setBusy("");}
  };
  return <main className="min-h-dvh bg-[#f4f9f6] px-5 py-7"><div className="mx-auto max-w-lg"><h1 className="text-3xl font-black">{t("myBookings")}</h1>
    {error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}
    {!bookings.length&&!error&&<p className="mt-5 rounded-2xl bg-white p-5">{t("noBookings")}</p>}
    <div className="mt-5 space-y-3">{bookings.map(item=><article key={item.id} className="rounded-2xl bg-white p-5 shadow-sm">
      <p className="text-lg font-bold">{item.tubewells?.name||"ट्यूबवेल"}</p><p className="mt-2">{item.requested_date} • {item.requested_start_time.slice(0,5)} - {item.requested_end_time.slice(0,5)}</p>
      <p className="mt-2 font-semibold">{names[item.status]?t(item.status as "pending"|"confirmed"|"rejected"|"cancelled"|"completed"):item.status} · ₹{Number(item.final_amount??item.estimated_amount??0).toFixed(2)}</p>
      {item.rejection_reason&&<p className="mt-2 text-sm text-red-700">कारण: {item.rejection_reason}</p>}
      {item.suggested_date&&<p className="mt-2 rounded-lg bg-blue-50 p-3 text-blue-900">मालिक का सुझाया समय: {item.suggested_date} · {item.suggested_start_time?.slice(0,5)} - {item.suggested_end_time?.slice(0,5)}. मालिक से बात करके नया अनुरोध भेजें।</p>}
      {["pending","confirmed"].includes(item.status)&&<button disabled={busy===item.id} onClick={()=>cancel(item.id)} className="mt-4 min-h-12 rounded-lg bg-red-50 px-4 font-bold text-red-800 disabled:opacity-50">{busy===item.id?(language==="en"?"Cancelling...":"रद्द कर रहे हैं..."):t("bookingCancelled")}</button>}
    </article>)}</div>
  </div></main>;
}
