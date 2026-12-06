"use client";

import {FormEvent,useEffect,useMemo,useState} from "react";
import {useLocale} from "@/components/LocaleProvider";
import {apiFetch} from "@/lib/api-client";

type Well={id:string;name:string;village:string;address:string|null;joining_code:string;is_active:boolean;pricing_rules?:{pricing_type:string;rate:number;rate_unit:string|null}[]};
type Booking={id:string;farmer_id:string;tubewell_id:string;requested_date:string;requested_start_time:string;requested_end_time:string;status:string;estimated_amount:number|null;final_amount:number|null;farmer?:{full_name:string;phone:string};tubewells?:{name:string}};
type Payment={booking_id:string;amount:number;status:string;payment_method:string};
type Balance={booking_id:string;booking_amount:number;paid_amount:number;outstanding_amount:number};
type Summary={total_farmers:number;today_bookings:number;pending_requests:number;completed_sessions:number;payments_received:number;pending_balance:number};
type Farmer={farmer?:{id:string;full_name:string;phone:string;village:string};tubewell?:{name:string}};
type Slot={id:string;slot_date:string;start_time:string;end_time:string;is_available:boolean;tubewell_id:string};

const today=new Date().toISOString().slice(0,10);
const statusText:Record<string,string>={pending:"मंजूरी बाकी",confirmed:"पक्की",rejected:"नामंजूर",cancelled:"रद्द",completed:"पूरी"};
export default function OwnerDashboard() {
  const {language,t}=useLocale();
  const [wells,setWells]=useState<Well[]>([]);
  const [bookings,setBookings]=useState<Booking[]>([]);
  const [payments,setPayments]=useState<Payment[]>([]);
  const [paymentBalances,setPaymentBalances]=useState<Balance[]>([]);
  const [summary,setSummary]=useState<Summary|null>(null);
  const [farmers,setFarmers]=useState<Farmer[]>([]);
  const [slots,setSlots]=useState<Slot[]>([]);
  const [selectedId,setSelectedId]=useState("");
  const [date,setDate]=useState(today);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const [tab,setTab]=useState<"dashboard"|"farms"|"availability"|"payments">("dashboard");
  const load=async()=>{
    const responses=await Promise.all([apiFetch("/api/tubewells"),apiFetch("/api/bookings"),apiFetch("/api/payments"),apiFetch("/api/farmers"),apiFetch("/api/owner/summary")]);
    const results=await Promise.all(responses.map(response=>response.json()));
    const failed=responses.findIndex(response=>!response.ok);
    if(failed>=0)throw new Error(results[failed].error||"जानकारी नहीं खुल सकी।");
    setWells(results[0].tubewells||[]);setBookings(results[1].bookings||[]);setPayments(results[2].payments||[]);setPaymentBalances(results[2].balances||[]);setFarmers(results[3].farmers||[]);setSummary(results[4].summary);
    setSelectedId(current=>results[0].tubewells?.some((well:Well)=>well.id===current)?current:results[0].tubewells?.[0]?.id||"");
  };
  useEffect(()=>{void Promise.resolve().then(load).catch(reason=>setError(reason.message));},[]);
  const selected=wells.find(well=>well.id===selectedId);
  const pending=bookings.filter(item=>item.status==="pending");
  const fetchSlots=async(wellId:string,slotDate:string)=>{
    if(!wellId||!slotDate){setSlots([]);return;}
    const response=await apiFetch(`/api/availability?tubewell_id=${encodeURIComponent(wellId)}&date=${encodeURIComponent(slotDate)}`);
    const result=await response.json();if(!response.ok)throw new Error(result.error||"समय नहीं खुले।");setSlots(result.slots||[]);
  };
  useEffect(()=>{void Promise.resolve().then(()=>fetchSlots(selectedId,date)).catch(reason=>setError(reason.message));},[selectedId,date]);
  const act=async(path:string,body:unknown,success:string)=>{
    setBusy(true);setError("");setNotice("");
    try {const response=await apiFetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const result=await response.json();if(!response.ok)throw new Error(result.error||"बदलाव नहीं सहेजा।");setNotice(success);await load();if(tab==="availability")await fetchSlots(selectedId,date);}
    catch(reason){setError(reason instanceof Error?reason.message:"बदलाव नहीं सहेजा।");}
    finally{setBusy(false);}
  };
  const createWell=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();const element=event.currentTarget;const form=new FormData(element);
    const body={name:form.get("name"),village:form.get("village"),address:form.get("address"),pricing_type:form.get("pricing_type"),rate:Number(form.get("rate")),rate_unit:form.get("rate_unit")||"bigha"};
    await act("/api/tubewells",body,language==="en"?"Tubewell and price added.":"ट्यूबवेल और दर जोड़ दी गई।");element.reset();
  };
  const createSlot=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();const element=event.currentTarget;const form=new FormData(element);
    await act("/api/availability",{tubewell_id:selectedId,slot_date:form.get("slot_date"),start_time:form.get("start_time"),end_time:form.get("end_time"),capacity:1},language==="en"?"Availability added.":"खाली समय जोड़ दिया गया।");element.reset();
  };
  const updateBooking=(booking:Booking,status:string,extra:Record<string,string>={})=>act(`/api/bookings/${booking.id}`,{status,...extra},status==="confirmed"?(language==="en"?"Booking confirmed.":"बुकिंग पक्की की गई।"):status==="rejected"?(language==="en"?"Booking declined.":"बुकिंग नामंजूर की गई।"):status==="completed"?(language==="en"?"Session marked complete.":"सत्र पूरा दर्ज किया गया।"):(language==="en"?"Time suggestion sent.":"समय का सुझाव भेजा गया।"));
  const cancelWell=async(well:Well)=>{
    setError("");setNotice("");
    try{const response=await apiFetch(`/api/tubewells/${well.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({is_active:!well.is_active})});const result=await response.json();if(!response.ok)throw new Error(result.error);setNotice(language==="en"?"Tubewell status updated.":"ट्यूबवेल की स्थिति बदल गई।");await load();}
    catch(reason){setError(reason instanceof Error?reason.message:(language==="en"?"The change could not be saved.":"बदलाव नहीं सहेजा।"));}
  };
  const balance=(booking:Booking)=>Number(paymentBalances.find(item=>item.booking_id===booking.id)?.outstanding_amount??0);
  const uniqueFarmers=useMemo(()=>Array.from(new Map(farmers.map(item=>[item.farmer?.id,item])).values()),[farmers]);

  return <main className="min-h-dvh bg-[#f4f8fb] pb-10">
    <header className="bg-[#2784b8] px-5 py-5 text-white"><div className="mx-auto max-w-3xl">
      <p>{t("ownerDashboard")}</p><h1 className="mt-1 text-2xl font-black">{selected?.name||(language==="en"?"Your dashboard":"आपका डैशबोर्ड")}</h1>
      {wells.length>0&&<select value={selectedId} onChange={event=>setSelectedId(event.target.value)} className="mt-4 h-12 w-full rounded-xl bg-white px-3 font-bold text-slate-800">{wells.map(well=><option key={well.id} value={well.id}>{well.name} • {well.village}</option>)}</select>}
    </div></header>
    <div className="mx-auto max-w-3xl px-5 py-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[[t("farmers"),summary?.total_farmers??0],[t("todaysBookings"),summary?.today_bookings??0],[t("awaitingApproval"),summary?.pending_requests??0],[t("sessionsCompleted"),summary?.completed_sessions??0]].map(([label,value])=><section key={String(label)} className="rounded-2xl bg-white p-4 shadow-sm"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-black">{value}</p></section>)}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3"><section className="rounded-2xl bg-[#e8f5ec] p-4"><p className="text-sm">{t("paymentsReceived")}</p><p className="mt-2 text-xl font-black">₹{Number(summary?.payments_received||0).toFixed(2)}</p></section><section className="rounded-2xl bg-amber-50 p-4"><p className="text-sm">{t("outstandingPayments")}</p><p className="mt-2 text-xl font-black">₹{Number(summary?.pending_balance||0).toFixed(2)}</p></section></div>
      {error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-red-800">{error}</p>}{notice&&<p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-green-800">{notice}</p>}
      <nav className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">{[["dashboard",language==="en"?"Bookings":"बुकिंग"],["farms",t("farmers")],["availability",t("availability")],["payments",t("myPayments")]].map(([key,label])=><button key={key} onClick={()=>setTab(key as typeof tab)} className={`h-12 rounded-xl font-bold ${tab===key?"bg-[#2784b8] text-white":"bg-white"}`}>{label}</button>)}</nav>
      {tab==="dashboard"&&<section className="mt-5 space-y-3">
        {pending.length===0&&<p className="rounded-xl bg-white p-4">{language==="en"?"No new booking requests need approval.":"मंजूरी के लिए कोई नई बुकिंग नहीं।"}</p>}
        {bookings.map(booking=><article key={booking.id} className="rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-bold">{booking.farmer?.full_name||(language==="en"?"Farmer":"किसान")} · {booking.tubewells?.name}</p><p className="mt-1 text-sm">{booking.requested_date} • {booking.requested_start_time.slice(0,5)} - {booking.requested_end_time.slice(0,5)}</p><p className="mt-1 text-sm">₹{Number(booking.final_amount??booking.estimated_amount??0).toFixed(2)} · {statusText[booking.status]?t(booking.status as "pending"|"confirmed"|"rejected"|"cancelled"|"completed"):booking.status}</p></div>
            {booking.farmer?.phone&&<a href={`tel:${booking.farmer.phone}`} className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-bold text-blue-800">{language==="en"?"Call farmer":"किसान को फोन"}</a>}
          </div>
          {booking.status==="pending"&&<div className="mt-3 flex flex-wrap gap-2"><button disabled={busy} onClick={()=>updateBooking(booking,"confirmed")} className="rounded-lg bg-[#16854b] px-4 py-3 font-bold text-white">{t("approve")}</button><button disabled={busy} onClick={()=>updateBooking(booking,"rejected",{reason:language==="en"?"Owner declined the request":"मालिक ने अनुरोध नामंजूर किया"})} className="rounded-lg bg-red-50 px-4 py-3 font-bold text-red-800">{t("decline")}</button>
            <details className="basis-full"><summary className="cursor-pointer rounded-lg bg-blue-50 p-3 font-bold text-blue-800">{t("suggestTime")}</summary><form onSubmit={event=>{event.preventDefault();const form=new FormData(event.currentTarget);void updateBooking(booking,"pending",{suggested_date:String(form.get("date")),suggested_start_time:String(form.get("start")),suggested_end_time:String(form.get("end"))});}} className="mt-2 grid grid-cols-3 gap-2">
              <input required name="date" type="date" min={today} defaultValue={booking.requested_date} className="h-12 min-w-0 rounded-lg border px-2"/><input required name="start" type="time" defaultValue={booking.requested_start_time.slice(0,5)} className="h-12 min-w-0 rounded-lg border px-2"/><input required name="end" type="time" defaultValue={booking.requested_end_time.slice(0,5)} className="h-12 min-w-0 rounded-lg border px-2"/><button className="col-span-3 rounded-lg bg-[#2784b8] p-3 font-bold text-white">{language==="en"?"Send suggestion":"सुझाव भेजें"}</button>
            </form></details>
          </div>}
          {booking.status==="confirmed"&&<div className="mt-3 flex flex-wrap gap-2"><button onClick={()=>updateBooking(booking,"completed")} className="rounded-lg bg-[#16854b] px-4 py-3 font-bold text-white">{t("markComplete")}</button>{balance(booking)>0&&<details><summary className="cursor-pointer rounded-lg bg-amber-50 px-4 py-3 font-bold">{t("recordCash")}</summary><form onSubmit={event=>{event.preventDefault();const form=new FormData(event.currentTarget);void act("/api/payments/cash",{booking_id:booking.id,amount:Number(form.get("amount"))},language==="en"?"Cash payment and receipt recorded.":"नकद भुगतान और रसीद दर्ज हो गई।");}} className="mt-2 flex gap-2"><input name="amount" required type="number" step="0.01" min="0.01" max={balance(booking)} defaultValue={balance(booking).toFixed(2)} className="h-12 min-w-0 flex-1 rounded-lg border px-3"/><button className="rounded-lg bg-[#16854b] px-4 font-bold text-white">{language==="en"?"Record":"दर्ज करें"}</button></form></details>}</div>}
        </article>)}
      </section>}
      {tab==="farms"&&<section className="mt-5 space-y-3">{uniqueFarmers.map(item=><article key={item.farmer?.id} className="rounded-2xl bg-white p-4"><p className="font-bold">{item.farmer?.full_name||"किसान"}</p><p>{item.farmer?.village}</p>{item.farmer?.phone&&<a className="mt-2 inline-block text-blue-700 underline" href={`tel:${item.farmer.phone}`}>{item.farmer.phone}</a>}<p className="mt-1 text-sm text-slate-500">{item.tubewell?.name}</p></article>)}</section>}
      {tab==="availability"&&<section className="mt-5 rounded-2xl bg-white p-4">
        <h2 className="text-xl font-black">{t("addSlot")}</h2><form onSubmit={createSlot} className="mt-4 grid grid-cols-2 gap-3">
          <label className="col-span-2 font-semibold">{t("date")}<input required name="slot_date" type="date" min={today} defaultValue={today} className="mt-1 h-12 w-full rounded-lg border px-3"/></label>
          <label>{t("start")}<input required name="start_time" type="time" className="mt-1 h-12 w-full rounded-lg border px-3"/></label><label>{t("end")}<input required name="end_time" type="time" className="mt-1 h-12 w-full rounded-lg border px-3"/></label>
          <button disabled={busy||!selectedId} className="col-span-2 h-12 rounded-lg bg-[#2784b8] font-bold text-white">{t("addSlot")}</button>
        </form>
        <label className="mt-5 block font-semibold">{language==="en"?"View times":"समय देखें"}<input type="date" value={date} onChange={event=>setDate(event.target.value)} className="mt-1 h-12 w-full rounded-lg border px-3"/></label>
        <div className="mt-3 space-y-2">{slots.map(slot=><div key={slot.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-3"><span>{slot.start_time.slice(0,5)} - {slot.end_time.slice(0,5)}</span><button onClick={async()=>{const response=await apiFetch(`/api/availability/${slot.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({is_available:!slot.is_available})});const result=await response.json();if(!response.ok)setError(result.error);else await fetchSlots(selectedId,date);}} className="font-bold text-blue-700">{slot.is_available?(language==="en"?"Close":"बंद करें"):(language==="en"?"Open":"खोलें")}</button></div>)}</div>
      </section>}
      {tab==="payments"&&<section className="mt-5 space-y-3">{payments.map(payment=><article key={`${payment.booking_id}-${payment.amount}`} className="rounded-xl bg-white p-4"><p className="font-bold">₹{Number(payment.amount).toFixed(2)} · {payment.payment_method==="cash"?(language==="en"?"Cash":"नकद"):(language==="en"?"Online":"ऑनलाइन")}</p><p className="mt-1 text-sm">{payment.status==="paid"?(language==="en"?"Payment received":"भुगतान मिला"):(language==="en"?"Payment pending":"भुगतान बाकी")} · {payment.booking_id.slice(0,8)}</p></article>)}</section>}
      <section className="mt-6 rounded-2xl bg-white p-4 shadow-sm"><h2 className="text-xl font-black">{t("addTubewell")}</h2><form onSubmit={createWell} className="mt-3 grid grid-cols-2 gap-3">
        <input required name="name" placeholder={language==="en"?"Tubewell name":"ट्यूबवेल का नाम"} className="col-span-2 h-12 rounded-lg border px-3"/><input required name="village" placeholder={t("village")} className="h-12 rounded-lg border px-3"/><input name="address" placeholder={language==="en"?"Address":"पता"} className="h-12 rounded-lg border px-3"/>
        <select name="pricing_type" className="h-12 rounded-lg border bg-white px-2"><option value="hourly">{language==="en"?"Hourly":"प्रति घंटा"}</option><option value="area">{language==="en"?"Per bigha / area":"प्रति बीघा / क्षेत्र"}</option><option value="fixed">{language==="en"?"Fixed session":"सत्र की तय दर"}</option></select>
        <input required name="rate" type="number" min="0.01" step="0.01" placeholder={language==="en"?"Rate ₹":"दर ₹"} className="h-12 rounded-lg border px-3"/>
        <input name="rate_unit" placeholder={language==="en"?"Area unit (bigha)":"क्षेत्र इकाई (बीघा)"} className="col-span-2 h-12 rounded-lg border px-3"/>
        <button disabled={busy} className="col-span-2 h-12 rounded-lg bg-[#2784b8] font-bold text-white">{t("createTubewell")}</button>
      </form>
      <div className="mt-4 space-y-2">{wells.map(well=><article key={well.id} className="rounded-xl bg-slate-50 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-bold">{well.name} · {well.village}</p><p className="text-sm">{language==="en"?"Joining code:":"जुड़ने का कोड:"} <strong>{well.joining_code}</strong></p><p className="text-sm">{language==="en"?"Status:":"स्थिति:"} {well.is_active?(language==="en"?"Active":"चालू"):(language==="en"?"Inactive":"बंद")}</p></div><button onClick={()=>cancelWell(well)} className="rounded-lg bg-white px-3 py-2 font-bold">{well.is_active?(language==="en"?"Deactivate":"बंद करें"):(language==="en"?"Activate":"चालू करें")}</button></div>
        <details className="mt-3"><summary className="cursor-pointer font-bold text-blue-800">{language==="en"?"Edit tubewell details":"ट्यूबवेल की जानकारी बदलें"}</summary><form onSubmit={async event=>{event.preventDefault();const form=new FormData(event.currentTarget);setBusy(true);try{const response=await apiFetch(`/api/tubewells/${well.id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:form.get("name"),village:form.get("village"),address:form.get("address")})});const result=await response.json();if(!response.ok)throw new Error(result.error);setNotice(language==="en"?"Tubewell details updated.":"ट्यूबवेल की जानकारी बदल गई।");await load();}catch(reason){setError(reason instanceof Error?reason.message:"बदलाव नहीं सहेजा।");}finally{setBusy(false);}}} className="mt-2 grid grid-cols-2 gap-2">
          <input required name="name" defaultValue={well.name} className="h-11 rounded-lg border px-2"/><input required name="village" defaultValue={well.village} className="h-11 rounded-lg border px-2"/><input name="address" defaultValue={well.address||""} placeholder={language==="en"?"Address":"पता"} className="col-span-2 h-11 rounded-lg border px-2"/><button className="col-span-2 rounded-lg bg-blue-700 p-3 font-bold text-white">{language==="en"?"Save details":"जानकारी सहेजें"}</button>
        </form></details>
        <details className="mt-2"><summary className="cursor-pointer font-bold text-blue-800">{language==="en"?"Update price":"दर बदलें"}</summary><form onSubmit={async event=>{event.preventDefault();const form=new FormData(event.currentTarget);setBusy(true);try{const response=await apiFetch(`/api/tubewells/${well.id}/pricing`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pricing_type:form.get("pricing_type"),rate:Number(form.get("rate")),rate_unit:form.get("rate_unit")||"bigha"})});const result=await response.json();if(!response.ok)throw new Error(result.error);setNotice(language==="en"?"New price saved. Existing bookings keep their original price.":"नई दर सहेजी गई। पुरानी बुकिंग की दर नहीं बदलेगी।");await load();}catch(reason){setError(reason instanceof Error?reason.message:"दर नहीं बदली।");}finally{setBusy(false);}}} className="mt-2 grid grid-cols-2 gap-2">
          <select name="pricing_type" defaultValue={well.pricing_rules?.[0]?.pricing_type||"hourly"} className="h-11 rounded-lg border bg-white px-2"><option value="hourly">{language==="en"?"Hourly":"प्रति घंटा"}</option><option value="area">{language==="en"?"By area":"प्रति बीघा / क्षेत्र"}</option><option value="fixed">{language==="en"?"Fixed session":"सत्र की तय दर"}</option></select><input required name="rate" type="number" step="0.01" min="0.01" defaultValue={well.pricing_rules?.[0]?.rate||""} className="h-11 rounded-lg border px-2"/><input name="rate_unit" placeholder={language==="en"?"Area unit":"क्षेत्र इकाई"} defaultValue={well.pricing_rules?.[0]?.rate_unit||"bigha"} className="col-span-2 h-11 rounded-lg border px-2"/><button className="col-span-2 rounded-lg bg-blue-700 p-3 font-bold text-white">{language==="en"?"Save new price":"नई दर सहेजें"}</button>
        </form></details>
      </article>)}</div></section>
    </div>
  </main>;
}
