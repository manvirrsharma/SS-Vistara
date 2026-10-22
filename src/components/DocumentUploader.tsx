"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, Loader2, Check } from "lucide-react";

interface DocumentUploaderProps {
  propertyId?: string;
  contactId?: string;
  dealId?: string;
  rentalAgreementId?: string;
  rentCollectionId?: string;
}

export function DocumentUploader(props: DocumentUploaderProps) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setSuccess(false);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("title", title || file.name);
      if (props.propertyId) formData.append("propertyId", props.propertyId);
      if (props.contactId) formData.append("contactId", props.contactId);
      if (props.dealId) formData.append("dealId", props.dealId);
      if (props.rentalAgreementId) formData.append("rentalAgreementId", props.rentalAgreementId);
      if (props.rentCollectionId) formData.append("rentCollectionId", props.rentCollectionId);

      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Upload failed");
      }

      setFile(null);
      setTitle("");
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2500);
      router.refresh();
    } catch (err: any) {
      alert(err.message || "Failed to upload file");
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleUpload} className="space-y-3 bg-[#FAF9F5] p-3 rounded border border-[#E7E5DE] text-xs">
      <div>
        <label className="block text-[11px] font-medium text-[#4B4D46] mb-1">
          Document Title
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Signed Exclusive Agreement, Title 7/12"
          className="w-full bg-white border border-[#E7E5DE] rounded px-2.5 py-1.5 text-xs text-[#111210] placeholder-[#63655D] focus:outline-none focus:border-[#405B48]"
        />
      </div>

      <div>
        <input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp"
          required
          onChange={(e) => {
            if (e.target.files?.[0]) setFile(e.target.files[0]);
          }}
          className="block w-full text-xs text-[#4B4D46] file:mr-2.5 file:py-1 file:px-2.5 file:rounded file:border file:border-[#E7E5DE] file:text-xs file:font-medium file:bg-white file:text-[#111210] hover:file:bg-[#FAF9F5] cursor-pointer"
        />
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="text-[10px] text-[#63655D]">PDF, JPG, PNG (Max 25MB)</span>
        <button
          type="submit"
          disabled={!file || uploading}
          className="inline-flex items-center px-3 py-1 rounded text-white bg-[#405B48] hover:bg-[#344A3A] transition disabled:opacity-50 cursor-pointer font-medium text-xs"
        >
          {uploading ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin mr-1" />
              <span>Uploading...</span>
            </>
          ) : success ? (
            <>
              <Check className="w-3 h-3 text-white mr-1" />
              <span>Saved</span>
            </>
          ) : (
            <>
              <Upload className="w-3 h-3 mr-1" />
              <span>Upload Document</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
