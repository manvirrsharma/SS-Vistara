import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ChatWorkspaceClient from "./ChatWorkspaceClient";

export const metadata = {
  title: "Team Chat | EstateCore",
  description: "Real-time communication and direct messaging between staff & team members",
};

export default async function ChatPage() {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    redirect("/login");
  }

  // Fetch initial rooms
  const rooms = await prisma.chatRoom.findMany({
    where: {
      participants: {
        some: {
          userId: currentUser.id,
        },
      },
    },
    include: {
      participants: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              status: true,
            },
          },
        },
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          sender: {
            select: { id: true, name: true },
          },
        },
      },
    },
    orderBy: { lastMessageAt: "desc" },
  });

  const formattedRooms = rooms.map((r) => {
    const myParticipant = r.participants.find((p) => p.userId === currentUser.id);
    const lastRead = myParticipant ? new Date(myParticipant.lastReadAt).getTime() : 0;
    const lastMsg = r.messages[0];
    const hasUnread = lastMsg ? new Date(lastMsg.createdAt).getTime() > lastRead && lastMsg.senderId !== currentUser.id : false;

    const otherParticipant = r.participants.find((p) => p.userId !== currentUser.id);
    const displayTitle = r.type === "GROUP" ? r.name || "Group Chat" : otherParticipant?.user.name || "Colleague";
    const displayRole = r.type === "GROUP" ? "Team Group" : otherParticipant?.user.role || "STAFF";

    return {
      id: r.id,
      type: r.type,
      name: r.name,
      description: r.description,
      displayTitle,
      displayRole,
      lastMessageAt: r.lastMessageAt.toISOString(),
      hasUnread,
      lastMessage: lastMsg
        ? {
            id: lastMsg.id,
            content: lastMsg.content,
            createdAt: lastMsg.createdAt.toISOString(),
            senderId: lastMsg.senderId,
            senderName: lastMsg.sender.name,
            fileUrl: lastMsg.fileUrl,
          }
        : null,
      participants: r.participants.map((p) => ({
        userId: p.userId,
        name: p.user.name,
        email: p.user.email,
        role: p.user.role,
        status: p.user.status,
        joinedAt: p.joinedAt.toISOString(),
        lastReadAt: p.lastReadAt.toISOString(),
      })),
    };
  });

  // Fetch available team members
  const teamUsers = await prisma.user.findMany({
    where: {
      status: "ACTIVE",
      id: { not: currentUser.id },
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      phone: true,
      employeeProfile: {
        select: {
          designation: true,
          department: true,
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const formattedUsers = teamUsers.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    phone: u.phone,
    designation: u.employeeProfile?.designation || u.role,
    department: u.employeeProfile?.department || "General",
  }));

  return (
    <ChatWorkspaceClient
      currentUser={{
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        role: currentUser.role,
      }}
      initialRooms={formattedRooms}
      teamUsers={formattedUsers}
    />
  );
}
