import { requireUser } from "@/lib/auth";
import { roleLabel } from "@/lib/roles";
import { Sidebar } from "@/components/layout/sidebar";
import { BottomBar } from "@/components/layout/bottom-bar";
import { MobileHeader } from "@/components/layout/mobile-header";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const role = roleLabel(user.role);

  return (
    <div className="min-h-screen bg-white">
      <Sidebar userName={user.name} roleName={role} />
      <MobileHeader />
      <main className="pb-bottom-bar lg:pl-72">
        <div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-10 lg:pt-10">{children}</div>
      </main>
      <BottomBar userName={user.name} roleName={role} />
    </div>
  );
}
