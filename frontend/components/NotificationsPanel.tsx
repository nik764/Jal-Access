"use client";
import {useEffect,useState} from "react";
import {Bell} from "lucide-react";
import {useLocale} from "@/components/LocaleProvider";
import {apiFetch} from "@/lib/api-client";

type Notification={id:string;title:string;message:string;is_read:boolean;created_at:string};
export default function NotificationsPanel() {
  const {language}=useLocale();
  const [items,setItems]=useState<Notification[]>([]);
  const [open,setOpen]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{
    void apiFetch("/api/notifications").then(async response=>{
      const result=await response.json();if(!response.ok)throw new Error(result.error||"Notifications unavailable.");setItems(result.notifications||[]);
    }).catch(reason=>setError(reason.message));
  },[]);
  const markRead=async(item:Notification)=>{
    const response=await apiFetch("/api/notifications",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id,is_read:!item.is_read})});
    const result=await response.json();
    if(!response.ok){setError(result.error||"Notification could not be updated.");return;}
    setItems(current=>current.map(row=>row.id===item.id?{...row,is_read:!row.is_read}:row));
  };
  const unread=items.filter(item=>!item.is_read).length;
  return <div className="relative">
    <button aria-expanded={open} onClick={()=>setOpen(value=>!value)} className="relative flex h-10 items-center gap-2 rounded-full bg-white/15 px-3 font-bold text-white">
      <Bell size={18}/><span className="text-sm">{language==="en"?"Alerts":"सूचनाएँ"}</span>{unread>0&&<span className="rounded-full bg-red-500 px-2 text-xs">{unread}</span>}
    </button>
    {open&&<section className="absolute left-0 top-12 z-20 max-h-96 w-80 max-w-[90vw] overflow-auto rounded-xl bg-white p-3 text-slate-800 shadow-xl">
      <h2 className="font-bold">{language==="en"?"Notifications":"सूचनाएँ"}</h2>
      {error&&<p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      {!items.length&&!error&&<p className="mt-2 text-sm text-slate-600">{language==="en"?"No notifications yet.":"अभी कोई सूचना नहीं है।"}</p>}
      {items.map(item=><button key={item.id} onClick={()=>void markRead(item)} className={`mt-2 block w-full rounded-lg p-3 text-left ${item.is_read?"bg-slate-50":"bg-green-50"}`}>
        <span className="block font-bold">{item.title}</span><span className="mt-1 block text-sm">{item.message}</span><span className="mt-1 block text-xs text-slate-500">{item.created_at.slice(0,16).replace("T"," ")}</span>
      </button>)}
    </section>}
  </div>;
}
