"use client";

import { Plus, Trash2 } from "lucide-react";
import { CommunityPricingType, CommunityService } from "@/utils/community";

const inputClass =
  "w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-foreground placeholder:text-muted/70 focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand";
const labelClass = "mb-1.5 block text-xs font-semibold text-foreground";

function emptyService(role: string): CommunityService {
  return {
    role_label: role || null,
    service_name: "",
    description: "",
    pricing: null,
    pricing_type: null,
    turnaround_time: null,
    requirements: null,
    deliverables: null,
    notes: null,
  };
}

export default function CommunityServicesEditor({
  services,
  onChange,
  roles,
  defaultRole = "",
  inputClassName = inputClass,
}: {
  services: CommunityService[];
  onChange: (services: CommunityService[]) => void;
  roles: readonly string[];
  defaultRole?: string;
  inputClassName?: string;
}) {
  const update = (index: number, patch: Partial<CommunityService>) => {
    onChange(services.map((service, i) => (i === index ? { ...service, ...patch } : service)));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <p className="max-w-xl text-xs leading-relaxed text-muted">
          Add one entry for each service you offer. Pricing, timelines and other details are optional.
        </p>
        <button
          type="button"
          onClick={() => onChange([...services, emptyService(defaultRole || "")])}
          disabled={services.length >= 12}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-brand/25 bg-brand/5 px-3.5 py-2 text-sm font-semibold text-brand hover:bg-brand/10 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" /> Add service
        </button>
      </div>

      {services.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D8C8C3] bg-[#FBF8F6] px-4 py-6 text-center text-sm text-muted">
          No services added yet. Add a service to describe what you offer.
        </div>
      ) : (
        <div className="space-y-4">
          {services.map((service, index) => (
            <fieldset key={service.id || index} className="min-w-0 space-y-4 rounded-xl border border-[#E8DDD8] bg-[#FBF8F6] p-4 sm:p-5">
              <legend className="sr-only">Service {index + 1}</legend>
              <div className="flex items-center justify-between gap-3">
                <span className="font-lora text-lg font-bold text-[#4A1421]">Service {index + 1}</span>
                <button
                  type="button"
                  onClick={() => onChange(services.filter((_, i) => i !== index))}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-[#8C2F39] hover:bg-[#8C2F39]/8"
                  aria-label={`Remove service ${index + 1}`}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>

              <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor={`service-name-${index}`}>Service name *</label>
                  <input id={`service-name-${index}`} required maxLength={120} value={service.service_name} onChange={(e) => update(index, { service_name: e.target.value })} placeholder="e.g. Telugu book proofreading" className={inputClassName} />
                </div>
                <div>
                  <label className={labelClass} htmlFor={`service-role-${index}`}>Related role *</label>
                  <select id={`service-role-${index}`} required value={service.role_label || ""} onChange={(e) => update(index, { role_label: e.target.value || null })} className={inputClassName}>
                    <option value="">Select a role</option>
                    {roles.map((role) => <option key={role} value={role}>{role}</option>)}
                  </select>
                  <p className="mt-1 text-[11px] leading-snug text-muted">Also select this role in Role / Labels for the profile.</p>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass} htmlFor={`service-description-${index}`}>Short description *</label>
                  <textarea id={`service-description-${index}`} required maxLength={1000} rows={2} value={service.description} onChange={(e) => update(index, { description: e.target.value })} placeholder="What is included in this service?" className={inputClassName} />
                </div>
                <div>
                  <label className={labelClass} htmlFor={`service-pricing-type-${index}`}>Pricing type</label>
                  <select id={`service-pricing-type-${index}`} value={service.pricing_type || ""} onChange={(e) => update(index, { pricing_type: (e.target.value || null) as CommunityPricingType | null })} className={inputClassName}>
                    <option value="">Not specified</option>
                    <option value="fixed">Fixed price</option>
                    <option value="starting_from">Starting from</option>
                    <option value="hourly">Hourly</option>
                    <option value="custom_quote">Custom quote / Contact for pricing</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass} htmlFor={`service-pricing-${index}`}>Price (optional)</label>
                  <input id={`service-pricing-${index}`} maxLength={160} value={service.pricing || ""} onChange={(e) => update(index, { pricing: e.target.value || null })} placeholder="e.g. ₹2,500 per 1,000 words" className={inputClassName} />
                </div>
                <div>
                  <label className={labelClass} htmlFor={`service-turnaround-${index}`}>Turnaround time (optional)</label>
                  <input id={`service-turnaround-${index}`} maxLength={160} value={service.turnaround_time || ""} onChange={(e) => update(index, { turnaround_time: e.target.value || null })} placeholder="e.g. 7–10 days" className={inputClassName} />
                </div>
                <div>
                  <label className={labelClass} htmlFor={`service-requirements-${index}`}>Client requirements (optional)</label>
                  <input id={`service-requirements-${index}`} maxLength={500} value={service.requirements || ""} onChange={(e) => update(index, { requirements: e.target.value || null })} placeholder="What should the client provide?" className={inputClassName} />
                </div>
                <div>
                  <label className={labelClass} htmlFor={`service-deliverables-${index}`}>Deliverables (optional)</label>
                  <input id={`service-deliverables-${index}`} maxLength={500} value={service.deliverables || ""} onChange={(e) => update(index, { deliverables: e.target.value || null })} placeholder="What will the client receive?" className={inputClassName} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass} htmlFor={`service-notes-${index}`}>Additional notes (optional)</label>
                  <textarea id={`service-notes-${index}`} maxLength={1000} rows={2} value={service.notes || ""} onChange={(e) => update(index, { notes: e.target.value || null })} className={inputClassName} />
                </div>
              </div>
            </fieldset>
          ))}
        </div>
      )}
    </div>
  );
}
