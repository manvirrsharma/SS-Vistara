import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft, UserPlus } from "lucide-react";
import { ContactForm } from "./ContactForm";

export default async function NewContactPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const staff = await prisma.user.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center space-x-3 pb-4 border-b border-[#E7E5DE]">
        <Link
          href="/contacts"
          className="p-1.5 rounded border border-[#E7E5DE] bg-white text-[#4B4D46] hover:text-[#111210] hover:bg-[#FAF9F5] transition"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-medium text-[#111210] tracking-tight">
            Register Contact
          </h1>
          <p className="text-xs text-[#4B4D46]">
            Register a buyer, landowner, building promoter or tenant profile.
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#E7E5DE] rounded p-6 sm:p-7">
        <ContactForm staff={staff} currentUserId={user.id} />
      </div>
    </div>
  );
}
