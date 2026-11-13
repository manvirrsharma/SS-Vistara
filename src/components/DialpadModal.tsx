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
} from "lucide-react";

interface DialpadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartCall: (callInfo: { name: string; phone: string }) => void;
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

    // Smart format:
    // If the user already typed a '+' or starts with country code, use as is.
    // Otherwise, if 10 digits (standard Indian mobile), prepend selected country code (+91).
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
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl w-full max-w-xs overflow-hidden flex flex-col text-white">
        {/* Top Header */}
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <PhoneForwarded className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">Quick Dialpad</h3>
              <p className="text-[10px] text-slate-400">Dial new number via SIM</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Input Screen */}
        <div className="p-4 bg-slate-950/40 flex flex-col items-center">
          {/* Optional Name */}
          <input
            type="text"
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Contact Name (Optional)"
            className="w-full text-center text-xs text-slate-300 placeholder-slate-600 bg-transparent border-b border-slate-800/80 pb-1 mb-2 focus:outline-none focus:border-blue-500"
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
            className="w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white flex items-center justify-center shadow-lg shadow-emerald-900/40 transition active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            title="Place Call"
          >
            <PhoneCall className="w-6 h-6" />
          </button>

          <span className="text-[10px] text-emerald-400/80 font-bold bg-emerald-950/60 border border-emerald-800/40 px-2 py-0.5 rounded-full">
            SIM / PC
          </span>
        </div>
      </div>
    </div>
  );
}

