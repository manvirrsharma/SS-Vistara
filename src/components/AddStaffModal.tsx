"use client";

import { useState } from "react";
import { Modal } from "@/components/Modal";
import {
  User,
  MapPin,
  Briefcase,
  GraduationCap,
  History,
  CreditCard,
  PhoneCall,
  FileText,
  Building2,
  Calendar,
  Upload,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  X,
} from "lucide-react";

interface AddStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function AddStaffModal({ isOpen, onClose, onSuccess }: AddStaffModalProps) {
  const [activeTab, setActiveTab] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(false);
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Form State across all 10 sections
  const [formData, setFormData] = useState<any>({
    // 1. Personal Details
    name: "",
    email: "",
    password: "Staff@" + Math.floor(100000 + Math.random() * 900000),
    phone: "",
    photoUrl: "",
    dob: "",
    gender: "Male",
    whatsappNumber: "",
    aadhaarNumber: "",
    panNumber: "",
    maritalStatus: "Single",
    bloodGroup: "O+",

    // 2. Address Details
    currentAddress: "",
    permanentAddress: "",
    cityVillage: "",
    taluka: "",
    district: "",
    state: "Maharashtra",
    pincode: "",

    // 3. Employment Details
    employeeId: "", // Auto-generated or editable
    dateOfJoining: new Date().toISOString().split("T")[0],
    department: "Sales",
    designation: "Sales Executive",
    employeeType: "Permanent", // Permanent / Temporary / Intern
    reportingManager: "",
    workLocation: "Main Office",
    employmentStatus: "Active", // Active / Inactive / Resigned
    probationPeriod: "3 Months",
    salaryStructure: "Fixed Monthly + Commission",

    // 4. Education Details
    highestQualification: "Graduate",
    collegeUniversity: "",
    passingYear: "",
    additionalSkills: "",
    computerKnowledge: "Basic MS Office, Internet, CRM",
    languagesKnown: "Marathi, Hindi, English",

    // 5. Experience Details
    experienceType: "Fresher", // Fresher / Experienced
    previousCompany: "",
    previousDesignation: "",
    totalExperience: "",
    lastSalary: "",
    reasonForLeaving: "",

    // 6. Bank Details
    accountHolderName: "",
    bankName: "",
    accountNumber: "",
    ifscCode: "",
    branchName: "",

    // 7. Emergency Contact
    emergencyContactName: "",
    emergencyRelation: "",
    emergencyPhone: "",
    emergencyAddress: "",

    // 8. Documents Upload
    aadhaarDocUrl: "",
    panDocUrl: "",
    resumeDocUrl: "",
    educationDocUrl: "",
    experienceDocUrl: "",
    photoDocUrl: "",
    bankProofDocUrl: "",

    // 9. Company Use
    idCardNumber: "",
    loginUsername: "",
    role: "STAFF",
    monthlySalary: "",
    incentiveStructure: "2% per booking closed",
    attendanceType: "Biometric",
    leaveBalance: 12,
    joiningLetterUrl: "",
    agreementNdaUrl: "",
    remarks: "",

    // 10. Additional HR
    warningHistory: "",
    resignationDetails: "",
    exitDate: "",
    extraHrData: {},
  });

  const handleChange = (field: string, value: any) => {
    setFormData((prev: any) => {
      const next = { ...prev, [field]: value };
      // Sync loginUsername with email if not explicitly set
      if (field === "email" && !prev.loginUsername) {
        next.loginUsername = value;
      }
      if (field === "name" && !prev.accountHolderName) {
        next.accountHolderName = value;
      }
      return next;
    });
  };

  const handleFileUpload = async (field: string, file: File) => {
    setUploadingDoc(field);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("title", `${field}_${file.name}`);

      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: form,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "File upload failed");

      // storageKey or download URL
      const fileUrl = data.document?.storageKey
        ? `/api/documents/download?key=${encodeURIComponent(data.document.storageKey)}`
        : `/storage/uploads/${file.name}`;

      handleChange(field, fileUrl);
    } catch (err: any) {
      alert("Upload failed: " + err.message);
    } finally {
      setUploadingDoc(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.password) {
      setError("Full Name, Email and Password are required.");
      setActiveTab(1);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create staff member");

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to submit staff details");
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 1, label: "1. Personal", icon: User },
    { id: 2, label: "2. Address", icon: MapPin },
    { id: 3, label: "3. Employment", icon: Briefcase },
    { id: 4, label: "4. Education", icon: GraduationCap },
    { id: 5, label: "5. Experience", icon: History },
    { id: 6, label: "6. Bank", icon: CreditCard },
    { id: 7, label: "7. Emergency", icon: PhoneCall },
    { id: 8, label: "8. Documents", icon: FileText },
    { id: 9, label: "9. Company Use", icon: Building2 },
    { id: 10, label: "10. Extra HR", icon: Calendar },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="max-w-4xl">
      <div className="flex flex-col max-h-[85vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
              Add Staff Member / Employee Onboarding
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete 10-step employee registration with documents, bank, and HR records
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation Strip */}
        <div className="px-4 py-2 border-b border-slate-200 bg-white overflow-x-auto flex items-center gap-1.5 scrollbar-thin">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  active
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* TAB 1: Personal Details */}
          {activeTab === 1 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 pb-1 border-b">
                1. Personal Details (वैयक्तिक माहिती)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Full Name (पूर्ण नाव) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                    placeholder="e.g. Rahul Ramesh Patil"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Email Address (ई-मेल आयडी) *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    placeholder="rahul@agency.com"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Login Password *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.password}
                    onChange={(e) => handleChange("password", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Mobile Number (मोबाईल नंबर)
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    WhatsApp Number (व्हॉट्सअ‍ॅप नंबर)
                  </label>
                  <input
                    type="tel"
                    value={formData.whatsappNumber}
                    onChange={(e) => handleChange("whatsappNumber", e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Date of Birth (जन्मतारीख)
                  </label>
                  <input
                    type="date"
                    value={formData.dob}
                    onChange={(e) => handleChange("dob", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Gender (लिंग)
                  </label>
                  <select
                    value={formData.gender}
                    onChange={(e) => handleChange("gender", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  >
                    <option value="Male">Male (पुरुष)</option>
                    <option value="Female">Female (स्त्री)</option>
                    <option value="Other">Other (इतर)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Aadhaar Number (आधार कार्ड नंबर)
                  </label>
                  <input
                    type="text"
                    value={formData.aadhaarNumber}
                    onChange={(e) => handleChange("aadhaarNumber", e.target.value)}
                    placeholder="XXXX XXXX XXXX"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    PAN Card Number (पॅन कार्ड नंबर)
                  </label>
                  <input
                    type="text"
                    value={formData.panNumber}
                    onChange={(e) => handleChange("panNumber", e.target.value)}
                    placeholder="ABCDE1234F"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Marital Status (वैवाहिक स्थिती)
                  </label>
                  <select
                    value={formData.maritalStatus}
                    onChange={(e) => handleChange("maritalStatus", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  >
                    <option value="Single">Single (अविवाहित)</option>
                    <option value="Married">Married (विवाहित)</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Blood Group (रक्तगट)
                  </label>
                  <select
                    value={formData.bloodGroup}
                    onChange={(e) => handleChange("bloodGroup", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  >
                    <option value="A+">A+</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B-">B-</option>
                    <option value="AB+">AB+</option>
                    <option value="AB-">AB-</option>
                    <option value="O+">O+</option>
                    <option value="O-">O-</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Profile Photo URL (किंवा कागदपत्रे टॅबमध्ये अपलोड करा)
                  </label>
                  <input
                    type="text"
                    value={formData.photoUrl}
                    onChange={(e) => handleChange("photoUrl", e.target.value)}
                    placeholder="https://..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Address Details */}
          {activeTab === 2 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 pb-1 border-b">
                2. Address Details (पत्त्याचा तपशील)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Current Address (सध्याचा पत्ता)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.currentAddress}
                    onChange={(e) => handleChange("currentAddress", e.target.value)}
                    placeholder="Flat/House, Society, Landmark"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Permanent Address (कायमचा पत्ता)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.permanentAddress}
                    onChange={(e) => handleChange("permanentAddress", e.target.value)}
                    placeholder="Permanent village / hometown address"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    City / Village (शहर / गाव)
                  </label>
                  <input
                    type="text"
                    value={formData.cityVillage}
                    onChange={(e) => handleChange("cityVillage", e.target.value)}
                    placeholder="Pune / Kolhapur"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Taluka (तालुका)
                  </label>
                  <input
                    type="text"
                    value={formData.taluka}
                    onChange={(e) => handleChange("taluka", e.target.value)}
                    placeholder="Haveli / Karveer"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    District (जिल्हा)
                  </label>
                  <input
                    type="text"
                    value={formData.district}
                    onChange={(e) => handleChange("district", e.target.value)}
                    placeholder="Pune"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    State (राज्य)
                  </label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => handleChange("state", e.target.value)}
                    placeholder="Maharashtra"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Pincode (पिनकोड)
                  </label>
                  <input
                    type="text"
                    value={formData.pincode}
                    onChange={(e) => handleChange("pincode", e.target.value)}
                    placeholder="411001"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Employment Details */}
          {activeTab === 3 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 pb-1 border-b">
                3. Employment Details (नोकरी तपशील)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Employee ID (ऑटो जनरेट / कस्टम)
                  </label>
                  <input
                    type="text"
                    value={formData.employeeId}
                    onChange={(e) => handleChange("employeeId", e.target.value)}
                    placeholder="Auto: EMP-001 (रिकामे ठेवा)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    रिकामे ठेवल्यास सिस्टीम आपोआप पुढील EMP-XXX नंबर देईल.
                  </span>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Date of Joining (जॉइनिंग तारीख)
                  </label>
                  <input
                    type="date"
                    value={formData.dateOfJoining}
                    onChange={(e) => handleChange("dateOfJoining", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Department (विभाग)
                  </label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => handleChange("department", e.target.value)}
                    placeholder="Sales / Calling / Accounts"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Designation (पद)
                  </label>
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => handleChange("designation", e.target.value)}
                    placeholder="Senior Sales Executive"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Employee Type (कर्मचारी प्रकार)
                  </label>
                  <select
                    value={formData.employeeType}
                    onChange={(e) => handleChange("employeeType", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  >
                    <option value="Permanent">Permanent (कायमस्वरूपी)</option>
                    <option value="Temporary">Temporary (तात्पुरता)</option>
                    <option value="Intern">Intern (प्रशिक्षणार्थी)</option>
                    <option value="Contract">Contract (करार)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Reporting Manager
                  </label>
                  <input
                    type="text"
                    value={formData.reportingManager}
                    onChange={(e) => handleChange("reportingManager", e.target.value)}
                    placeholder="Agency Owner / Sales Head"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Work Location (कामाचे ठिकाण)
                  </label>
                  <input
                    type="text"
                    value={formData.workLocation}
                    onChange={(e) => handleChange("workLocation", e.target.value)}
                    placeholder="Main Agency Office / Site Office"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Employment Status (स्थिती)
                  </label>
                  <select
                    value={formData.employmentStatus}
                    onChange={(e) => handleChange("employmentStatus", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  >
                    <option value="Active">Active (सक्रिय)</option>
                    <option value="Inactive">Inactive (निष्क्रिय)</option>
                    <option value="Resigned">Resigned (राजीनामा)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Probation Period (प्रोबेशन कालावधी)
                  </label>
                  <input
                    type="text"
                    value={formData.probationPeriod}
                    onChange={(e) => handleChange("probationPeriod", e.target.value)}
                    placeholder="3 Months / 6 Months"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-slate-700 font-semibold mb-1">
                    Salary Structure (पगार रचना)
                  </label>
                  <input
                    type="text"
                    value={formData.salaryStructure}
                    onChange={(e) => handleChange("salaryStructure", e.target.value)}
                    placeholder="e.g. Basic ₹25,000 + HRA ₹5,000 + Special Allowance + 2% per sale"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Education Details */}
          {activeTab === 4 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 pb-1 border-b">
                4. Education Details (शैक्षणिक तपशील)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Highest Qualification
                  </label>
                  <input
                    type="text"
                    value={formData.highestQualification}
                    onChange={(e) => handleChange("highestQualification", e.target.value)}
                    placeholder="B.Com / MBA / B.Tech / 12th"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    College / University (कॉलेज / विद्यापीठ)
                  </label>
                  <input
                    type="text"
                    value={formData.collegeUniversity}
                    onChange={(e) => handleChange("collegeUniversity", e.target.value)}
                    placeholder="Savitribai Phule Pune University"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Passing Year (उत्तीर्ण वर्ष)
                  </label>
                  <input
                    type="text"
                    value={formData.passingYear}
                    onChange={(e) => handleChange("passingYear", e.target.value)}
                    placeholder="2022"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Additional Skills (अतिरिक्त कौशल्ये)
                  </label>
                  <input
                    type="text"
                    value={formData.additionalSkills}
                    onChange={(e) => handleChange("additionalSkills", e.target.value)}
                    placeholder="Negotiation, Real Estate Sales, CRM"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Computer Knowledge (संगणक ज्ञान)
                  </label>
                  <input
                    type="text"
                    value={formData.computerKnowledge}
                    onChange={(e) => handleChange("computerKnowledge", e.target.value)}
                    placeholder="MS Office, Excel, Tally, CRM"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Languages Known (माहित असलेल्या भाषा)
                  </label>
                  <input
                    type="text"
                    value={formData.languagesKnown}
                    onChange={(e) => handleChange("languagesKnown", e.target.value)}
                    placeholder="Marathi, Hindi, English"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: Experience Details */}
          {activeTab === 5 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 pb-1 border-b">
                5. Experience Details (अनुभव तपशील)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Experience Type
                  </label>
                  <select
                    value={formData.experienceType}
                    onChange={(e) => handleChange("experienceType", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  >
                    <option value="Fresher">Fresher (फ्रेशर)</option>
                    <option value="Experienced">Experienced (अनुभवी)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Total Experience (एकूण अनुभव)
                  </label>
                  <input
                    type="text"
                    value={formData.totalExperience}
                    onChange={(e) => handleChange("totalExperience", e.target.value)}
                    placeholder="e.g. 2 Years 6 Months"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Last Salary (मागील पगार)
                  </label>
                  <input
                    type="text"
                    value={formData.lastSalary}
                    onChange={(e) => handleChange("lastSalary", e.target.value)}
                    placeholder="e.g. ₹25,000 / Month"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Previous Company Name (मागील कंपनी)
                  </label>
                  <input
                    type="text"
                    value={formData.previousCompany}
                    onChange={(e) => handleChange("previousCompany", e.target.value)}
                    placeholder="e.g. ABC Realtors Pvt Ltd"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Previous Designation (मागील पद)
                  </label>
                  <input
                    type="text"
                    value={formData.previousDesignation}
                    onChange={(e) => handleChange("previousDesignation", e.target.value)}
                    placeholder="Sales Associate"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Reason for Leaving (सोडण्याचे कारण)
                  </label>
                  <input
                    type="text"
                    value={formData.reasonForLeaving}
                    onChange={(e) => handleChange("reasonForLeaving", e.target.value)}
                    placeholder="Career Growth / Relocation"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: Bank Details */}
          {activeTab === 6 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 pb-1 border-b">
                6. Bank Details (बँक तपशील)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Account Holder Name (खातेदाराचे नाव)
                  </label>
                  <input
                    type="text"
                    value={formData.accountHolderName}
                    onChange={(e) => handleChange("accountHolderName", e.target.value)}
                    placeholder="Rahul R. Patil"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Bank Name (बँकेचे नाव)
                  </label>
                  <input
                    type="text"
                    value={formData.bankName}
                    onChange={(e) => handleChange("bankName", e.target.value)}
                    placeholder="State Bank of India / HDFC"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Account Number (खाते क्रमांक)
                  </label>
                  <input
                    type="text"
                    value={formData.accountNumber}
                    onChange={(e) => handleChange("accountNumber", e.target.value)}
                    placeholder="123456789012"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    IFSC Code
                  </label>
                  <input
                    type="text"
                    value={formData.ifscCode}
                    onChange={(e) => handleChange("ifscCode", e.target.value.toUpperCase())}
                    placeholder="SBIN0001234"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 uppercase focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Branch Name (शाखा)
                  </label>
                  <input
                    type="text"
                    value={formData.branchName}
                    onChange={(e) => handleChange("branchName", e.target.value)}
                    placeholder="Shivajinagar Branch"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: Emergency Contact */}
          {activeTab === 7 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 pb-1 border-b">
                7. Emergency Contact (आपत्कालीन संपर्क)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Contact Person Name (संपर्क व्यक्तीचे नाव)
                  </label>
                  <input
                    type="text"
                    value={formData.emergencyContactName}
                    onChange={(e) => handleChange("emergencyContactName", e.target.value)}
                    placeholder="Ramesh Patil"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Relationship (नाते)
                  </label>
                  <input
                    type="text"
                    value={formData.emergencyRelation}
                    onChange={(e) => handleChange("emergencyRelation", e.target.value)}
                    placeholder="Father / Mother / Spouse / Brother"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Emergency Mobile Number (मोबाईल नंबर)
                  </label>
                  <input
                    type="tel"
                    value={formData.emergencyPhone}
                    onChange={(e) => handleChange("emergencyPhone", e.target.value)}
                    placeholder="+91 98000 00000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Emergency Address (पत्ता)
                  </label>
                  <input
                    type="text"
                    value={formData.emergencyAddress}
                    onChange={(e) => handleChange("emergencyAddress", e.target.value)}
                    placeholder="Residence address"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: Documents Upload */}
          {activeTab === 8 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 pb-1 border-b">
                8. Documents Upload (कागदपत्रे अपलोड)
              </h3>
              <p className="text-xs text-slate-500">
                Supported formats: PDF, JPG, PNG. Direct upload to agency storage.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {[
                  { field: "photoDocUrl", label: "पासपोर्ट साईज फोटो (Passport Photo)" },
                  { field: "aadhaarDocUrl", label: "आधार कार्ड (Aadhaar Card)" },
                  { field: "panDocUrl", label: "PAN कार्ड (PAN Card)" },
                  { field: "resumeDocUrl", label: "Resume / बायोडाटा" },
                  { field: "educationDocUrl", label: "शैक्षणिक प्रमाणपत्र (Education Certificate)" },
                  { field: "experienceDocUrl", label: "अनुभव प्रमाणपत्र (Experience Letter)" },
                  { field: "bankProofDocUrl", label: "बँक पासबुक / Cancelled Cheque" },
                ].map((doc) => (
                  <div
                    key={doc.field}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800">{doc.label}</span>
                      {formData[doc.field] && (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle className="w-3 h-3" /> Attached
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload(doc.field, file);
                        }}
                        className="text-xs file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                      />
                      {uploadingDoc === doc.field && (
                        <span className="text-[11px] text-blue-600 animate-pulse font-medium">
                          Uploading...
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 9: Company Use */}
          {activeTab === 9 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 pb-1 border-b">
                9. Company Use (कार्यालयीन वापर)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Employee ID Card Number
                  </label>
                  <input
                    type="text"
                    value={formData.idCardNumber}
                    onChange={(e) => handleChange("idCardNumber", e.target.value)}
                    placeholder="CARD-0982"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Login Username
                  </label>
                  <input
                    type="text"
                    value={formData.loginUsername}
                    onChange={(e) => handleChange("loginUsername", e.target.value)}
                    placeholder="rahul@agency.com"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    System Role & Permissions
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => handleChange("role", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  >
                    <option value="STAFF">Staff (Assigned leads, tasks & calling)</option>
                    <option value="OWNER">Owner / Admin (Full agency control)</option>
                    <option value="SALES_MANAGER">Sales Manager</option>
                    <option value="CALLING_EXECUTIVE">Calling Executive</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Monthly Salary (₹)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={formData.monthlySalary}
                    onChange={(e) => handleChange("monthlySalary", e.target.value)}
                    placeholder="25000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Incentive Structure (कमिशन / इन्सेंटिव्ह)
                  </label>
                  <input
                    type="text"
                    value={formData.incentiveStructure}
                    onChange={(e) => handleChange("incentiveStructure", e.target.value)}
                    placeholder="e.g. ₹5,000 per closed deal"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Attendance Type
                  </label>
                  <select
                    value={formData.attendanceType}
                    onChange={(e) => handleChange("attendanceType", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  >
                    <option value="Biometric">Biometric (बायोमेट्रिक)</option>
                    <option value="Mobile">Mobile App Geofence</option>
                    <option value="Manual">Manual Register</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Annual Leave Balance (रजा शिल्लक)
                  </label>
                  <input
                    type="number"
                    value={formData.leaveBalance}
                    onChange={(e) => handleChange("leaveBalance", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-semibold mb-1">
                    Remarks / Admin Notes
                  </label>
                  <input
                    type="text"
                    value={formData.remarks}
                    onChange={(e) => handleChange("remarks", e.target.value)}
                    placeholder="Special terms, vehicle allowance, reference note"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 10: Extra HR Facilities */}
          {activeTab === 10 && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 pb-1 border-b">
                10. अतिरिक्त HR सुविधा (Extra HR & Lifecycle)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Employee Warning History (चेतावणी नोंद)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.warningHistory}
                    onChange={(e) => handleChange("warningHistory", e.target.value)}
                    placeholder="Any verbal/written warning remarks (if applicable)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Resignation & Exit Details (राजीनामा तपशील)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.resignationDetails}
                    onChange={(e) => handleChange("resignationDetails", e.target.value)}
                    placeholder="Handover status, reason for departure (if resigned)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Official Exit Date (कामाचा शेवटचा दिवस)
                  </label>
                  <input
                    type="date"
                    value={formData.exitDate}
                    onChange={(e) => handleChange("exitDate", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl space-y-1">
                  <span className="font-bold text-blue-900 block text-xs">
                    Integrated HR Lifecycle
                  </span>
                  <p className="text-[11px] text-blue-700">
                    Attendance Tracking, Daily Work Reports, Task Outputs & Calling Logs are automatically linked to this staff profile.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Modal Footer Controls */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <div>
              {activeTab > 1 && (
                <button
                  type="button"
                  onClick={() => setActiveTab((prev) => prev - 1)}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>मागील (Previous)</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {activeTab < 10 ? (
                <button
                  type="button"
                  onClick={() => setActiveTab((prev) => prev + 1)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition"
                >
                  <span>पुढील (Next)</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-md transition"
                >
                  {loading ? "Saving Staff..." : "Save Staff Member"}
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </Modal>
  );
}

