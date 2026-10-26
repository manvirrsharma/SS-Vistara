import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";
import { LanguageProvider } from "@/lib/LanguageContext";

export const metadata = {
  title: "EstateCore - Real Estate Agency Management System",
  description: "Internal operations portal for exclusive sales, land brokerage, and rentals",
};

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <LanguageProvider>
      <AppShell user={user}>
        {children}
      </AppShell>
    </LanguageProvider>
  );
}
