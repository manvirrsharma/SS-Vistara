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
  Disc,
  Download,
  CheckCircle2,
} from "lucide-react";

interface LiveKitCallModalProps {
  leadId: string;
  leadName: string;
  leadPhone: string;
  agentName: string;
  isOpen: boolean;
  onClose: () => void;
  onCallEnded?: (durationSeconds: number, recordingUrl?: string) => void;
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

  // In-dashboard Call Audio Recording State
  const [recordingSaved, setRecordingSaved] = useState(false);
  const [savedRecordingUrl, setSavedRecordingUrl] = useState<string | null>(null);

  // WhatsApp post-call automated state
  const [autoSendWhatsApp, setAutoSendWhatsApp] = useState(true);
  const [whatsAppDispatched, setWhatsAppDispatched] = useState(false);

  const roomRef = useRef<Room | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioElementsRef = useRef<HTMLAudioElement[]>([]);
  const durationRef = useRef(0);
  const hasConnectedRef = useRef(false);

  // Audio Recording Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mixedDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);

  durationRef.current = callDuration;
  hasConnectedRef.current = connected;

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const onCallEndedRef = useRef(onCallEnded);
  onCallEndedRef.current = onCallEnded;

  const roomName = `call_${(leadId || "direct").slice(0, 8)}_${leadPhone.replace(/\D/g, "")}`;
  
  const clientInviteUrl = typeof window !== "undefined" 
    ? `${window.location.origin}/call/${roomName}?name=${encodeURIComponent(leadName)}` 
    : "";

  // Initialize Web Audio mixer to capture agent mic + remote audio
  const setupAudioRecording = useCallback((localStream?: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;
      const mixedDest = audioCtx.createMediaStreamDestination();
      mixedDestRef.current = mixedDest;

      // Add local microphone if present
      if (localStream) {
        const localSource = audioCtx.createMediaStreamSource(localStream);
        localSource.connect(mixedDest);
      }

      const recorder = new MediaRecorder(mixedDest.stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        if (audioChunksRef.current.length === 0) return;
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        
        try {
          const formData = new FormData();
          formData.append("audio", audioBlob, "recording.webm");
          formData.append("leadId", leadId || "");
          formData.append("customerName", leadName || "");
          formData.append("duration", String(durationRef.current));
          formData.append("mode", "INTERNET");

          const res = await fetch("/api/calling/recordings", {
            method: "POST",
            body: formData,
          });

          if (res.ok) {
            const data = await res.json();
            setSavedRecordingUrl(data.recordingUrl);
            setRecordingSaved(true);
            if (onCallEndedRef.current) {
              onCallEndedRef.current(durationRef.current, data.recordingUrl);
            }
          }
        } catch (uploadErr) {
          console.warn("Failed to auto-upload call recording:", uploadErr);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(1000); // 1-second chunks
    } catch (recErr) {
      console.warn("Could not start audio recorder:", recErr);
    }
  }, [leadId, leadName]);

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

    // Stop MediaRecorder and trigger upload
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {
        console.warn("Error stopping recorder:", e);
      }
    }

    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      try {
        audioContextRef.current.close();
      } catch {}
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

    if (hasConnectedRef.current && onCallEndedRef.current && durationRef.current > 0 && !savedRecordingUrl) {
      onCallEndedRef.current(durationRef.current);
    }

    // Auto-send WhatsApp Follow-up message on call end
    if (autoSendWhatsApp && leadPhone) {
      fetch("/api/communication/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: leadPhone,
          recipientName: leadName,
          leadId,
          message: `नमस्कार ${leadName || "ग्राहक"} जी,\n\nEstateCore वरील व्हॉइस कॉल द्वारे संपर्क केल्याबद्दल धन्यवाद. आपल्याशी ठरल्यानुसार प्रोजेक्ट ब्रोशर व अधिक माहिती खालील लिंक वर उपलब्ध आहे:\n${window.location.origin}\n\nधन्यवाद,\n${agentName || "EstateCore Team"}`,
        }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.waLink && !data.automatedDispatch) {
            window.open(data.waLink, "_blank");
          }
        })
        .catch((e) => console.warn("LiveKit auto WhatsApp error:", e));
    }

    setConnected(false);
    setConnecting(false);
    onCloseRef.current();
  }, [stopAllLocalTracks, savedRecordingUrl]);

  const startCall = useCallback(async () => {
    setError(null);
    setConnecting(true);
    setCallDuration(0);
    setRecordingSaved(false);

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

      // Handle remote audio stream connection
      room.on(
        RoomEvent.TrackSubscribed,
        (track: RemoteTrack, publication, participant: RemoteParticipant) => {
          if (track.kind === Track.Kind.Audio) {
            const el = track.attach();
            el.autoplay = true;
            audioElementsRef.current.push(el);

            // Connect remote audio stream to mixer for two-way recording
            if (audioContextRef.current && mixedDestRef.current && (track as any).mediaStreamTrack) {
              try {
                const stream = new MediaStream([(track as any).mediaStreamTrack]);
                const remoteSource = audioContextRef.current.createMediaStreamSource(stream);
                remoteSource.connect(mixedDestRef.current);
              } catch (mixErr) {
                console.warn("Could not mix remote track:", mixErr);
              }
            }

            setRemoteParticipants((prev) =>
              prev.includes(participant.identity) ? prev : [...prev, participant.identity]
            );
          }
        }
      );

      room.on(
        RoomEvent.TrackUnsubscribed,
        (track: RemoteTrack, publication, participant: RemoteParticipant) => {
          track.detach();
          setRemoteParticipants((prev) => prev.filter((p) => p !== participant.identity));
        }
      );

      room.on(RoomEvent.ParticipantConnected, (p) => {
        setRemoteParticipants((prev) => (prev.includes(p.identity) ? prev : [...prev, p.identity]));
      });

      room.on(RoomEvent.ParticipantDisconnected, (p) => {
        setRemoteParticipants((prev) => prev.filter((id) => id !== p.identity));
      });

      room.on(RoomEvent.Disconnected, () => {
        handleDisconnect();
      });

      // 3. Connect to the LiveKit Cloud room
      await room.connect(tokenData.url, tokenData.token);

      // 4. Enable Local Microphone Audio
      await room.localParticipant.setMicrophoneEnabled(true);

      // Start Recording Local Mic
      try {
        const localPub = room.localParticipant.audioTrackPublications.values().next().value;
        const localTrack = localPub?.track?.mediaStreamTrack;
        if (localTrack) {
          const micStream = new MediaStream([localTrack]);
          setupAudioRecording(micStream);
        } else {
          setupAudioRecording();
        }
      } catch {
        setupAudioRecording();
      }

      setConnected(true);
      setConnecting(false);

      // 5. Start Call Duration Timer
      timerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } catch (err: unknown) {
      console.error("Call connection failure:", err);
      const msg = err instanceof Error ? err.message : "Unable to establish voice call";
      setError(msg);
      setConnecting(false);
      setConnected(false);
    }
  }, [roomName, agentName, handleDisconnect, setupAudioRecording]);

  useEffect(() => {
    if (isOpen) {
      startCall();
    } else {
      handleDisconnect();
    }
    return () => {
      handleDisconnect();
    };
  }, [isOpen, startCall, handleDisconnect]);

  const toggleMute = () => {
    if (roomRef.current) {
      const nextMute = !isMuted;
      roomRef.current.localParticipant.setMicrophoneEnabled(!nextMute);
      setIsMuted(nextMute);
    }
  };

  const toggleSpeaker = () => {
    const nextSpeakerMute = !isSpeakerMuted;
    audioElementsRef.current.forEach((el) => {
      el.muted = nextSpeakerMute;
    });
    setIsSpeakerMuted(nextSpeakerMute);
  };

  const copyClientLink = () => {
    if (clientInviteUrl) {
      navigator.clipboard.writeText(clientInviteUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-[#E7E5DE] w-full max-w-md overflow-hidden flex flex-col text-[#111210]">
        {/* Header Bar */}
        <div className="px-5 py-4 border-b border-[#E7E5DE] flex items-center justify-between bg-gradient-to-r from-slate-900 to-slate-800 text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Radio className={`w-4 h-4 ${connected ? "animate-pulse" : ""}`} />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-bold text-sm tracking-tight text-white">In-Dashboard HD Voice Call</h3>
                <span className="bg-emerald-500/30 text-emerald-300 text-[9px] font-extrabold px-1.5 py-0.2 rounded border border-emerald-400/30 uppercase">
                  LiveKit
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                {connected ? "Active two-way audio stream" : connecting ? "Connecting to audio room..." : "Disconnected"}
              </p>
            </div>
          </div>
          <button
            onClick={handleDisconnect}
            className="w-7 h-7 rounded-full bg-slate-700/60 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Call Status / Customer Card */}
        <div className="p-5 flex flex-col items-center justify-center text-center space-y-3 bg-[#FAF9F5]">
          <div className="relative">
            <div
              className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 ${
                connected
                  ? "bg-emerald-100 text-emerald-700 ring-4 ring-emerald-300/40"
                  : connecting
                  ? "bg-amber-100 text-amber-700 animate-pulse ring-4 ring-amber-300/40"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {connecting ? (
                <Loader2 className="w-8 h-8 animate-spin" />
              ) : (
                <PhoneCall className={`w-8 h-8 ${connecting ? "animate-pulse" : ""}`} />
              )}
            </div>

            {/* In-Call Recording Badge */}
            {connected && (
              <div className="absolute -bottom-1 -right-1 bg-rose-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full flex items-center gap-1 shadow-md border-2 border-white animate-pulse">
                <Disc className="w-3 h-3" />
                <span>REC</span>
              </div>
            )}
          </div>

          <div>
            <h4 className="font-extrabold text-base text-[#111210]">{leadName}</h4>
            <p className="text-xs text-[#63655D] font-mono mt-0.5">{leadPhone}</p>
          </div>

          {/* Call Timer Display */}
          <div className="text-xs font-mono font-bold px-3 py-1 bg-white border border-[#E7E5DE] rounded-full text-[#405B48] flex items-center gap-1.5 shadow-2xs">
            <Activity className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
            <span>Duration: {formatSeconds(callDuration)}</span>
          </div>

          {/* Recording Status Banner */}
          {connected && (
            <div className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200/80 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Full call audio is being recorded to CRM</span>
            </div>
          )}

          {error && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded p-2 text-center w-full">
              {error}
            </div>
          )}
        </div>

        {/* Participant State & Client Join Link */}
        <div className="px-5 py-3 border-t border-[#E7E5DE] space-y-2 bg-white">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#63655D] font-medium">Customer Connection:</span>
            {remoteParticipants.length > 0 ? (
              <span className="text-emerald-700 font-bold flex items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                Customer Joined & Speaking
              </span>
            ) : (
              <span className="text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                Waiting for customer to connect...
              </span>
            )}
          </div>

          {/* Client Web Audio Join Link */}
          {remoteParticipants.length === 0 && (
            <div className="pt-2">
              <label className="text-[11px] font-semibold text-[#4B4D46] block mb-1">
                Share this link on WhatsApp/SMS to connect customer audio instantly:
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={clientInviteUrl}
                  className="text-xs font-mono bg-[#FAF9F5] border border-[#E7E5DE] rounded px-2.5 py-1.5 text-[#111210] flex-1 truncate select-all focus:outline-none"
                />
                <button
                  type="button"
                  onClick={copyClientLink}
                  className="px-2.5 py-1.5 bg-[#405B48] hover:bg-[#344A3A] text-white text-xs font-medium rounded flex items-center gap-1 transition cursor-pointer shrink-0"
                  title="Copy client web audio link"
                >
                  {copiedLink ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedLink ? "Copied" : "Copy Link"}</span>
                </button>
              </div>
            </div>
          )}
          {/* Auto-WhatsApp Toggle */}
          <div className="pt-2 border-t border-[#E7E5DE]/80">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-[#2C4233] font-semibold">
              <input
                type="checkbox"
                checked={autoSendWhatsApp}
                onChange={(e) => setAutoSendWhatsApp(e.target.checked)}
                className="w-3.5 h-3.5 text-emerald-600 rounded border-[#D6E0D4] focus:ring-emerald-500"
              />
              <span>Auto-send WhatsApp Follow-up Message when call ends</span>
            </label>
          </div>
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
            className="px-6 py-3 rounded-full bg-[#A5423B] hover:bg-[#8e352f] text-white font-bold text-xs flex items-center gap-2 shadow-md transition active:scale-95 cursor-pointer"
          >
            <PhoneOff className="w-4 h-4" />
            <span>End Call & Save REC</span>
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
