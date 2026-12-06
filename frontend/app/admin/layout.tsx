import { requireRole } from "@/lib/auth";
import SignOutButton from "@/components/SignOutButton";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import DemoApp from "@/components/DemoApp";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const auth=await requireRole("administrator");
  if(auth.demo)return <DemoApp role="administrator" userId={auth.profile.userId} name={auth.profile.name}/>;
  return <><header className="bg-slate-800 px-5 py-3"><div className="mx-auto flex max-w-4xl items-center justify-between"><LanguageSwitcher authenticated/><SignOutButton/></div></header>{children}</>;
}
