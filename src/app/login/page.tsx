"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const [email, setEmail] = useState("owner@agency.com");
  const [password, setPassword] = useState("Admin@123456");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }

      router.push(callbackUrl);
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const setCredentials = (role: "owner" | "staff1" | "staff2") => {
    if (role === "owner") {
      setEmail("owner@agency.com");
      setPassword("Admin@123456");
    } else if (role === "staff1") {
      setEmail("amit.verma@agency.com");
      setPassword("Staff@123456");
    } else {
      setEmail("priya.nair@agency.com");
      setPassword("Staff@123456");
    }
  };

  return (
    <div className="depth-card border border-[#E7E5DE] rounded-xl p-6 sm:p-7">
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-[#FBF1F0] border border-[#EFC5C2] text-[#A5423B] text-xs shadow-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div>
          <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
            Work Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded-md px-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white shadow-[inset_0_1px_2px_rgba(17,18,16,0.04)] transition-all"
            placeholder="name@agency.com"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
            Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-[#FAF9F5] border border-[#E7E5DE] rounded-md px-3 py-2 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48] focus:bg-white shadow-[inset_0_1px_2px_rgba(17,18,16,0.04)] transition-all"
            placeholder="••••••••••••"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 px-3 btn-3d-primary text-white font-medium text-xs rounded-md transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center"
        >
          {loading ? (
            <span className="inline-flex items-center">
              <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> Authenticating...
            </span>
          ) : (
            "Sign In to Workspace"
          )}
        </button>
      </form>

      {/* Preset Account Selector */}
      <div className="mt-6 pt-4 border-t border-[#E7E5DE]">
        <span className="text-[11px] text-[#4B4D46] block mb-2 text-center">
          Demo Quick-Fill Credentials
        </span>
        <div className="grid grid-cols-3 gap-2 text-center">
          <button
            type="button"
            onClick={() => setCredentials("owner")}
            className="p-2 rounded-md border border-[#E7E5DE] btn-3d-secondary text-[11px] text-[#111210] font-medium cursor-pointer"
          >
            Owner
            <span className="block text-[10px] text-[#4B4D46] font-normal">Rajesh</span>
          </button>
          <button
            type="button"
            onClick={() => setCredentials("staff1")}
            className="p-2 rounded-md border border-[#E7E5DE] btn-3d-secondary text-[11px] text-[#111210] font-medium cursor-pointer"
          >
            Sales Staff
            <span className="block text-[10px] text-[#4B4D46] font-normal">Amit</span>
          </button>
          <button
            type="button"
            onClick={() => setCredentials("staff2")}
            className="p-2 rounded-md border border-[#E7E5DE] btn-3d-secondary text-[11px] text-[#111210] font-medium cursor-pointer"
          >
            Leasing Staff
            <span className="block text-[10px] text-[#4B4D46] font-normal">Priya</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-[#F7F6F2] flex flex-col justify-center items-center px-4 sm:px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-normal text-[#111210] tracking-tight font-serif">
            EstateCore
          </h1>
          <p className="text-xs text-[#4B4D46] mt-0.5">
            Real Estate Agency Internal Operations
          </p>
        </div>

        <Suspense fallback={<div className="text-center text-xs text-[#4B4D46]">Loading...</div>}>
          <LoginForm />
        </Suspense>

        <div className="mt-5 text-center text-[11px] text-[#63655D]">
          Restricted agency workspace &bull; Authenticated access only
        </div>
      </div>
    </div>
  );
}
