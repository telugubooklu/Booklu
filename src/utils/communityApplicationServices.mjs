/** @typedef {import("./community").CommunityLabel} CommunityLabel */
/** @typedef {import("./community").CommunityService} ApplicationService */

/** @param {CommunityLabel[]} selectedRoles @param {ApplicationService[]} services @param {CommunityLabel} role */
export function toggleApplicationRole(selectedRoles, services, role) {
  if (selectedRoles.includes(role)) {
    return {
      selectedRoles: selectedRoles.filter((item) => item !== role),
      services: services.filter((service) => service.role_label !== role),
    };
  }

  const roleHasService = services.some((service) => service.role_label === role);
  return {
    selectedRoles: [...selectedRoles, role],
    services: roleHasService ? services : [...services, createEmptyService(role)],
  };
}

/** @param {ApplicationService[]} services @param {CommunityLabel} role @param {Partial<ApplicationService>} changes */
export function updateApplicationService(services, role, changes) {
  return services.map((service) => service.role_label === role ? { ...service, ...changes } : service);
}

/** @param {CommunityLabel} role */
function createEmptyService(role) {
  return {
    role_label: role,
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
