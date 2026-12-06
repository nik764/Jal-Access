"use client";

import Link from "next/link";
import { useEffect,useMemo,useState } from "react";
import { CalendarDays,Droplets,MessageCircle,Phone,WalletCards,UserRound } from "lucide-react";
import {useLocale} from "@/components/LocaleProvider";
import {apiFetch} from "@/lib/api-client";

type Tubewell={id:string;name:string;village:string;address:string;owner_id:string;owner?:{full_name:string;phone:string}};
type Connection={tubewell:Tubewell};
type Booking={id:string;requested_date:string;requested_start_time:string;requested_end_time:string;status:string;tubewells?:{name:string}};
export default function FarmerDashboard() {
  const {language,t}=useLocale();
  const [connections,setConnections]=useState<Connection[]>([]);
  const [bookings,setBookings]=useState<Booking[]>([]);
  const [selectedId,setSelectedId]=useState("");
  const [joiningCode,setJoiningCode]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const load=async()=>{
    const [wellResponse,bookingResponse]=await Promise.all([apiFetch("/api/tubewells"),apiFetch("/api/bookings")]);
    const wellBody=await wellResponse.json();
    const bookingBody=await bookingResponse.json();
    if(!wellResponse.ok||!bookingResponse.ok)throw new Error(wellBody.error||bookingBody.error||"जानकारी नहीं खुल सकी।");
    const list=(wellBody.tubewells||[]) as Connection[];
    setConnections(list);setBookings(bookingBody.bookings||[]);
    const saved=localStorage.getItem("jal-selected-tubewell");
    setSelectedId(list.some(item=>item.tubewell.id===saved)?saved||"":list[0]?.tubewell.id||"");
  };
  useEffect(()=>{void Promise.resolve().then(load).catch(reason=>setError(reason.message));},[]);
  const selected=connections.find(item=>item.tubewell.id===selectedId)?.tubewell;
  const next=useMemo(()=>bookings.filter(item=>["pending","confirmed"].includes(item.status)&&item.requested_date>=new Date().toISOString().slice(0,10)).sort((a,b)=>a.requested_date.localeCompare(b.requested_date))[0],[bookings]);
  const connect=async(event:React.FormEvent)=>{
    event.preventDefault();setBusy(true);setError("");setNotice("");
    try {
      const response=await apiFetch("/api/tubewells/connect",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({joining_code:joiningCode})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||"जुड़ नहीं सका।");
      setJoiningCode("");setNotice("ट्यूबवेल जुड़ गया।");await load();
    }catch(reason){setError(reason instanceof Error?reason.message:"जुड़ नहीं सका।");}finally{setBusy(false);}
  };
  const actions=[
    {href:"/farmer/book",icon:Droplets,label:t("bookWater"),color:"bg-[#16854b]"},
    {href:"/farmer/bookings",icon:CalendarDays,label:t("myBookings"),color:"bg-[#2784b8]"},
    {href:"/farmer/payments",icon:WalletCards,label:t("myPayments"),color:"bg-[#6a7f3f]"},
    {href:"/farmer/contact",icon:Phone,label:t("contactOwner"),color:"bg-[#4c7f8c]"},
    {href:"/farmer/profile",icon:UserRound,label:language==="en"?"My profile":"मेरी जानकारी",color:"bg-[#8060a5]"},
  ];
  return <main className="min-h-dvh bg-[#f4f9f6] pb-10">
    <header className="bg-[#16854b] px-5 pb-7 pt-5 text-white"><div className="mx-auto max-w-lg">
      <p className="text-sm opacity-90">{t("welcomeFarmer")}</p><h1 className="mt-1 text-2xl font-black">Jal Access</h1>
      {connections.length>0&&<label className="mt-5 block text-sm">{t("selectedTubewell")}
        <select value={selectedId} onChange={event=>{setSelectedId(event.target.value);localStorage.setItem("jal-selected-tubewell",event.target.value);}} className="mt-2 h-14 w-full rounded-xl bg-white px-3 text-base font-bold text-slate-800">
          {connections.map(item=><option key={item.tubewell.id} value={item.tubewell.id}>{item.tubewell.name} • {item.tubewell.village}</option>)}
        </select>
      </label>}
      {selected&&<p className="mt-2 text-sm">{t("ownerLabel")}: {selected.owner?.full_name||(language==="en"?"Tubewell owner":"ट्यूबवेल मालिक")}</p>}
    </div></header>
    <div className="mx-auto max-w-lg px-5">
      <section className="relative -mt-3 rounded-2xl bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{t("nextBooking")}</p>
        {next?<><p className="mt-2 text-lg font-bold">{next.requested_date} • {next.requested_start_time.slice(0,5)} - {next.requested_end_time.slice(0,5)}</p><p className="mt-2 text-sm">{next.tubewells?.name} · {t(next.status as "pending"|"confirmed"|"rejected"|"cancelled"|"completed")}</p></>:<p className="mt-2 font-semibold">{t("noUpcoming")}</p>}
      </section>
      {!connections.length&&<form onSubmit={connect} className="mt-5 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold">{t("connectCode")}</h2><p className="mt-1 text-sm text-slate-600">{t("codeHelp")}</p>
        <div className="mt-3 flex gap-2"><input required value={joiningCode} onChange={event=>setJoiningCode(event.target.value)} placeholder="A1B2C3" className="h-14 min-w-0 flex-1 rounded-xl border px-3 uppercase"/><button disabled={busy} className="rounded-xl bg-[#16854b] px-4 font-bold text-white">{busy?"...":t("connect")}</button></div>
      </form>}
      {connections.length>0&&<form onSubmit={connect} className="mt-5 flex gap-2"><input required value={joiningCode} onChange={event=>setJoiningCode(event.target.value)} placeholder={language==="en"?"Another joining code":"दूसरा जोड़ने का कोड"} className="h-14 min-w-0 flex-1 rounded-xl border bg-white px-3 uppercase"/><button disabled={busy} className="rounded-xl bg-[#16854b] px-4 font-bold text-white">{t("connect")}</button></form>}
      {error&&<p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-red-800">{error}</p>}{notice&&<p role="status" className="mt-3 rounded-xl bg-green-50 p-3 text-green-800">{notice}</p>}
      <section className="mt-6 grid grid-cols-2 gap-4">{actions.map(({href,icon:Icon,label,color})=><Link key={href} href={href} className={`${color} flex min-h-32 flex-col items-center justify-center rounded-2xl p-4 text-center text-lg font-bold text-white shadow-sm`}><Icon size={34}/><span className="mt-3">{label}</span></Link>)}</section>
      <Link href="/farmer/ai" className="mt-5 flex h-16 items-center justify-center gap-3 rounded-2xl bg-[#dff2e6] text-xl font-bold text-[#11683d]"><MessageCircle/> {t("jalMitra")}</Link>
    </div>
  </main>;
}
