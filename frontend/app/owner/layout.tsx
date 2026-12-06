import { requireRole } from "@/lib/auth";
import SignOutButton from "@/components/SignOutButton";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import NotificationsPanel from "@/components/NotificationsPanel";
import DemoApp from "@/components/DemoApp";

export default async function OwnerLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const auth=await requireRole("owner");
  if(auth.demo)return <DemoApp role="owner" userId={auth.profile.userId} name={auth.profile.name}/>;
  return <><header className="bg-[#165878] px-5 py-3"><div className="mx-auto flex max-w-lg items-center justify-between"><div className="flex items-center gap-2"><LanguageSwitcher authenticated/><NotificationsPanel/></div><SignOutButton/></div></header>{children}</>;
}
