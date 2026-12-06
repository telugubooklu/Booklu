"use client";

import { CommunityLabel, CommunityPricingType, CommunityService } from "@/utils/community";
import { updateApplicationService } from "@/utils/communityApplicationServices.mjs";

const inputClass = "w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-foreground placeholder:text-muted/70 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand";
const labelClass = "mb-1.5 block text-xs font-semibold text-foreground";

type Field = "pricing" | "turnaround_time" | "requirements" | "deliverables" | "notes";
const roleFields: Record<CommunityLabel, { fields: Field[]; hints: Partial<Record<Field, string>> }> = {
  Editor: { fields: ["pricing", "turnaround_time", "requirements", "deliverables", "notes"], hints: { requirements: "Manuscript format, language, or word count" } },
  Proofreader: { fields: ["pricing", "turnaround_time", "requirements", "deliverables", "notes"], hints: { requirements: "Manuscript format or word count" } },
  "Book Layout": { fields: ["pricing", "turnaround_time", "requirements", "deliverables", "notes"], hints: { requirements: "Trim size, page count, and print specifications" } },
  Illustrator: { fields: ["pricing", "turnaround_time", "requirements", "deliverables", "notes"], hints: { requirements: "Brief, dimensions, and visual references" } },
  "Cover Designer": { fields: ["pricing", "turnaround_time", "requirements", "deliverables", "notes"], hints: { requirements: "Synopsis, title, dimensions, and cover brief" } },
  Reviewer: { fields: ["pricing", "turnaround_time", "requirements", "deliverables"], hints: { requirements: "Book copy or format needed for review" } },
  Promoter: { fields: ["pricing", "turnaround_time", "deliverables", "notes"], hints: { deliverables: "Campaign posts, reach report, or other outputs" } },
  Reseller: { fields: ["pricing", "requirements", "deliverables", "notes"], hints: { requirements: "Stock, order quantity, or delivery details" } },
  Printer: { fields: ["pricing", "turnaround_time", "requirements", "deliverables", "notes"], hints: { requirements: "Print-ready files, quantity, and specifications" } },
  Translator: { fields: ["pricing", "turnaround_time", "requirements", "deliverables", "notes"], hints: { requirements: "Source and target languages, manuscript format" } },
  Consultant: { fields: ["pricing", "turnaround_time", "requirements", "deliverables"], hints: { requirements: "Project stage and topics for consultation" } },
};

const fieldLabels: Record<Field, string> = {
  pricing: "Pricing or quote details (optional)",
  turnaround_time: "Estimated turnaround (optional)",
  requirements: "What you need from the client (optional)",
  deliverables: "What the client receives (optional)",
  notes: "Additional service details (optional)",
};
const placeholders: Record<Field, string> = {
  pricing: "e.g. Fixed price or custom quote",
  turnaround_time: "e.g. 7–10 days",
  requirements: "Share relevant project details",
  deliverables: "Describe the completed work",
  notes: "Any other details about this service",
};

export default function CommunityApplicationServicesEditor({
  roles,
  services,
  onChange,
}: {
  roles: CommunityLabel[];
  services: CommunityService[];
  onChange: (services: CommunityService[]) => void;
}) {
  const update = (role: CommunityLabel, patch: Partial<CommunityService>) =>
    onChange(updateApplicationService(services, role, patch));

  if (roles.length === 0) return <p className="rounded-xl border border-dashed border-[#D8C8C3] px-4 py-5 text-sm text-muted">Select one or more service roles above to add your details.</p>;

  return <div className="space-y-4">
    {roles.map((role) => {
      const service = services.find((item) => item.role_label === role);
      if (!service) return null;
      return <fieldset key={role} className="min-w-0 space-y-4 rounded-xl border border-[#E8DDD8] bg-[#FBF8F6] p-4 sm:p-5">
        <legend className="px-1 font-lora text-lg font-bold text-[#4A1421]">{role} service</legend>
        <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor={`service-name-${role}`}>Service name *</label>
            <input id={`service-name-${role}`} required maxLength={120} value={service.service_name} onChange={(event) => update(role, { service_name: event.target.value })} placeholder={`e.g. ${role} for Telugu books`} className={inputClass} />
          </div>
          {roleFields[role].fields.includes("pricing") && <div>
            <label className={labelClass} htmlFor={`service-pricing-${role}`}>{fieldLabels.pricing}</label>
            <select aria-label={`${role} pricing type`} value={service.pricing_type || ""} onChange={(event) => update(role, { pricing_type: (event.target.value || null) as CommunityPricingType | null })} className={`${inputClass} mb-2`}>
              <option value="">Pricing type (optional)</option>
              <option value="fixed">Fixed price</option>
              <option value="starting_from">Starting from</option>
              <option value="hourly">Hourly</option>
              <option value="custom_quote">Custom quote</option>
            </select>
            <input id={`service-pricing-${role}`} maxLength={160} value={service.pricing || ""} onChange={(event) => update(role, { pricing: event.target.value || null })} placeholder={placeholders.pricing} className={inputClass} />
          </div>}
          <div className="sm:col-span-2">
            <label className={labelClass} htmlFor={`service-description-${role}`}>Description *</label>
            <textarea id={`service-description-${role}`} required maxLength={1000} rows={3} value={service.description} onChange={(event) => update(role, { description: event.target.value })} placeholder={`Describe your ${role.toLowerCase()} service.`} className={inputClass} />
          </div>
          {roleFields[role].fields.filter((field) => field !== "pricing").map((field) => <div key={field} className={field === "notes" ? "sm:col-span-2" : ""}>
            <label className={labelClass} htmlFor={`service-${field}-${role}`}>{fieldLabels[field]}</label>
            {field === "notes" ? <textarea id={`service-${field}-${role}`} maxLength={1000} rows={2} value={service.notes || ""} onChange={(event) => update(role, { notes: event.target.value || null })} placeholder={roleFields[role].hints[field] || placeholders[field]} className={inputClass} /> : <input id={`service-${field}-${role}`} maxLength={field === "turnaround_time" ? 160 : 500} value={service[field] || ""} onChange={(event) => update(role, { [field]: event.target.value || null })} placeholder={roleFields[role].hints[field] || placeholders[field]} className={inputClass} />}
          </div>)}
        </div>
      </fieldset>;
    })}
  </div>;
}
