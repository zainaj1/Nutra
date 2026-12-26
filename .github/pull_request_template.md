## What and why

<!-- What changes for the user or for developers, and the ticket. -->

## How it was checked

- [ ] `npm run check` passes
- [ ] `npm run screenshots -- after` matches the baseline, or the differences are intended and described above
- [ ] Tried on a device or simulator, if native layout or behaviour changed

## Checklist

- [ ] Code is in the right feature; `src/app` holds only routes and layouts
- [ ] Screens contain no business logic or requests
- [ ] Refs, `active` flags and other guards around requests are intact; no mutation is retried automatically
- [ ] Responses are validated; 401 and expected failures are handled
- [ ] Accessibility roles, labels and states are intact
- [ ] Existing shared components and `studio` colours are used; meaningful numbers are named
- [ ] Behaviour changes have tests
- [ ] No secrets, debug output, dead code or unneeded dependency
