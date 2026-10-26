"use client";

import { useEffect, useState, useRef, use } from "react";
import {
  Room,
  RoomEvent,
  RemoteTrack,
  Track,
} from "livekit-client";
import { PhoneOff, Mic, MicOff, Radio, Loader2, PhoneCall } from "lucide-react";
import { useSearchParams } from "next/navigation";

export default function ClientCallPage({
  params,
}: {
  params: Promise<{ roomName: string }>;
}) {
  const resolvedParams = use(params);
  const roomName = resolvedParams.roomName;

  const searchParams = useSearchParams();
  const guestName = searchParams.get("name") || "Client Guest";

  const [connecting, setConnecting] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  const roomRef = useRef<Room | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioElementsRef = useRef<HTMLAudioElement[]>([]);

  const startJoin = async () => {
    setConnecting(true);
    setError(null);

    try {
      const res = await fetch("/api/calling/token/public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomName,
          participantName: guestName,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to join audio room");
      }

      const room = new Room({
        audioCaptureDefaults: {
          autoGainControl: true,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      roomRef.current = room;

      room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
        if (track.kind === Track.Kind.Audio) {
          const el = track.attach();
          audioElementsRef.current.push(el);
        }
      });

      await room.connect(data.url, data.token);
      await room.localParticipant.setMicrophoneEnabled(true);

      setConnecting(false);
      setConnected(true);

      timerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Failed to connect audio";
      setError(msg);
      setConnecting(false);
    }
  };

  const handleLeave = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (roomRef.current) {
      try {
        roomRef.current.localParticipant.audioTrackPublications.forEach((pub) => {
          if (pub.track) {
            pub.track.stop();
            if (pub.track.mediaStreamTrack) {
              pub.track.mediaStreamTrack.stop();
            }
          }
        });
        roomRef.current.localParticipant.setMicrophoneEnabled(false);
      } catch {}
      roomRef.current.disconnect(true);
      roomRef.current = null;
    }
    audioElementsRef.current.forEach((el) => {
      el.pause();
      el.srcObject = null;
      el.remove();
    });
    audioElementsRef.current = [];
    setConnected(false);
  };

  const toggleMute = async () => {
    if (roomRef.current) {
      const nextMuted = !isMuted;
      await roomRef.current.localParticipant.setMicrophoneEnabled(!nextMuted);
      setIsMuted(nextMuted);
    }
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  useEffect(() => {
    return () => {
      handleLeave();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F6F2] flex items-center justify-center p-4 antialiased font-sans">
      <div className="w-full max-w-sm bg-white border border-[#E7E5DE] rounded-xl p-6 shadow-xl text-center space-y-4">
        <div className="text-center">
          <h1 className="text-xl font-semibold tracking-tight text-[#111210]">EstateCore Call</h1>
          <p className="text-xs text-[#63655D] mt-0.5">High-Fidelity Audio Calling Session</p>
        </div>

        <div className="p-4 bg-[#FAF9F5] border border-[#E7E5DE] rounded-lg">
          <div className="text-xs font-semibold text-[#111210]">{guestName}</div>
          <div className="text-[11px] text-[#63655D] font-mono mt-0.5">Room: {roomName}</div>
        </div>

        {error && (
          <div className="p-3 bg-[#FBF1F0] border border-[#EFC5C2] text-[#A5423B] rounded text-xs">
            {error}
          </div>
        )}

        {!connected && !connecting && (
          <button
            type="button"
            onClick={startJoin}
            className="w-full py-2.5 px-4 rounded-lg bg-[#405B48] hover:bg-[#344A3A] text-white text-xs font-medium flex items-center justify-center gap-2 cursor-pointer shadow"
          >
            <PhoneCall className="w-4 h-4" />
            <span>Join Internet Call</span>
          </button>
        )}

        {connecting && (
          <div className="py-4 text-xs text-[#986C2D] flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Connecting to agent...</span>
          </div>
        )}

        {connected && (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-2 text-xs font-mono font-medium text-emerald-700 bg-[#EDF2EC] py-1.5 px-3 rounded-full border border-[#D0DEC4]">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>Call Live: {formatTimer(callDuration)}</span>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={toggleMute}
                className={`p-3 rounded-full border transition cursor-pointer ${
                  isMuted ? "bg-red-50 text-red-600 border-red-200" : "bg-[#FAF9F5] text-[#111210] border-[#E7E5DE]"
                }`}
              >
                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={handleLeave}
                className="px-5 py-3 rounded-full bg-[#A5423B] text-white text-xs font-medium flex items-center gap-2 cursor-pointer shadow"
              >
                <PhoneOff className="w-4 h-4" />
                <span>Leave Call</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
