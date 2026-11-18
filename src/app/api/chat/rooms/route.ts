import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/chat/rooms - list conversations for current user
export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rooms = await prisma.chatRoom.findMany({
      where: {
        participants: {
          some: {
            userId: session.userId,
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

    // Compute unread count for current user
    const formatted = rooms.map((r) => {
      const myParticipant = r.participants.find((p) => p.userId === session.userId);
      const lastRead = myParticipant ? new Date(myParticipant.lastReadAt).getTime() : 0;
      const lastMsg = r.messages[0];
      const hasUnread = lastMsg ? new Date(lastMsg.createdAt).getTime() > lastRead && lastMsg.senderId !== session.userId : false;

      // For direct chats, get other user
      const otherParticipant = r.participants.find((p) => p.userId !== session.userId);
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

    return NextResponse.json({ rooms: formatted });
  } catch (error: any) {
    console.error("GET /api/chat/rooms error:", error);
    return NextResponse.json({ error: error.message || "Failed to load chats" }, { status: 500 });
  }
}

// POST /api/chat/rooms - Create direct or group chat
export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { targetUserId, type, name, description, participantIds } = body;

    // Direct chat
    if (type === "DIRECT" || (!type && targetUserId)) {
      if (!targetUserId) {
        return NextResponse.json({ error: "Target user is required for direct chat" }, { status: 400 });
      }

      if (targetUserId === session.userId) {
        return NextResponse.json({ error: "Cannot start a chat with yourself" }, { status: 400 });
      }

      // Check if direct room already exists between these two users
      const existing = await prisma.chatRoom.findFirst({
        where: {
          type: "DIRECT",
          AND: [
            { participants: { some: { userId: session.userId } } },
            { participants: { some: { userId: targetUserId } } },
          ],
        },
        include: {
          participants: {
            include: { user: { select: { id: true, name: true, email: true, role: true } } },
          },
        },
      });

      if (existing) {
        return NextResponse.json({ room: existing, isExisting: true });
      }

      // Create new direct room
      const newRoom = await prisma.chatRoom.create({
        data: {
          type: "DIRECT",
          createdById: session.userId,
          participants: {
            create: [
              { userId: session.userId },
              { userId: targetUserId },
            ],
          },
        },
        include: {
          participants: {
            include: { user: { select: { id: true, name: true, email: true, role: true } } },
          },
        },
      });

      return NextResponse.json({ room: newRoom, isExisting: false });
    }

    // Group chat
    if (type === "GROUP") {
      if (!name || !name.trim()) {
        return NextResponse.json({ error: "Group name is required" }, { status: 400 });
      }

      const rawIds = Array.isArray(participantIds) ? participantIds : [];
      const userIds = Array.from(new Set([session.userId, ...rawIds]));

      const newGroup = await prisma.chatRoom.create({
        data: {
          type: "GROUP",
          name: name.trim(),
          description: description?.trim() || null,
          createdById: session.userId,
          participants: {
            create: userIds.map((uid) => ({ userId: uid })),
          },
        },
        include: {
          participants: {
            include: { user: { select: { id: true, name: true, email: true, role: true } } },
          },
        },
      });

      return NextResponse.json({ room: newGroup, isExisting: false });
    }

    return NextResponse.json({ error: "Invalid chat type" }, { status: 400 });
  } catch (error: any) {
    console.error("POST /api/chat/rooms error:", error);
    return NextResponse.json({ error: error.message || "Failed to create chat" }, { status: 500 });
  }
}
