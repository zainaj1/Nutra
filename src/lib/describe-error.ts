/** Text for the user about a failed request. API modules throw errors that are already written for them. */
export function describeError(error: unknown): string {
    // fetch rejects with a TypeError when it cannot reach the server.
    if (error instanceof TypeError) return 'Could not connect. Check your connection and try again.';
    return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
