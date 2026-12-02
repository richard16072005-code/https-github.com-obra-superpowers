import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { CompanyForm } from "@/components/settings/company-form";
import { LogoForm } from "@/components/settings/logo-form";
import { UsersManager } from "@/components/settings/users-manager";
import { PasswordForm } from "@/components/settings/password-form";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { db } from "@/lib/db";
import { bpsToInput } from "@/lib/money";

export const metadata = { title: "Settings · Casava Construction Hub" };

export default async function SettingsPage() {
  const [me, s] = await Promise.all([requireUser(), getSettings()]);
  const users = me.role === "OWNER" ? await db.user.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }] }) : [];

  const backup = (
    <Button asChild size="lg">
      <a href="/api/backup" download>
        <Download /> Download Backup
      </a>
    </Button>
  );

  return (
    <>
      <PageHeader title="Settings" description="Company details, default percentages, who can sign in, and backups." action={backup} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          <Card>
            <CompanyForm
              initial={{
                companyName: s.companyName, abn: s.abn ?? "", address: s.address ?? "", phone: s.phone ?? "", email: s.email ?? "",
                gst: bpsToInput(s.gstRateBps), markup: bpsToInput(s.defaultMarkupBps), contingency: bpsToInput(s.defaultContingencyBps),
                invoiceTermsDays: String(s.invoiceTermsDays), billTermsDays: String(s.billTermsDays),
                bankAccountName: s.bankAccountName ?? "", bankBsb: s.bankBsb ?? "", bankAccountNumber: s.bankAccountNumber ?? "",
              }}
            />
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <CardTitle>Logo</CardTitle>
            <CardDescription className="mb-4">Shown on the menu, the sign-in page and every PDF.</CardDescription>
            <LogoForm custom={s.logoPath.startsWith("logo/")} />
          </Card>
          <Card>
            <CardTitle>Backup</CardTitle>
            <CardDescription className="mb-4">
              Downloads one file with everything: all projects, money records, photos and files. Do this at least once a week and keep it somewhere safe (e.g. a USB stick or Google Drive).
            </CardDescription>
            {backup}
          </Card>
          {me.role === "OWNER" && (
            <Card>
              <CardTitle>Who can sign in</CardTitle>
              <CardDescription className="mb-2">Only the Owner sees this section.</CardDescription>
              <UsersManager meId={me.id} users={users.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, active: u.active }))} />
            </Card>
          )}
          <Card>
            <CardTitle>Your password</CardTitle>
            <div className="mt-4"><PasswordForm /></div>
          </Card>
        </div>
      </div>
    </>
  );
}
