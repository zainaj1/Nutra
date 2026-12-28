/** A new device, or two-step verification: the user also has to enter an emailed code. */
export function needsSignInCode(status: string) {
    return status === 'needs_client_trust' || status === 'needs_second_factor';
}
