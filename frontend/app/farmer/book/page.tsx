"use client";

import {useEffect,useState} from "react";
import {ArrowLeft} from "lucide-react";
import {useRouter} from "next/navigation";
import {useLocale} from "@/components/LocaleProvider";
import {apiFetch} from "@/lib/api-client";

type Slot={id:string;start_time:string;end_time:string};
type Rule={pricing_type:"hourly"|"area"|"fixed";rate:number;rate_unit:string|null};
type Well={id:string;name:string;pricing_rules:Rule[]};
type Connection={tubewell:Well};
const today=new Date().toISOString().slice(0,10);
export default function BookWater() {
  const router=useRouter();
  const {language,t}=useLocale();
  const [connections,setConnections]=useState<Connection[]>([]);
  const [tubewellId,setTubewellId]=useState("");
  const [method,setMethod]=useState<"slot"|"custom">("slot");
  const [date,setDate]=useState("");
  const [start,setStart]=useState("");
  const [end,setEnd]=useState("");
  const [slots,setSlots]=useState<Slot[]>([]);
  const [slotId,setSlotId]=useState("");
  const [area,setArea]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const well=connections.find(item=>item.tubewell.id===tubewellId)?.tubewell;
  const rule=well?.pricing_rules?.[0];
  useEffect(()=>{
    const saved=localStorage.getItem("jal-selected-tubewell")||"";
    apiFetch("/api/tubewells").then(async response=>{const result=await response.json();if(!response.ok)throw new Error(result.error||"ट्यूबवेल नहीं खुले।");setConnections(result.tubewells||[]);setTubewellId(saved);})
      .catch(reason=>setError(reason.message));
  },[]);
  useEffect(()=>{
    if(method!=="slot"||!tubewellId||!date)return;
    const controller=new AbortController();
    apiFetch(`/api/availability?tubewell_id=${encodeURIComponent(tubewellId)}&date=${encodeURIComponent(date)}`,{signal:controller.signal})
      .then(async response=>{const result=await response.json();if(!response.ok)throw new Error(result.error||"समय उपलब्ध नहीं।");setSlots(result.slots||[]);})
      .catch(reason=>{if(!controller.signal.aborted)setError(reason.message);});
    return ()=>controller.abort();
  },[method,tubewellId,date]);
  const submit=async(event:React.FormEvent)=>{
    event.preventDefault();setError("");setNotice("");
    if(!tubewellId){setError(language==="en"?"Connect a tubewell from the farmer home first.":"पहले किसान घर से ट्यूबवेल जोड़ें।");return;}
    if(method==="slot"&&!slotId){setError(language==="en"?"Choose an available time.":"उपलब्ध समय चुनें।");return;}
    const selected=slots.find(item=>item.id===slotId);
    setBusy(true);
    try {
      const requestId=crypto.randomUUID();
      const response=await apiFetch("/api/bookings",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        tubewell_id:tubewellId,requested_date:date,
        requested_start_time:method==="slot"?selected?.start_time.slice(0,5):start,
        requested_end_time:method==="slot"?selected?.end_time.slice(0,5):end,
        slot_id:method==="slot"?slotId:null,
        area_quantity:rule?.pricing_type==="area"?Number(area):null,
        client_request_id:requestId,
      })});
      const result=await response.json();
      if(!response.ok)throw new Error(language==="en"?"Booking request could not be sent.":result.error||"बुकिंग नहीं हो सकी।");
      setNotice(language==="en"?"Booking request sent.":"बुकिंग अनुरोध भेज दिया गया।");router.push("/farmer/bookings");
    }catch(reason){setError(reason instanceof Error?reason.message:(language==="en"?"Booking could not be sent.":"बुकिंग नहीं हो सकी।"));}finally{setBusy(false);}
  };
  return <main className="min-h-dvh bg-[#f4f9f6] px-5 py-6">
    <button onClick={()=>router.back()} className="flex items-center gap-2 font-bold text-[#16854b]"><ArrowLeft/> {t("back")}</button>
    <div className="mx-auto max-w-lg"><h1 className="mt-8 text-3xl font-black">{t("bookWater")}</h1>
      <label className="mt-5 block font-bold">{t("chooseTubewell")}
        <select required value={tubewellId} onChange={event=>{setTubewellId(event.target.value);setSlots([]);setSlotId("");}} className="mt-2 h-14 w-full rounded-xl border bg-white px-3">
          <option value="">{t("chooseTubewell")}</option>{connections.map(item=><option key={item.tubewell.id} value={item.tubewell.id}>{item.tubewell.name}</option>)}
        </select>
      </label>
      {rule&&<p className="mt-3 rounded-xl bg-white p-3 text-sm">{t("pricing")}: ₹{Number(rule.rate)} {rule.pricing_type==="hourly"?t("rateHourly"):rule.pricing_type==="area"?`${t("rateArea")} ${rule.rate_unit||"bigha"}`:t("rateFixed")}</p>}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" onClick={()=>{setMethod("slot");setSlotId("");}} className={`rounded-xl p-4 font-bold ${method==="slot"?"bg-[#16854b] text-white":"bg-white"}`}>{t("availability")}</button>
        <button type="button" onClick={()=>{setMethod("custom");setSlotId("");}} className={`rounded-xl p-4 font-bold ${method==="custom"?"bg-[#2784b8] text-white":"bg-white"}`}>{t("customTime")}</button>
      </div>
      <form onSubmit={submit} className="mt-5 space-y-5">
        <label className="block font-bold">{t("date")}<input required min={today} type="date" value={date} onChange={event=>{setDate(event.target.value);setSlots([]);setSlotId("");}} className="mt-2 h-16 w-full rounded-xl border-2 border-slate-200 bg-white px-4"/></label>
        {method==="slot"?<fieldset className="font-bold">{t("chooseTime")}
          {!slots.length&&date&&<p className="mt-2 text-sm font-normal text-slate-600">{t("noSlots")}</p>}
          <div className="mt-2 grid grid-cols-2 gap-3">{slots.map(item=><button type="button" key={item.id} onClick={()=>{setSlotId(item.id);setStart(item.start_time.slice(0,5));setEnd(item.end_time.slice(0,5));}} className={`min-h-14 rounded-xl ${slotId===item.id?"bg-[#16854b] text-white":"bg-white"}`}>{item.start_time.slice(0,5)} - {item.end_time.slice(0,5)}</button>)}</div>
        </fieldset>:<div className="grid grid-cols-2 gap-4">
          <label className="font-bold">{t("start")}<input required type="time" value={start} onChange={event=>setStart(event.target.value)} className="mt-2 h-16 w-full rounded-xl bg-white px-3"/></label>
          <label className="font-bold">{t("end")}<input required type="time" value={end} onChange={event=>setEnd(event.target.value)} className="mt-2 h-16 w-full rounded-xl bg-white px-3"/></label>
        </div>}
        {rule?.pricing_type==="area"&&<label className="block font-bold">{t("areaAmount")} ({rule.rate_unit||"bigha"})
          <input required min="0.01" max="10000" step="0.01" type="number" value={area} onChange={event=>setArea(event.target.value)} className="mt-2 h-14 w-full rounded-xl border bg-white px-4"/>
        </label>}
        <button disabled={busy} className="h-16 w-full rounded-xl bg-[#16854b] text-xl font-bold text-white disabled:opacity-60">{busy?(language==="en"?"Sending...":"भेज रहे हैं..."):t("sendRequest")}</button>
      </form>
      {error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}{notice&&<p role="status" className="mt-4 rounded-xl bg-green-50 p-4 text-green-800">{notice}</p>}
    </div>
  </main>;
}
