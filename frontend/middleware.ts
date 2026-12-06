import {NextResponse,type NextRequest} from "next/server";
import {createServerClient} from "@supabase/ssr";
import {demoSessionCookieName,verifyDemoSession} from "@/lib/demo-auth";

export async function middleware(request:NextRequest) {
  const pathname=request.nextUrl.pathname;
  const protectedRole=pathname.startsWith("/farmer")?"farmer":pathname.startsWith("/owner")?"owner":pathname.startsWith("/admin")?"administrator":null;
  if(!protectedRole)return NextResponse.next();
  if(process.env.DEMO_MODE==="true") {
    const demoSession=await verifyDemoSession(request.cookies.get(demoSessionCookieName)?.value);
    if(demoSession) {
      if(demoSession.role===protectedRole)return NextResponse.next();
      return NextResponse.redirect(new URL(demoSession.role==="administrator"?"/admin":`/${demoSession.role}`,request.url));
    }
  }
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!url||!key)return NextResponse.next();
  let response=NextResponse.next({request});
  const supabase=createServerClient(url,key,{
    cookies:{
      getAll:()=>request.cookies.getAll(),
      setAll(cookiesToSet){
        cookiesToSet.forEach(({name,value})=>request.cookies.set(name,value));
        response=NextResponse.next({request});
        cookiesToSet.forEach(({name,value,options})=>response.cookies.set(name,value,options));
      },
    },
  });
  const {data:{user}}=await supabase.auth.getUser();
  if(!user) {
    const login=new URL("/login",request.url);
    login.searchParams.set("role",protectedRole);
    return NextResponse.redirect(login);
  }
  return response;
}

export const config={matcher:["/farmer/:path*","/owner/:path*","/admin/:path*"]};
