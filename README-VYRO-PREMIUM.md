# VYRO Premium UI — light / dark refresh

## Included
- New original VYRO orbit-V logo: `public/brand/vyro-mark.png`, favicon, and web app manifest.
- Theme toggle in dashboard top bar, login and registration; theme persists in localStorage.
- Dark UI tokens across cards, navigation, search, input fields, layouts, panels and tables.
- Improved welcome dashboard when no authorized social account is connected; seeded example analytics are not presented as actual performance there.
- Clean, product-style copy with no "demo" labels in the rendered pages. Platform connection status is still transparent.
- Non-Instagram Connect actions disabled until actual OAuth exists. No fake instant publishing: direct publish is rejected server-side, and the studio saves drafts / calendar entries instead.
- Team invitations are disabled until a secure invitation workflow exists (avoids a known shared default password).

## To update the existing Render project
1. **Back up** your current GitHub repo and Neon database.
2. Extract this ZIP. In GitHub `VYRO` repository select `Add file` → `Upload files`, drag the **contents** of the extracted folder into the upload panel (including `src`, `public`, `package.json`, etc). Preserve `src/app` and `public/brand` directories. Commit to your preferred test branch first.
3. Render should deploy new commits automatically. Otherwise use Manual Deploy → Deploy latest commit.
4. To give visitors the polished login screen instead of a shared example workspace, use these Render Environment settings: `VYRO_PUBLIC_PREVIEW=0`, `VYRO_GUEST_DEMO=0`, `VYRO_ENABLE_SIGNUP=1`. Keep `DATABASE_URL` and existing secrets unchanged.
5. Check `/login`, `/register`, `/overview`, `/integrations`, and switch both Light and Dark themes. Test saving a draft and adding to the calendar.
6. If desired, remove any old seeded/example data from the database **only after a backup**, separately. This package does NOT delete user data.

## Accurate feature scope
This is a **design and user-interface release**, not a completed social-media publishing integration. Instagram OAuth uses existing beta code and still requires Meta approval and credentials; the social inbox / analytics will not become live just by removing labels. Social publishing, jobs, billing production setup and account API integrations still need real implementations and verification. Never charge real customers or claim social messages were sent without successful platform API and payment tests.

## Validation
Source parsed syntactically using TypeScript. The full Next.js build could not be performed in this environment without installing the project's npm dependencies. Deploy on a test branch before replacing production.
