import assert from "node:assert/strict";
import test from "node:test";
import { canSaveCommunityProfile } from "../src/utils/communityProfileSaveSafety.mjs";
import { toggleApplicationRole, updateApplicationService } from "../src/utils/communityApplicationServices.mjs";

test("an empty successful services result still allows saving", () => {
  assert.equal(canSaveCommunityProfile("profile-id", true, true), true);
});

test("a failed services query blocks saving an existing profile", () => {
  assert.equal(canSaveCommunityProfile("profile-id", true, false), false);
});

test("a failed book-link query also blocks replacement saves", () => {
  assert.equal(canSaveCommunityProfile("profile-id", false, true), false);
});

test("a new profile does not depend on pre-existing relationship queries", () => {
  assert.equal(canSaveCommunityProfile(undefined, false, false), true);
});

test("each selected role receives an independent blank service entry", () => {
  const first = toggleApplicationRole([], [], "Editor");
  const second = toggleApplicationRole(first.selectedRoles, first.services, "Translator");

  assert.deepEqual(second.selectedRoles, ["Editor", "Translator"]);
  assert.deepEqual(second.services.map((service) => service.role_label), ["Editor", "Translator"]);
  assert.equal(second.services[0].service_name, "");
  assert.equal(second.services[1].service_name, "");
});

test("editing one role service leaves other role details unchanged", () => {
  const services = [
    { role_label: "Editor", service_name: "Editing", description: "Books", pricing: null, pricing_type: null, turnaround_time: null, requirements: null, deliverables: null, notes: null },
    { role_label: "Translator", service_name: "Translation", description: "Telugu to English", pricing: null, pricing_type: null, turnaround_time: null, requirements: null, deliverables: null, notes: null },
  ];

  const updated = updateApplicationService(services, "Editor", { description: "Developmental editing" });
  assert.equal(updated[0].description, "Developmental editing");
  assert.equal(updated[1].description, "Telugu to English");
});

test("removing a selected role removes its unsaved service data", () => {
  const services = [
    { role_label: "Editor", service_name: "Editing", description: "Unsaved editor details", pricing: null, pricing_type: null, turnaround_time: null, requirements: null, deliverables: null, notes: null },
    { role_label: "Translator", service_name: "Translation", description: "Keep this", pricing: null, pricing_type: null, turnaround_time: null, requirements: null, deliverables: null, notes: null },
  ];
  const next = toggleApplicationRole(["Editor", "Translator"], services, "Editor");

  assert.deepEqual(next.selectedRoles, ["Translator"]);
  assert.deepEqual(next.services.map((service) => service.role_label), ["Translator"]);
});
