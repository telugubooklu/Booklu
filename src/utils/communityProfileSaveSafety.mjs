export function canSaveCommunityProfile(profileId, bookLinksLoaded, servicesLoaded) {
  return !profileId || (bookLinksLoaded && servicesLoaded);
}
