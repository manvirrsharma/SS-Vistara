import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AddEmployeeClient } from "./AddEmployeeClient";

export default async function AddStaffPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (user.role !== "OWNER") {
    redirect("/dashboard");
  }

  return <AddEmployeeClient />;
}
