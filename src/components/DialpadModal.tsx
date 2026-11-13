"use client";

import React, { useState } from "react";
import {
  PhoneCall,
  Delete,
  X,
  UserPlus,
  Clock,
  Sparkles,
  PhoneForwarded,
  Radio,
  Smartphone,
  CheckCircle2,
} from "lucide-react";

export type CallMode = "NORMAL_SIM" | "INTERNET_LIVEKIT";

interface DialpadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartCall: (callInfo: { name: string; phone: string; mode: CallMode }) => void;
}

const DIALPAD_KEYS = [
  { digit: "1", sub: "" },
  { digit: "2", sub: "ABC" },
  { digit: "3", sub: "DEF" },
  { digit: "4", sub: "GHI" },
  { digit: "5", sub: "JKL" },
  { digit: "6", sub: "MNO" },
  { digit: "7", sub: "PQRS" },
  { digit: "8", sub: "TUV" },
  { digit: "9", sub: "WXYZ" },
  { digit: "*", sub: "" },
  { digit: "0", sub: "+" },
  { digit: "#", sub: "" },
];

export function DialpadModal({ isOpen, onClose, onStartCall }: DialpadModalProps) {
  const [callMode, setCallMode] = useState<CallMode>("INTERNET_LIVEKIT");
  const [countryCode, setCountryCode] = useState("+91");
  const [phone, setPhone] = useState("");
  const [contactName, setContactName] = useState("");

  if (!isOpen) return null;

  const handleKeyPress = (digit: string) => {
    setPhone((prev) => prev + digit);
  };

  const handleBackspace = () => {
    setPhone((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setPhone("");
  };

  const handleCall = () => {
    const rawNumber = phone.trim();
    if (!rawNumber) return;

    let formattedNumber = rawNumber;
    const digitsOnly = rawNumber.replace(/\D/g, "");

    if (rawNumber.startsWith("+")) {
      formattedNumber = rawNumber;
    } else if (digitsOnly.length === 10 && countryCode) {
      formattedNumber = `${countryCode}${digitsOnly}`;
    } else if (digitsOnly.length === 12 && digitsOnly.startsWith("91")) {
      formattedNumber = `+${digitsOnly}`;
    } else if (countryCode && !rawNumber.startsWith(countryCode)) {
      formattedNumber = `${countryCode}${digitsOnly}`;
    }

    onStartCall({
      name: contactName.trim() || `Customer (${formattedNumber})`,
      phone: formattedNumber,
      mode: callMode,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-xs overflow-hidden flex flex-col text-white">
        {/* Top Header */}
        <div className="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <PhoneForwarded className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">CRM Dialpad</h3>
              <p className="text-[10px] text-slate-400">Dial from dashboard</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Selector Tab (Internet Call with Recording vs Normal SIM Call) */}
        <div className="p-2.5 bg-slate-950/70 border-b border-slate-800/80">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setCallMode("INTERNET_LIVEKIT")}
              className={`py-1.5 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                callMode === "INTERNET_LIVEKIT"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Internet (REC)</span>
            </button>

            <button
              type="button"
              onClick={() => setCallMode("NORMAL_SIM")}
              className={`py-1.5 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                callMode === "NORMAL_SIM"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Normal SIM</span>
            </button>
          </div>
        </div>

        {/* Input Screen */}
        <div className="p-4 bg-slate-950/40 flex flex-col items-center">
          {/* Optional Name */}
          <input
            type="text"
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Contact Name (Optional)"
            className="w-full text-center text-xs text-slate-300 placeholder-slate-600 bg-transparent border-b border-slate-800/80 pb-1 mb-2 focus:outline-none focus:border-emerald-500"
          />

          {/* Number Display with Country Code Selector */}
          <div className="w-full flex items-center justify-between gap-1.5 min-h-[44px]">
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="bg-slate-800 text-xs font-bold text-slate-300 rounded-lg px-2 py-1.5 border border-slate-700 focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="+91">🇮🇳 +91</option>
              <option value="+1">🇺🇸 +1</option>
              <option value="+44">🇬🇧 +44</option>
              <option value="+971">🇦🇪 +971</option>
              <option value="">None</option>
            </select>

            <div className="relative flex-1 flex items-center">
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98190 77889"
                className="w-full text-center text-xl font-black tracking-wider text-emerald-400 bg-transparent focus:outline-none placeholder-slate-700 font-mono"
              />
              {phone && (
                <button
                  type="button"
                  onClick={handleBackspace}
                  className="p-1 text-slate-400 hover:text-white transition"
                  title="Backspace"
                >
                  <Delete className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Dialpad Matrix */}
        <div className="p-4 grid grid-cols-3 gap-2.5 bg-slate-900">
          {DIALPAD_KEYS.map((key) => (
            <button
              key={key.digit}
              type="button"
              onClick={() => handleKeyPress(key.digit)}
              className="h-14 rounded-2xl bg-slate-800/70 hover:bg-slate-750 active:bg-slate-700 border border-slate-750 flex flex-col items-center justify-center transition shadow-2xs hover:border-slate-600 active:scale-95 cursor-pointer"
            >
              <span className="text-xl font-bold text-slate-100 font-sans leading-tight">
                {key.digit}
              </span>
              {key.sub && (
                <span className="text-[9px] font-semibold text-slate-500 tracking-widest uppercase">
                  {key.sub}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Call Action Bar */}
        <div className="px-5 py-4 bg-slate-950/60 border-t border-slate-800/80 flex items-center justify-between">
          <button
            type="button"
            onClick={handleClear}
            disabled={!phone}
            className="text-xs text-slate-500 hover:text-slate-300 font-medium transition disabled:opacity-20 cursor-pointer"
          >
            Clear
          </button>

          {/* Large Call Button */}
          <button
            type="button"
            onClick={handleCall}
            disabled={!phone.trim()}
            className={`w-14 h-14 rounded-full text-white flex items-center justify-center shadow-lg transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
              callMode === "INTERNET_LIVEKIT"
                ? "bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 shadow-emerald-950/40"
                : "bg-blue-600 hover:bg-blue-500 active:bg-blue-700 shadow-blue-950/40"
            }`}
            title="Place Call"
          >
            <PhoneCall className="w-6 h-6" />
          </button>

          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
              callMode === "INTERNET_LIVEKIT"
                ? "text-emerald-400 bg-emerald-950/60 border-emerald-800/40"
                : "text-blue-400 bg-blue-950/60 border-blue-800/40"
            }`}
          >
            {callMode === "INTERNET_LIVEKIT" ? "HD + REC" : "SIM / PC"}
          </span>
        </div>
      </div>
    </div>
  );
}
