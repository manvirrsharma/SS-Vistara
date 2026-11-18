import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/chat/rooms/[id]/messages - Fetch messages for room & mark as read
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: roomId } = await params;

    // Verify user is in this room
    const participant = await prisma.chatParticipant.findUnique({
      where: {
        roomId_userId: {
          roomId,
          userId: session.userId,
        },
      },
    });

    if (!participant) {
      return NextResponse.json({ error: "Room not found or access denied" }, { status: 403 });
    }

    // Update lastReadAt
    await prisma.chatParticipant.update({
      where: {
        roomId_userId: {
          roomId,
          userId: session.userId,
        },
      },
      data: {
        lastReadAt: new Date(),
      },
    });

    // Fetch messages (up to 150 latest)
    const messages = await prisma.chatMessage.findMany({
      where: { roomId },
      orderBy: { createdAt: "asc" },
      take: 150,
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return NextResponse.json({
      messages: messages.map((m) => ({
        id: m.id,
        roomId: m.roomId,
        senderId: m.senderId,
        senderName: m.sender.name,
        senderRole: m.sender.role,
        content: m.content,
        fileUrl: m.fileUrl,
        fileName: m.fileName,
        fileType: m.fileType,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  } catch (error: any) {
    console.error("GET /api/chat/rooms/[id]/messages error:", error);
    return NextResponse.json({ error: error.message || "Failed to load messages" }, { status: 500 });
  }
}

// POST /api/chat/rooms/[id]/messages - Send a message to the room
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession(req);
    if (!session?.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: roomId } = await params;

    // Verify user is in this room
    const participant = await prisma.chatParticipant.findUnique({
      where: {
        roomId_userId: {
          roomId,
          userId: session.userId,
        },
      },
    });

    if (!participant) {
      return NextResponse.json({ error: "Room not found or access denied" }, { status: 403 });
    }

    const body = await req.json();
    const { content, fileUrl, fileName, fileType } = body;

    if ((!content || !content.trim()) && !fileUrl) {
      return NextResponse.json({ error: "Message cannot be empty" }, { status: 400 });
    }

    const now = new Date();

    const [message] = await prisma.$transaction([
      prisma.chatMessage.create({
        data: {
          roomId,
          senderId: session.userId,
          content: (content || "").trim(),
          fileUrl: fileUrl || null,
          fileName: fileName || null,
          fileType: fileType || null,
          createdAt: now,
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
      }),
      // Bump room lastMessageAt
      prisma.chatRoom.update({
        where: { id: roomId },
        data: { lastMessageAt: now },
      }),
      // Update sender's lastReadAt
      prisma.chatParticipant.update({
        where: {
          roomId_userId: {
            roomId,
            userId: session.userId,
          },
        },
        data: {
          lastReadAt: now,
        },
      }),
    ]);

    return NextResponse.json({
      message: {
        id: message.id,
        roomId: message.roomId,
        senderId: message.senderId,
        senderName: message.sender.name,
        senderRole: message.sender.role,
        content: message.content,
        fileUrl: message.fileUrl,
        fileName: message.fileName,
        fileType: message.fileType,
        createdAt: message.createdAt.toISOString(),
      },
    });
  } catch (error: any) {
    console.error("POST /api/chat/rooms/[id]/messages error:", error);
    return NextResponse.json({ error: error.message || "Failed to send message" }, { status: 500 });
  }
}
