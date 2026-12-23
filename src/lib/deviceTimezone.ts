// The diner stands at the outlet and the API does not send its zone, so the
// phone's zone is the outlet's; the kit default (Jakarta) would be wrong in WITA/WIT.
export const DEVICE_TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;
