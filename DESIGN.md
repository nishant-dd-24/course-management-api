# Design brief: Course Management web app (`frontend/`, tokens in `frontend/src/tokens.css`)

- **Product:** browser client for the course API. Audience: students, instructors, admins. Platform: web, 320 px and up. Surface: tool; only the sign-in panel is branded.
- **Top tasks:** student: when a term opens, find a course with free seats and enroll. Instructor: when a course changes, edit it and see who enrolled. Admin: when staff change, correct a role or deactivate an account.
- **Direction:** a printed course register. Hairline-ruled rows on cool ledger paper, ink-navy text, one blue taken from the logo, titles set as bold catalogue headwords with seat counts in a right-hand column.
- **Layout:** shared header, then one ruled list per page: `title + description | seats | action`; below 1024 px the columns stack in that order. No cards.
- **Type:** Besley (a Clarendon, the style cut for headwords in reference books) for titles; Atkinson Hyperlegible Next for text, because IDs and emails need distinct I/l/1 and O/0. Steps 13, 14, 16, 19, 24, 32 px, display 40-68.
- **Color:** canvas, surface, raised, line, ink, ink-muted, accent, all tinted to hue 258; danger, success, warning for state only, always with words. Dark is its own palette and follows the OS.
- **Shape and spacing:** radius 4 px controls, 8 px dialogs and toasts; shadow only on those two. 4 px base unit.
- **Motion:** dialogs and toasts fade and rise 8 px in 180 ms ease-out because the user caused them; nothing moves under reduced motion.
- **Icons:** Lucide at 16-20 px, only for close, loading, state and create. **Voice:** say what happened and what to do next; verb plus object.
- **Defaults rejected:** zinc and blue-500 to logo-tinted tokens; unloaded Inter to the pair above; card grid to ruled rows, since seats and titles are compared down a column; invented dashboard metrics to totals from the API.
- **Allowed exceptions:** no theme switch, the OS setting decides (a switch would be a new feature).
