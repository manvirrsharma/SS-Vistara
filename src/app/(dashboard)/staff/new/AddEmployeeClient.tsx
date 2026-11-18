"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  User,
  Camera,
  Calendar,
  Phone,
  Mail,
  CreditCard,
  Building,
  Briefcase,
  GraduationCap,
  Save,
  ArrowRight,
  ArrowLeft,
  X,
  CheckCircle2,
  AlertCircle,
  FileText,
  Upload,
  Lock,
  Search,
  Bell,
  HelpCircle,
  ChevronRight,
  Shield,
  Percent,
} from "lucide-react";

const STEPS = [
  { id: 1, label: "Personal Details" },
  { id: 2, label: "Employment Details" },
  { id: 3, label: "Education & Experience" },
  { id: 4, label: "Bank & Salary" },
  { id: 5, label: "Documents" },
  { id: 6, label: "Access & Finish" },
];

export function AddEmployeeClient() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [sameAsCurrentAddress, setSameAsCurrentAddress] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null);

  // Complete Form State
  const [formData, setFormData] = useState({
    // Step 1: Personal Details
    name: "",
    employeeId: "EMP-2026",
    dob: "",
    gender: "Male",
    maritalStatus: "Single",
    bloodGroup: "O+",
    phone: "",
    whatsappNumber: "",
    email: "",
    aadhaarNumber: "",
    panNumber: "",
    currentAddress: "",
    permanentAddress: "",
    cityVillage: "Nanded",
    taluka: "Nanded",
    district: "Nanded",
    state: "Maharashtra",
    pincode: "",
    photoUrl: "",

    // Step 2: Employment Details
    dateOfJoining: "2026-11-01",
    department: "Sales",
    designation: "Sales Executive",
    employeeType: "Permanent", // Permanent, Probation, Contract, Intern
    reportingManager: "Shailesh N Mukhedkar",
    workLocation: "Main Office (Nanded)",
    employmentStatus: "Active",
    probationPeriod: "3 Months",

    // Step 3: Education & Experience
    highestQualification: "Graduate",
    collegeUniversity: "SRTM University, Nanded",
    passingYear: "2024",
    additionalSkills: "Customer Handling, Hindi/Marathi Negotiation",
    computerKnowledge: "CRM, Excel, Email, WhatsApp Business",
    languagesKnown: "Marathi, Hindi, English",
    experienceType: "Experienced", // Fresher / Experienced
    previousCompany: "Vistara Homes",
    previousDesignation: "Telecaller",
    totalExperience: "2 Years",
    lastSalary: "₹ 18,000",
    reasonForLeaving: "Better career opportunity",

    // Step 4: Bank & Salary
    accountHolderName: "",
    bankName: "State Bank of India (SBI)",
    accountNumber: "",
    ifscCode: "SBIN0001234",
    branchName: "Station Road, Nanded",
    monthlySalary: "25000",
    salaryStructure: "Fixed Monthly + Commission",
    incentiveStructure: "2% per flat booking",

    // Step 5: Documents
    aadhaarDocUrl: "",
    panDocUrl: "",
    resumeDocUrl: "",
    photoDocUrl: "",
    bankProofDocUrl: "",
    educationDocUrl: "",

    // Step 6: Access & Finish
    role: "STAFF",
    password: "Staff@2026",
    loginUsername: "",
    emergencyContactName: "Ramchandra (Father)",
    emergencyRelation: "Father",
    emergencyPhone: "+91 98221 00000",
  });

  // Client-only initialization to prevent SSR random generation mismatches
  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      employeeId: "EMP-" + Math.floor(1000 + Math.random() * 9000),
      dateOfJoining: new Date().toISOString().split("T")[0],
      password: "Staff@" + Math.floor(100000 + Math.random() * 900000),
    }));
  }, []);

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "name" && !prev.accountHolderName) {
        next.accountHolderName = value;
      }
      if (field === "email" && !prev.loginUsername) {
        next.loginUsername = value;
      }
      if (field === "phone" && !prev.whatsappNumber) {
        next.whatsappNumber = value;
      }
      return next;
    });
  };

  const handleAddressCheck = (checked: boolean) => {
    setSameAsCurrentAddress(checked);
    if (checked) {
      handleChange("permanentAddress", formData.currentAddress);
    }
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

      const fileUrl = data.document?.storageKey
        ? `/api/documents/${data.document.id}/download`
        : `/storage/uploads/${file.name}`;

      handleChange(field, fileUrl);
    } catch (err: any) {
      alert("Upload failed: " + (err.message || "Unknown error"));
    } finally {
      setUploadingDoc(null);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!formData.name) {
      setError("Please enter Full Name.");
      setCurrentStep(1);
      return;
    }
    if (!formData.email) {
      setError("Please enter Email ID.");
      setCurrentStep(1);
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

      setSuccess(true);
      setTimeout(() => {
        router.push("/staff");
        router.refresh();
      }, 1500);
    } catch (err: any) {
      setError(err.message || "Failed to submit staff details");
      setLoading(false);
    }
  };

  const nextStep = () => {
    if (currentStep === 1 && !formData.name) {
      setError("Please enter Full Name to continue.");
      return;
    }
    setError(null);
    if (currentStep < 6) {
      setCurrentStep(currentStep + 1);
    } else {
      handleSubmit();
    }
  };

  const prevStep = () => {
    setError(null);
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  return (
    <div className="space-y-4 pb-12 font-sans text-slate-800">
      {/* Top Breadcrumb & Search Bar Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 text-slate-500 font-medium">
          <Link href="/staff" className="hover:text-blue-600 transition flex items-center gap-1">
            <span>Employees</span>
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-900 font-bold">Add New Employee</span>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search employee, lead, task..."
              className="bg-white border border-slate-200 rounded-full pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 w-56 sm:w-64 shadow-2xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <button className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-600 flex items-center justify-center hover:bg-slate-50 relative shadow-2xs">
              <Bell className="w-4 h-4" />
              <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-1.5 right-1.5 ring-2 ring-white" />
            </button>
            <button className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-600 flex items-center justify-center hover:bg-slate-50 shadow-2xs">
              <HelpCircle className="w-4 h-4" />
            </button>
            <div className="w-8 h-8 rounded-full bg-slate-900 text-amber-300 font-black text-[10px] flex items-center justify-center border-2 border-slate-800 shadow-sm">
              SS
            </div>
          </div>
        </div>
      </div>

      {/* Main Title Banner matching screenshot */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs px-5 py-3.5 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
          <User className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span>Add New Employee</span>
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            Create a new employee profile and assign role, department and access for{" "}
            <strong className="text-blue-900 font-bold">SS VISTARA REALTY</strong>.
          </p>
        </div>
      </div>

      {/* Modern Stepper Header (1 to 6) matching user image */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs px-4 py-2.5 overflow-x-auto">
        <div className="flex items-center justify-between min-w-[700px] gap-2">
          {STEPS.map((step, idx) => {
            const isCurrent = currentStep === step.id;
            const isCompleted = currentStep > step.id;
            return (
              <div key={step.id} className="flex items-center gap-2 flex-1">
                <button
                  type="button"
                  onClick={() => setCurrentStep(step.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                    isCurrent
                      ? "bg-slate-900 text-white shadow-2xs"
                      : isCompleted
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                      isCurrent
                        ? "bg-blue-600 text-white"
                        : isCompleted
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {isCompleted ? "✓" : step.id}
                  </span>
                  <span className="whitespace-nowrap">{step.label}</span>
                </button>
                {idx < STEPS.length - 1 && (
                  <span className="text-slate-300 text-xs font-bold px-1">›</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Feedback Messages */}
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>Employee onboarded successfully! Redirecting to staff roster...</span>
        </div>
      )}

      {/* Main Two-Column Layout matching screenshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column (3.2 Cols): Upload Photo & Quick Employee Summary Card */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex flex-col items-center text-center relative overflow-hidden">
            {/* Soft decorative background curve */}
            <div className="absolute top-0 inset-x-0 h-16 bg-gradient-to-b from-blue-50 to-transparent pointer-events-none" />

            <div className="relative z-10 w-full flex flex-col items-center">
              {/* Photo Upload Circle with Dashed Border */}
              <label className="w-32 h-32 rounded-full border-2 border-dashed border-blue-400/80 bg-blue-50/50 hover:bg-blue-50 flex flex-col items-center justify-center cursor-pointer transition group shadow-inner relative overflow-hidden">
                {formData.photoUrl ? (
                  <img
                    src={formData.photoUrl}
                    alt="Employee Photo"
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <>
                    <div className="w-9 h-9 rounded-full bg-white text-blue-600 flex items-center justify-center shadow-xs group-hover:scale-110 transition mb-1">
                      <Camera className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-slate-800">Upload Photo</span>
                    <span className="text-[10px] text-slate-400">JPG / PNG (Max 2 MB)</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/jpg"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload("photoUrl", file);
                  }}
                />
              </label>

              <div className="mt-3 text-center">
                <div className="text-xs font-bold text-slate-800">
                  {formData.name || "Employee Name"}
                </div>
                <div className="text-[11px] text-slate-500">
                  {formData.designation || "Sales Executive"} &bull; {formData.department || "Sales"}
                </div>
              </div>
            </div>

            {/* Employee Information Summary Card */}
            <div className="w-full mt-4 pt-3 border-t border-slate-100 text-left text-xs space-y-2">
              <div className="flex items-center gap-1.5 text-blue-900 font-extrabold text-[11px] uppercase tracking-wider pb-1">
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span>Employee Information</span>
              </div>

              <div className="flex justify-between items-center text-slate-600">
                <span className="text-slate-400">Employee ID</span>
                <strong className="text-slate-800 font-mono text-[11px] bg-slate-100 px-1.5 py-0.2 rounded">
                  {formData.employeeId || "Auto Generate"}
                </strong>
              </div>

              <div className="flex justify-between items-center text-slate-600">
                <span className="text-slate-400">Joining Date</span>
                <strong className="text-slate-800">{formData.dateOfJoining || "-"}</strong>
              </div>

              <div className="flex justify-between items-center text-slate-600">
                <span className="text-slate-400">Department</span>
                <strong className="text-slate-800">{formData.department || "-"}</strong>
              </div>

              <div className="flex justify-between items-center text-slate-600">
                <span className="text-slate-400">Designation</span>
                <strong className="text-slate-800">{formData.designation || "-"}</strong>
              </div>

              <div className="flex justify-between items-center text-slate-600">
                <span className="text-slate-400">Status</span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {formData.employmentStatus || "Active"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (8.8 Cols): Step Form Content */}
        <div className="lg:col-span-9 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-6">
          {/* STEP 1: PERSONAL DETAILS & ADDRESS DETAILS (Exactly matching image) */}
          {currentStep === 1 && (
            <div className="space-y-6">
              {/* Section 1: Personal Details */}
              <div className="space-y-3.5">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <div className="w-6 h-6 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                    <User className="w-3.5 h-3.5" />
                  </div>
                  <h2 className="text-xs font-bold text-slate-900 tracking-tight">
                    Personal Details (वैयक्तिक माहिती)
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                  {/* Full Name */}
                  <div className="sm:col-span-7 space-y-1">
                    <label className="font-bold text-slate-700 block">
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => handleChange("name", e.target.value)}
                      placeholder="Enter full name"
                      className="w-full bg-slate-50/60 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                    />
                  </div>

                  {/* Employee ID */}
                  <div className="sm:col-span-5 space-y-1">
                    <label className="font-bold text-slate-700 block">
                      Employee ID <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.employeeId}
                      onChange={(e) => handleChange("employeeId", e.target.value)}
                      placeholder="Auto Generate"
                      className="w-full bg-slate-50/60 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono text-xs focus:outline-none focus:border-blue-500 focus:bg-white"
                    />
                  </div>

                  {/* Date of Birth */}
                  <div className="sm:col-span-3 space-y-1">
                    <label className="font-bold text-slate-700 block">
                      Date of Birth <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={formData.dob}
                        onChange={(e) => handleChange("dob", e.target.value)}
                        className="w-full bg-slate-50/60 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Gender */}
                  <div className="sm:col-span-3 space-y-1">
                    <label className="font-bold text-slate-700 block">
                      Gender <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formData.gender}
                      onChange={(e) => handleChange("gender", e.target.value)}
                      className="w-full bg-slate-50/60 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white cursor-pointer"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  {/* Marital Status */}
                  <div className="sm:col-span-3 space-y-1">
                    <label className="font-bold text-slate-700 block">Marital Status</label>
                    <select
                      value={formData.maritalStatus}
                      onChange={(e) => handleChange("maritalStatus", e.target.value)}
                      className="w-full bg-slate-50/60 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white cursor-pointer"
                    >
                      <option value="Single">Single (अविवाहित)</option>
                      <option value="Married">Married (विवाहित)</option>
                      <option value="Divorced">Divorced</option>
                    </select>
                  </div>

                  {/* Blood Group */}
                  <div className="sm:col-span-3 space-y-1">
                    <label className="font-bold text-slate-700 block">Blood Group</label>
                    <select
                      value={formData.bloodGroup}
                      onChange={(e) => handleChange("bloodGroup", e.target.value)}
                      className="w-full bg-slate-50/60 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white cursor-pointer"
                    >
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                    </select>
                  </div>

                  {/* Mobile Number */}
                  <div className="sm:col-span-4 space-y-1">
                    <label className="font-bold text-slate-700 block">
                      Mobile Number <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => handleChange("phone", e.target.value)}
                        placeholder="Enter mobile number"
                        className="w-full bg-slate-50/60 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white font-mono"
                      />
                    </div>
                  </div>

                  {/* WhatsApp Number */}
                  <div className="sm:col-span-4 space-y-1">
                    <label className="font-bold text-slate-700 block">WhatsApp Number</label>
                    <div className="relative">
                      <span className="text-emerald-600 font-bold text-xs absolute left-3 top-1/2 -translate-y-1/2">
                        💬
                      </span>
                      <input
                        type="tel"
                        value={formData.whatsappNumber}
                        onChange={(e) => handleChange("whatsappNumber", e.target.value)}
                        placeholder="Enter WhatsApp number"
                        className="w-full bg-slate-50/60 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white font-mono"
                      />
                    </div>
                  </div>

                  {/* Email ID */}
                  <div className="sm:col-span-4 space-y-1">
                    <label className="font-bold text-slate-700 block">Email ID</label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleChange("email", e.target.value)}
                        placeholder="Enter email address"
                        className="w-full bg-slate-50/60 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Aadhaar Number */}
                  <div className="sm:col-span-6 space-y-1">
                    <label className="font-bold text-slate-700 block">Aadhaar Number</label>
                    <div className="relative">
                      <CreditCard className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={formData.aadhaarNumber}
                        onChange={(e) => handleChange("aadhaarNumber", e.target.value)}
                        placeholder="Enter Aadhaar number"
                        className="w-full bg-slate-50/60 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white font-mono"
                      />
                    </div>
                  </div>

                  {/* PAN Number */}
                  <div className="sm:col-span-6 space-y-1">
                    <label className="font-bold text-slate-700 block">PAN Number</label>
                    <div className="relative">
                      <CreditCard className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={formData.panNumber}
                        onChange={(e) => handleChange("panNumber", e.target.value.toUpperCase())}
                        placeholder="Enter PAN number"
                        className="w-full bg-slate-50/60 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white font-mono uppercase"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Address Details (पत्ता माहिती) */}
              <div className="space-y-3.5 pt-2">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <div className="w-6 h-6 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                    <span>📍</span>
                  </div>
                  <h2 className="text-xs font-bold text-slate-900 tracking-tight">
                    Address Details (पत्ता माहिती)
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                  {/* Current Address */}
                  <div className="sm:col-span-6 space-y-1">
                    <label className="font-bold text-slate-700 block">
                      Current Address <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      rows={2}
                      value={formData.currentAddress}
                      onChange={(e) => {
                        handleChange("currentAddress", e.target.value);
                        if (sameAsCurrentAddress) {
                          handleChange("permanentAddress", e.target.value);
                        }
                      }}
                      placeholder="Enter current address"
                      className="w-full bg-slate-50/60 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white resize-none"
                    />
                  </div>

                  {/* Permanent Address with Same as current checkbox */}
                  <div className="sm:col-span-6 space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-700 block">Permanent Address</label>
                      <label className="flex items-center gap-1.5 text-[11px] text-slate-500 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sameAsCurrentAddress}
                          onChange={(e) => handleAddressCheck(e.target.checked)}
                          className="w-3.5 h-3.5 rounded text-blue-600 border-slate-300"
                        />
                        <span>Same as Current Address</span>
                      </label>
                    </div>
                    <textarea
                      rows={2}
                      value={formData.permanentAddress}
                      onChange={(e) => handleChange("permanentAddress", e.target.value)}
                      placeholder="Enter permanent address"
                      className="w-full bg-slate-50/60 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white resize-none"
                    />
                  </div>

                  {/* City / Village */}
                  <div className="sm:col-span-3 space-y-1">
                    <label className="font-bold text-slate-700 block">
                      City / Village <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.cityVillage}
                      onChange={(e) => handleChange("cityVillage", e.target.value)}
                      placeholder="Select City"
                      className="w-full bg-slate-50/60 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white"
                    />
                  </div>

                  {/* Taluka */}
                  <div className="sm:col-span-2 space-y-1">
                    <label className="font-bold text-slate-700 block">
                      Taluka <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.taluka}
                      onChange={(e) => handleChange("taluka", e.target.value)}
                      placeholder="Select Taluka"
                      className="w-full bg-slate-50/60 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white"
                    />
                  </div>

                  {/* District */}
                  <div className="sm:col-span-2 space-y-1">
                    <label className="font-bold text-slate-700 block">
                      District <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.district}
                      onChange={(e) => handleChange("district", e.target.value)}
                      placeholder="Select District"
                      className="w-full bg-slate-50/60 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white"
                    />
                  </div>

                  {/* State */}
                  <div className="sm:col-span-3 space-y-1">
                    <label className="font-bold text-slate-700 block">
                      State <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.state}
                      onChange={(e) => handleChange("state", e.target.value)}
                      className="w-full bg-slate-50/60 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white"
                    />
                  </div>

                  {/* Pincode */}
                  <div className="sm:col-span-2 space-y-1">
                    <label className="font-bold text-slate-700 block">
                      Pincode <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.pincode}
                      onChange={(e) => handleChange("pincode", e.target.value)}
                      placeholder="Enter pincode"
                      className="w-full bg-slate-50/60 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 text-xs focus:outline-none focus:border-blue-500 focus:bg-white font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: EMPLOYMENT DETAILS */}
          {currentStep === 2 && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <div className="w-6 h-6 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Briefcase className="w-3.5 h-3.5" />
                </div>
                <h2 className="text-xs font-bold text-slate-900 tracking-tight">
                  Employment Details (नोकरी माहिती)
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Date of Joining</label>
                  <input
                    type="date"
                    value={formData.dateOfJoining}
                    onChange={(e) => handleChange("dateOfJoining", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Department</label>
                  <select
                    value={formData.department}
                    onChange={(e) => handleChange("department", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white"
                  >
                    <option value="Sales">Sales (विक्री विभाग)</option>
                    <option value="Telecalling">Telecalling (कॉलिंग विभाग)</option>
                    <option value="Marketing">Marketing & Digital Ads</option>
                    <option value="Site Operations">Site Operations / Visits</option>
                    <option value="Accounts & Legal">Accounts & Legal</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Designation</label>
                  <input
                    type="text"
                    value={formData.designation}
                    onChange={(e) => handleChange("designation", e.target.value)}
                    placeholder="e.g. Senior Sales Executive"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Employment Type</label>
                  <select
                    value={formData.employeeType}
                    onChange={(e) => handleChange("employeeType", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white"
                  >
                    <option value="Permanent">Permanent</option>
                    <option value="Probation">Probation</option>
                    <option value="Contract">Contract</option>
                    <option value="Intern">Intern</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Reporting Manager</label>
                  <input
                    type="text"
                    value={formData.reportingManager}
                    onChange={(e) => handleChange("reportingManager", e.target.value)}
                    placeholder="Manager Name"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Work Location</label>
                  <input
                    type="text"
                    value={formData.workLocation}
                    onChange={(e) => handleChange("workLocation", e.target.value)}
                    placeholder="Office / Site Location"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: EDUCATION & EXPERIENCE */}
          {currentStep === 3 && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <div className="w-6 h-6 rounded-md bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
                  <GraduationCap className="w-3.5 h-3.5" />
                </div>
                <h2 className="text-xs font-bold text-slate-900 tracking-tight">
                  Education & Experience (शिक्षण आणि अनुभव)
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Highest Qualification</label>
                  <input
                    type="text"
                    value={formData.highestQualification}
                    onChange={(e) => handleChange("highestQualification", e.target.value)}
                    placeholder="e.g. B.Com, MBA, B.Sc"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">College / University</label>
                  <input
                    type="text"
                    value={formData.collegeUniversity}
                    onChange={(e) => handleChange("collegeUniversity", e.target.value)}
                    placeholder="University Name"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Passing Year</label>
                  <input
                    type="text"
                    value={formData.passingYear}
                    onChange={(e) => handleChange("passingYear", e.target.value)}
                    placeholder="e.g. 2023"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Experience Type</label>
                  <select
                    value={formData.experienceType}
                    onChange={(e) => handleChange("experienceType", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white"
                  >
                    <option value="Fresher">Fresher (नवीन)</option>
                    <option value="Experienced">Experienced (अनुभवी)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Previous Company</label>
                  <input
                    type="text"
                    value={formData.previousCompany}
                    onChange={(e) => handleChange("previousCompany", e.target.value)}
                    placeholder="Company Name"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Total Experience</label>
                  <input
                    type="text"
                    value={formData.totalExperience}
                    onChange={(e) => handleChange("totalExperience", e.target.value)}
                    placeholder="e.g. 2 Years"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: BANK & SALARY */}
          {currentStep === 4 && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <div className="w-6 h-6 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <CreditCard className="w-3.5 h-3.5" />
                </div>
                <h2 className="text-xs font-bold text-slate-900 tracking-tight">
                  Bank & Salary Details (बँक आणि पगार माहिती)
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Account Holder Name</label>
                  <input
                    type="text"
                    value={formData.accountHolderName}
                    onChange={(e) => handleChange("accountHolderName", e.target.value)}
                    placeholder="Name as per Bank Passbook"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Bank Name</label>
                  <input
                    type="text"
                    value={formData.bankName}
                    onChange={(e) => handleChange("bankName", e.target.value)}
                    placeholder="e.g. HDFC Bank, SBI"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Account Number</label>
                  <input
                    type="text"
                    value={formData.accountNumber}
                    onChange={(e) => handleChange("accountNumber", e.target.value)}
                    placeholder="Bank Account Number"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">IFSC Code</label>
                  <input
                    type="text"
                    value={formData.ifscCode}
                    onChange={(e) => handleChange("ifscCode", e.target.value.toUpperCase())}
                    placeholder="e.g. SBIN0001234"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white font-mono uppercase"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Monthly Fixed Salary (₹)</label>
                  <input
                    type="number"
                    value={formData.monthlySalary}
                    onChange={(e) => handleChange("monthlySalary", e.target.value)}
                    placeholder="e.g. 25000"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white font-mono font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Commission / Incentive</label>
                  <input
                    type="text"
                    value={formData.incentiveStructure}
                    onChange={(e) => handleChange("incentiveStructure", e.target.value)}
                    placeholder="e.g. 2% per booking closed"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 focus:bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: DOCUMENTS UPLOAD */}
          {currentStep === 5 && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <div className="w-6 h-6 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <FileText className="w-3.5 h-3.5" />
                </div>
                <h2 className="text-xs font-bold text-slate-900 tracking-tight">
                  Employee Documents Upload (कागदपत्रे अपलोड)
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { field: "aadhaarDocUrl", label: "Aadhaar Card (आधार कार्ड)" },
                  { field: "panDocUrl", label: "PAN Card (पॅन कार्ड)" },
                  { field: "resumeDocUrl", label: "Resume / CV (बायोडाटा)" },
                  { field: "bankProofDocUrl", label: "Bank Passbook / Cheque (बँक पासबुक)" },
                ].map((doc) => (
                  <div
                    key={doc.field}
                    className="p-3.5 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-slate-800">{doc.label}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {formData[doc.field as keyof typeof formData] ? (
                          <span className="text-emerald-600 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> File Uploaded
                          </span>
                        ) : (
                          "PDF / JPG / PNG (Max 5MB)"
                        )}
                      </div>
                    </div>
                    <label className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer shadow-2xs">
                      {uploadingDoc === doc.field ? "Uploading..." : "Upload File"}
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload(doc.field, file);
                        }}
                      />
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 6: ACCESS, ROLE & FINISH */}
          {currentStep === 6 && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <div className="w-6 h-6 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <Shield className="w-3.5 h-3.5" />
                </div>
                <h2 className="text-xs font-bold text-slate-900 tracking-tight">
                  CRM Access & Security (सिस्टम प्रवेश अधिकार)
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">CRM Role (अधिकार पातळी / Permissions)</label>
                  <select
                    value={formData.role}
                    onChange={(e) => handleChange("role", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:bg-white text-xs font-bold text-slate-800"
                  >
                    <option value="SUPER_ADMIN">SUPER_ADMIN (Full Platform Authority)</option>
                    <option value="ADMIN">ADMIN (Agency Administrator)</option>
                    <option value="OWNER">OWNER (Agency Owner)</option>
                    <option value="SALES_MANAGER">SALES_MANAGER (Sales Manager / Team Lead)</option>
                    <option value="SALES_PERSON">SALES_PERSON (Field Executive / Closer)</option>
                    <option value="CALLING_EXECUTIVE">CALLING_EXECUTIVE (Telecaller / Lead Caller)</option>
                    <option value="ACCOUNTS_REPORTING">ACCOUNTS_REPORTING (Financial & Audit)</option>
                    <option value="STAFF">STAFF (General Team Member)</option>
                    <option value="AGENT">AGENT (External Channel Partner)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Initial Password (पासवर्ड)</label>
                  <input
                    type="text"
                    value={formData.password}
                    onChange={(e) => handleChange("password", e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:bg-white font-mono text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Bottom Action Footer matching user screenshot */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => router.push("/staff")}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition border border-slate-200 flex items-center gap-1.5 shadow-2xs"
            >
              <X className="w-3.5 h-3.5 text-slate-400" />
              <span>Cancel</span>
            </button>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={prevStep}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
                >
                  Previous
                </button>
              )}

              <button
                type="button"
                onClick={() => handleSubmit()}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-amber-600" />
                <span>Save as Draft</span>
              </button>

              <button
                type="button"
                onClick={nextStep}
                disabled={loading}
                className="px-5 py-2 rounded-xl text-xs font-extrabold text-white bg-slate-900 hover:bg-slate-800 transition shadow-md flex items-center gap-2 cursor-pointer"
              >
                <span>
                  {currentStep === 6
                    ? loading
                      ? "Creating Profile..."
                      : "Finish & Create Employee"
                    : `Next : ${STEPS[currentStep]?.label || "Next Step"}`}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
