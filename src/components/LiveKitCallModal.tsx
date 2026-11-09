"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import {
  Room,
  RoomEvent,
  RemoteParticipant,
  RemoteTrack,
  Track,
} from "livekit-client";
import {
  PhoneOff,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Radio,
  Copy,
  Check,
  PhoneCall,
  Loader2,
  Activity,
  X,
} from "lucide-react";

interface LiveKitCallModalProps {
  leadId: string;
  leadName: string;
  leadPhone: string;
  agentName: string;
  isOpen: boolean;
  onClose: () => void;
  onCallEnded?: (durationSeconds: number) => void;
}

export function LiveKitCallModal({
  leadId,
  leadName,
  leadPhone,
  agentName,
  isOpen,
  onClose,
  onCallEnded,
}: LiveKitCallModalProps) {
  const [connecting, setConnecting] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [remoteParticipants, setRemoteParticipants] = useState<string[]>([]);
  const [copiedLink, setCopiedLink] = useState(false);

  const roomRef = useRef<Room | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioElementsRef = useRef<HTMLAudioElement[]>([]);
  const durationRef = useRef(0);
  const hasConnectedRef = useRef(false);

  // Keep ref in sync for safe unmount/disconnect callbacks
  durationRef.current = callDuration;
  hasConnectedRef.current = connected;

  // Storing stable callbacks in refs so effects and disconnect handlers don't thrash
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const onCallEndedRef = useRef(onCallEnded);
  onCallEndedRef.current = onCallEnded;

  // Unique Room name for this lead calling session
  const roomName = `call_${leadId.slice(0, 8)}_${leadPhone.replace(/\D/g, "")}`;
  
  // Public join URL so client or customer can join from browser on any device
  const clientInviteUrl = typeof window !== "undefined" 
    ? `${window.location.origin}/call/${roomName}?name=${encodeURIComponent(leadName)}` 
    : "";

  const stopAllLocalTracks = useCallback(() => {
    if (roomRef.current) {
      try {
        const localTracks = roomRef.current.localParticipant.audioTrackPublications;
        localTracks.forEach((pub) => {
          if (pub.track) {
            pub.track.stop();
            if (pub.track.mediaStreamTrack) {
              pub.track.mediaStreamTrack.stop();
            }
          }
        });
      } catch (e) {
        console.warn("Error stopping local audio tracks:", e);
      }
    }
  }, []);

  const handleDisconnect = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    stopAllLocalTracks();

    if (roomRef.current) {
      try {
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

    if (hasConnectedRef.current && onCallEndedRef.current && durationRef.current > 0) {
      onCallEndedRef.current(durationRef.current);
    }

    setConnected(false);
    setConnecting(false);
    onCloseRef.current();
  }, [stopAllLocalTracks]);

  const startCall = useCallback(async () => {
    setError(null);
    setConnecting(true);
    setCallDuration(0);

    try {
      // 1. Get LiveKit Access Token
      const tokenRes = await fetch("/api/calling/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomName,
          participantName: `${agentName} (EstateCore Agent)`,
        }),
      });

      const tokenData = await tokenRes.json();
      if (!tokenRes.ok) {
        throw new Error(tokenData.error || "Failed to initiate call token");
      }

      // 2. Initialize LiveKit Room
      const room = new Room({
        adaptiveStream: true,
        dynacast: true,
        audioCaptureDefaults: {
          autoGainControl: true,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      roomRef.current = room;

      // Handle Remote audio attach
      room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
        if (track.kind === Track.Kind.Audio) {
          const el = track.attach();
          audioElementsRef.current.push(el);
        }
      });

      room.on(RoomEvent.ParticipantConnected, (p: RemoteParticipant) => {
        setRemoteParticipants((prev) => Array.from(new Set([...prev, p.name || p.identity])));
      });

      room.on(RoomEvent.ParticipantDisconnected, (p: RemoteParticipant) => {
        setRemoteParticipants((prev) => prev.filter((id) => id !== (p.name || p.identity)));
      });

      // When the server closes room or connection drops unexpectedly, don't abruptly close popup;
      // inform the user rather than instantly unmounting.
      room.on(RoomEvent.Disconnected, () => {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setConnected(false);
        setConnecting(false);
      });

      // 3. Connect to WebRTC Server
      await room.connect(tokenData.url, tokenData.token);
      await room.localParticipant.setMicrophoneEnabled(true);

      setConnecting(false);
      setConnected(true);

      // Start duration counter
      timerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } catch (err: unknown) {
      console.error("Internet Call connection error:", err);
      const msg = err instanceof Error ? err.message : "Failed to connect Internet Call";
      setError(msg);
      setConnecting(false);
      setConnected(false);
    }
  }, [roomName, agentName]);

  const toggleMute = async () => {
    if (roomRef.current) {
      const nextMuted = !isMuted;
      await roomRef.current.localParticipant.setMicrophoneEnabled(!nextMuted);
      setIsMuted(nextMuted);
    }
  };

  const toggleSpeaker = () => {
    const nextSpeaker = !isSpeakerMuted;
    setIsSpeakerMuted(nextSpeaker);
    audioElementsRef.current.forEach((el) => {
      el.muted = nextSpeaker;
    });
  };

  const copyInviteLink = () => {
    if (clientInviteUrl) {
      navigator.clipboard.writeText(clientInviteUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Only run call setup once on mount when isOpen is true
  useEffect(() => {
    if (isOpen) {
      let isCancelled = false;
      const initiate = async () => {
        if (!isCancelled) {
          await startCall();
        }
      };
      initiate();

      return () => {
        isCancelled = true;
        stopAllLocalTracks();
        if (roomRef.current) {
          try {
            roomRef.current.localParticipant.setMicrophoneEnabled(false);
          } catch {}
          roomRef.current.disconnect(true);
          roomRef.current = null;
        }
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleDisconnect();
        }
      }}
    >
      <div className="w-full max-w-md bg-white border border-[#E7E5DE] rounded-xl depth-card overflow-hidden shadow-2xl">
        {/* Header Strip with Internet Call Indicator and Close Button */}
        <div className="px-5 py-3.5 bg-gradient-to-b from-white to-[#FAF9F5] border-b border-[#E7E5DE] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${connected ? "bg-emerald-400" : "bg-amber-400"}`}></span>
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${connected ? "bg-emerald-500" : "bg-amber-500"}`}></span>
            </span>
            <span className="text-xs font-semibold text-[#111210]">Internet Call</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-[#405B48] font-mono bg-[#EDF2EC] px-2 py-0.5 rounded border border-[#D0DEC4]">
              HD Audio
            </span>
            <button
              type="button"
              onClick={handleDisconnect}
              className="p-1 text-[#63655D] hover:text-[#111210] hover:bg-[#FAF9F5] rounded transition cursor-pointer"
              title="Close Call Window"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Call Canvas */}
        <div className="p-6 text-center space-y-4">
          {/* Avatar and Ringing/Live wave */}
          <div className="relative inline-block mx-auto">
            <div
              className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto transition-all duration-300 ${
                connected
                  ? "bg-[#EDF2EC] text-[#2C4233] border-2 border-[#405B48] shadow-[0_0_20px_rgba(64,91,72,0.25)]"
                  : "bg-[#FAF9F5] text-[#4B4D46] border border-[#E7E5DE]"
              }`}
            >
              <PhoneCall className={`w-8 h-8 ${connecting ? "animate-pulse" : ""}`} />
            </div>
            {connected && (
              <span className="absolute bottom-0 right-0 p-1 bg-emerald-500 text-white rounded-full text-[10px] shadow">
                <Radio className="w-3.5 h-3.5" />
              </span>
            )}
          </div>

          <div>
            <h3 className="text-base font-semibold text-[#111210]">{leadName}</h3>
            <p className="text-xs text-[#63655D] mt-0.5">{leadPhone}</p>
            {connected ? (
              <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF9F5] border border-[#E7E5DE] text-xs font-mono font-medium text-[#111210]">
                <Activity className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
                <span>{formatTimer(callDuration)}</span>
              </div>
            ) : connecting ? (
              <div className="mt-2 text-xs text-[#986C2D] font-medium flex items-center justify-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Connecting Internet Call...</span>
              </div>
            ) : null}
          </div>

          {error && (
            <div className="p-3 bg-[#FBF1F0] border border-[#EFC5C2] text-[#A5423B] rounded text-xs text-left">
              <strong>Connection Error:</strong> {error}
            </div>
          )}

          {/* Connected Participants status */}
          {connected && (
            <div className="p-3 bg-[#FAF9F5] border border-[#E7E5DE] rounded-lg text-xs space-y-2 text-left">
              <div className="flex items-center justify-between text-[11px] text-[#4B4D46]">
                <span>Room: <strong className="font-mono text-[#111210]">{roomName}</strong></span>
                <span>Active: <strong>{remoteParticipants.length + 1} participant(s)</strong></span>
              </div>

              {remoteParticipants.length === 0 ? (
                <div className="text-[11px] text-[#986C2D] bg-[#FDF6E2] p-2 rounded border border-[#E8D9BD] flex items-center justify-between">
                  <span>Waiting for client/contact to connect audio...</span>
                </div>
              ) : (
                <div className="text-[11px] text-[#2C4233] bg-[#EDF2EC] p-2 rounded border border-[#D0DEC4] flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Audio connected with <strong>{remoteParticipants.join(", ")}</strong></span>
                </div>
              )}

              {/* Shareable Client Browser Join Link */}
              <div className="pt-2 border-t border-[#E7E5DE] flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={clientInviteUrl}
                  className="flex-1 bg-white border border-[#E7E5DE] rounded px-2 py-1 text-[10px] text-[#4B4D46] font-mono select-all"
                />
                <button
                  type="button"
                  onClick={copyInviteLink}
                  className="px-2.5 py-1 text-[11px] font-medium text-[#2C4233] bg-white border border-[#D0DEC4] rounded hover:bg-[#EDF2EC] transition flex items-center gap-1 cursor-pointer"
                  title="Copy client web audio link"
                >
                  {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedLink ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Live Call Control Dock */}
        <div className="p-4 bg-gradient-to-b from-[#FAF9F5] to-[#F5F3ED] border-t border-[#E7E5DE] flex items-center justify-center gap-3">
          {/* Mute Mic */}
          <button
            type="button"
            onClick={toggleMute}
            disabled={!connected}
            className={`p-3 rounded-full border transition cursor-pointer ${
              isMuted
                ? "bg-[#FBF1F0] border-[#EFC5C2] text-[#A5423B]"
                : "bg-white border-[#E7E5DE] text-[#4B4D46] hover:text-[#111210]"
            } ${!connected ? "opacity-50 cursor-not-allowed" : ""}`}
            title={isMuted ? "Unmute Microphone" : "Mute Microphone"}
          >
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          {/* End Call Button */}
          <button
            type="button"
            onClick={handleDisconnect}
            className="px-5 py-3 rounded-full bg-[#A5423B] hover:bg-[#8e352f] text-white font-medium text-xs flex items-center gap-2 shadow-md transition active:scale-95 cursor-pointer"
          >
            <PhoneOff className="w-4 h-4" />
            <span>End Call</span>
          </button>

          {/* Speaker Mute */}
          <button
            type="button"
            onClick={toggleSpeaker}
            disabled={!connected}
            className={`p-3 rounded-full border transition cursor-pointer ${
              isSpeakerMuted
                ? "bg-[#FBF1F0] border-[#EFC5C2] text-[#A5423B]"
                : "bg-white border-[#E7E5DE] text-[#4B4D46] hover:text-[#111210]"
            } ${!connected ? "opacity-50 cursor-not-allowed" : ""}`}
            title={isSpeakerMuted ? "Unmute Speaker" : "Mute Speaker"}
          >
            {isSpeakerMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
