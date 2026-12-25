# Later: build spec

Dec 19, 2026 · @Arun

## Overview

Later is a personal web app for saving links (Instagram reels, YouTube videos and Shorts, any URL) into boards I create, then working through them as a to-do list. It is built for one person’s own links: each account sees only its own data, and boards can be shared by link. No AI, and it must run entirely on free tiers.

**The problem.** I save useful reels and videos, lose the context of why, and never go back to them.

**The solution.** I share a link from Instagram or YouTube into Later, give it a title, an optional note and a board. Later shows each board as To do / Done, opens the link in its own app when I tap it, asks if I’m done when I come back, and shows what I saved by day and month.

**Goals**

- Save a link from the share sheet in under 10 seconds, on iPhone and Android.
- Boards I create myself, including from the save screen.
- To do / Done per item, synced across iPhone, Android phone and Android tablet.
- Tapping an item opens it in Instagram or YouTube (a Safari hop on iPhone is acceptable).
- Calendar view of what was saved each day and month.
- Costs nothing to run.

**Non-goals for v1**

- No downloading or storing videos, thumbnails or captions. Only the link and my own text are stored.
- No AI categorisation or summaries.
- No App Store or Play Store release, no native app.
- No sharing boards. (Added after v1: see “Sharing”. Boards that several people edit together are still out.)

**Design reference:** [Later app mockups](https://claude.ai/artifact/Y9utp7x9US7yUpiFBok772), the “v2 · Later, soft 3D redesign” row (Home, Board, Calendar, Save sheet). Match its layout and style; the sample titles and numbers in it are placeholders.

## Tech stack and hosting

A single React web app, installed to the home screen as a PWA, backed by Firebase on the free Spark plan. There is no server code: the app talks to Firestore directly and security rules protect the data.

| Part | Choice | Notes |
| --- | --- | --- |
| App | React + TypeScript + Vite | React Router for screens |
| Styling | Plain CSS with CSS variables | Tokens in the Visual style section |
| Installable app | PWA via vite-plugin-pwa | Web manifest, service worker, icons; manifest includes `share_target` for Android |
| Sign-in | Firebase Authentication, Google provider | Try popup, fall back to redirect sign-in where popups fail (iOS home-screen apps) |
| Data | Cloud Firestore | Offline cache on (persistent local cache), real-time listeners for sync |
| Hosting | Firebase Hosting | Free `<project>.web.app` URL over HTTPS |
| Font | Geist (Google Fonts) | Fallback Inter, system sans |

**Hard constraints**

- Spark plan only: no Cloud Functions, no Cloud Storage, no paid APIs. All logic runs in the browser.
- Only links and my own text are stored. No scraping of Instagram or YouTube.
- The Firebase web config may live in the repo (it is not a secret); access is controlled by security rules.
- Must work in iPhone Safari, as an iPhone home-screen web app, and in Android Chrome (installed).

## Data model and security rules

All data sits under the signed-in user: `users/{uid}/boards/{boardId}` and `users/{uid}/items/{itemId}`. Items point to their board by id, so moving an item is a one-field update.

**boards**

| Field | Type | Notes |
| --- | --- | --- |
| name | string | Unique per user, case-insensitive |
| color | string | Hex from the board palette. Stored but not shown (see Visual style) |
| order | number | Position on Home |
| kind | string | Phase 7. `todo` or `collection`; missing means `todo` |
| tags | array | Phase 8. `{ id, name }` for each tag on this board; missing means none |
| shareId | string or null | Phase 9. Id of this board’s shared copy; missing means not shared |
| createdAt | timestamp | Server timestamp |

**items**

| Field | Type | Notes |
| --- | --- | --- |
| url | string | Normalised link (tracking params removed) |
| source | string | `instagram`, `youtube`, `youtube_short` or `other` |
| title | string | Mine; if empty, fall back to the shortened URL |
| note | string | Optional, mine |
| boardId | string | Board document id |
| tagIds | array of strings | Phase 8. Ids from the board’s `tags`; missing means none |
| done | boolean | Drives To do / Done |
| doneAt | timestamp or null | Set when marked done |
| opened | boolean | True once opened from Later (“Opened” label) |
| lastOpenedAt | timestamp or null | Last time opened from Later |
| openCount | number | Times opened from Later, for sorting only; never shown. Missing on older links: 1 if `opened`, else 0 |
| createdAt | timestamp | Server timestamp; drives Calendar |
| updatedAt | timestamp | Server timestamp |

**shares** (Phase 9), at the top level: `shares/{shareId}`

| Field | Type | Notes |
| --- | --- | --- |
| ownerId | string | The owner’s account id, so only they can change it. A random code, not a name or email |
| type | string | `board` (Phase 10 adds `group`) |
| name, kind, tags | | Copied from the board |
| withNotes | boolean | Whether notes are included |
| links | array | `{ url, title, note, tagIds }` in board order, up to 1,000 |
| updatedAt | timestamp | Server timestamp |

**Link rules**

- Source detection: `instagram.com` → instagram; `youtube.com/shorts/…` → youtube\_short; other `youtube.com` or `youtu.be` → youtube; anything else → other.
- Normalise before saving: strip `utm_*`, `igsh`, `si` and similar tracking parameters.
- Duplicate check: if the normalised URL already exists, show “Already saved in \<board>” with options to open it or save again.
- Deleting a board asks first, then either moves its items to another board or deletes them.

**Firestore security rules**

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null
        && request.auth.uid == uid;
    }
    match /shares/{shareId} {
      allow get: if true;       // anyone with the link
      allow list: if false;     // nobody can browse shares
      allow create, update, delete: // only the owner; see firestore.rules
    }
  }
}
```

The full rules, with the checks on what a share may contain, are in `firestore.rules`. Any Google account can sign in and gets its own separate data, which sharing relies on.

**Queries and indexes:** board view = items where `boardId == x` ordered by `createdAt` desc; calendar = items with `createdAt` within the month. Create any composite index Firestore asks for in its console error message.

## Screens and behaviour

Four main screens plus a small Settings screen, linked by a floating dark tab bar: Home, Calendar, + (add link) and Settings. The active tab is a light pill with icon and label; the others are plain icons. Cards fade into the ground colour behind the bar.

**Home** (`/`)

- Header: today’s date, large “Later” title, round Search and New board buttons.
- “Waiting for you” card: total to-do count as a big number, “+N done this week” chip, a bar strip of links saved per day over the last 30 days (today in lime), and a “Start weekly review” button that opens Calendar.
- Groups only, one card each; a group opens its boards. Boards in no group sit behind one “Other” card at the end (`/group/other`), shown only when there are any.
- With no groups yet, a boards grid instead: board name, to-do count as a big number, done progress bar. Last tile is “+ New board”.
- Search filters items by title and note across all boards, client-side.

**Board** (`/board/:id`)

- Back button, options menu (edit, tags, share, delete), board name, “done / total” count.
- To do / Done switch, then source filter chips: All, Instagram, YouTube, Shorts, Others (any other link, such as an article or a PDF).
- Item card: round checkbox on the left (outlined when to do, black with a lime tick when done), source and date line, “Opened” label if opened, title, note, and a black round arrow button that opens the link.
- Tapping the checkbox toggles `done` immediately, with a short undo toast.
- Long-press or swipe on a card: move to another board, edit title or note, delete.

**Calendar** (`/calendar`)

- Month grid (Monday first) with a month switcher. Days with saved items are filled with neon: light for one link, stronger for two, full for three or more, with a small key below. Today has a black ring; future days are plain.
- Two stat cards: saved this month (with number of boards) and done this month (with progress bar).
- Tapping a day lists that day’s items; “See all \<month>” lists the whole month, newest first. Items use the same card, checkbox and open button as Board.

**Save** (`/save`)

- Opens from the share sheet or the + tab. Shows the link with its detected source, Title, optional Note, board chips, inline “+ New board” (name field + Create), and a big “Save to \<board>” button.
- The last used board is preselected. Save writes the item and returns to Home (or closes, when opened from the iPhone Shortcut) with a “Saved to \<board>” toast.

**Settings** (`/settings`)

- Signed-in account and sign out, manage boards (reorder, edit, delete), a theme picker, export all data as JSON, and the YouTube “open directly” toggle (see Opening links).

## Saving links

Every way of saving ends on the same `/save` page, which reads the link from the query string: `/save?url=…&title=…&text=…`. If the URL is missing, take the first `http(s)` link found in `text` (many apps share the link inside the text). If I’m not signed in, sign in first and then return to the same `/save` URL.

**Android (installed web app)**

The web manifest registers Later as a share target, so it appears in the Android share sheet after installing from Chrome:

```json
"share_target": {
  "action": "/save",
  "method": "GET",
  "params": { "title": "title", "text": "text", "url": "url" }
}
```

**iPhone (Shortcut)**

iOS doesn’t let web apps appear in the share sheet, so a Shortcut does it. Steps to create it in the Shortcuts app:

1. New shortcut, named “Save to Later”. In its details, turn on **Show in Share Sheet** and set it to receive **URLs** and **Text**.
2. Action **Get URLs from Input** (from Shortcut Input).
3. Action **Get Item from List**: First Item.
4. Action **URL Encode** the result.
5. Action **Open URLs**: `https://<project>.web.app/save?url=` followed by the encoded URL variable.

The page opens in Safari, not the home-screen app, because iOS gives them separate storage. Sign in once in Safari as well as in the home-screen app.

**Manual add**

The + tab opens `/save` with an empty link field and a Paste button.

## Opening links and the done prompt

Opening a link never marks it done. Later records that I opened it, and asks when I come back.

1. Tapping the arrow on an item sets `opened = true` and `lastOpenedAt = now` in Firestore, adds one to `openCount` (unless it was opened less than a minute ago), saves the item id as `lastOpenedId` in local storage, then opens the link.
2. Open the normal `https://` link in a new tab or window. On iPhone this goes through Safari, which offers “Open in YouTube / Instagram”; that one extra tap is accepted for v1.
3. When the page becomes visible again (`visibilitychange`), and `lastOpenedId` is set, less than 12 hours old and the item is not done, show a bar above the tab bar: “Done with “\<title>”?” with **Not yet** and **Mark done**.
4. Either button clears `lastOpenedId`. Mark done sets `done = true` and `doneAt = now`.
5. The checkbox still works at any time, with or without opening the link.

**Optional: open YouTube directly.** Behind a Settings toggle (off by default), rewrite YouTube links to the `youtube://` scheme on iOS, falling back to the normal link if the app doesn’t open. Test on a real iPhone before turning it on by default. Instagram keeps the normal link.

## Desktop browser

The same app runs in any desktop browser at `https://getlater.web.app`, signed in with the same Google account and synced live with the phones.

- **Under 700 px (phones):** one column, with the floating tab bar.
- **700 px and up (tablets):** same screens and tab bar; groups, boards and links in two or more columns; sheets open in the middle of the screen.
- **1024 px and up (desktop, most tablets held sideways):** a side menu replaces the tab bar: Home, Calendar, Add link, Settings, then the groups with their counts (not their boards). The calendar sits beside its links. From 1240 px, “Waiting for you” sits beside the groups and Settings has two columns.
- Save, the weekly review and sign-in stay in one narrow column. With a mouse, each link shows a pencil on hover instead of long-press.
- **Saving:** the + tab with a paste field. Nice-to-have: pressing Ctrl/Cmd+V on Home with a link on the clipboard opens `/save` with it filled in.
- **Opening:** links open in a new tab (`target="_blank"`, `rel="noopener"`). The done prompt uses the same `visibilitychange` logic when I return to the Later tab.
- **Installing:** Chrome and Edge offer “Install app” from the web manifest, giving Later its own window and dock or taskbar icon.

**Later (v2)**

- Bookmarklet: a bookmark-bar button that opens the save page for the current tab:

```js
javascript:window.open('https://getlater.web.app/save?url='+encodeURIComponent(location.href)+'&title='+encodeURIComponent(document.title))
```

## Visual style

A light “soft 3D” look: raised cards and buttons, pressed-in fields and tracks, big bold numbers, black for primary actions and one lime accent. No gradients and no emoji.

| Token | Value | Used for |
| --- | --- | --- |
| Ground | #E9E9E6 | Page background |
| Card | #F8F8F6 | Raised cards |
| Knob | #FFFFFF | Round buttons, unselected chips |
| Well | #E2E2DE | Inputs, switches, progress tracks |
| Ink | #141416 | Primary text, primary buttons, tab bar |
| Muted text | #5E5E66 | Secondary text (passes 4.5:1 on Ground) |
| Lime accent | #D6F84C | Ticks, “Opened” label, today, key button highlight |
| Soft lime | #EBF8B0 | Tag labels on links |
| Calendar shades | #EAF7B2, #D9F25F, #BFE61C | One, two, and three or more links saved that day |

**Depth recipes**

```css
.raise { background:#F8F8F6; border:1px solid rgba(255,255,255,.9);
  box-shadow: inset 0 1px 0 #fff, 0 16px 30px -18px rgba(24,24,28,.4), 0 2px 6px rgba(24,24,28,.06); }
.knob  { background:#fff;
  box-shadow: inset 0 1px 0 #fff, inset 0 -2px 0 rgba(24,24,28,.06), 0 8px 16px -8px rgba(24,24,28,.4), 0 1px 2px rgba(24,24,28,.1); }
.well  { background:#E2E2DE;
  box-shadow: inset 0 2px 5px rgba(24,24,28,.14), inset 0 -1px 0 rgba(255,255,255,.9); }
.ink   { background:#141416;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.16), 0 12px 24px -12px rgba(0,0,0,.7); }
```

**Type and shape**

- Geist throughout. Screen titles 40–44 px bold, tracking −0.04em. Big numbers 44–76 px semibold, tracking −0.045em. Body 13–16 px.
- Radii: cards 22–28 px, chips and buttons fully round, inputs 16 px.
- Touch targets at least 44 px. Respect reduced-motion settings for any animation.
- Motion: a tapped group or board grows into its page and shrinks back on return; cards arrive one by one the first time a page is opened; ticking a link sweeps neon across it and folds it away; the tab highlight glides; a saved link drops into its group on Home. Each takes about half a second, up to 0.8 s for the drop. A tap during a page change or the theme switch ends it and still counts. Built with the browser’s own animations (view transitions, Web Animations), with no library; browsers without view transitions change pages at once.
- Hide scrollbars inside the app; content scrolls under the floating tab bar and fades out behind it, with enough bottom padding to clear it.

## Board types (Phase 7)

Some boards are worked through (AI, PC). Others are kept to come back to (Mobility, Recipes), and “done” means nothing there. Each board is one of two types:

| | To-do list | Collection |
| --- | --- | --- |
| Board page | To do / Done switch, round checkboxes | One list, no switch or checkboxes |
| Order | To do: pinned, then newest. Done: last done first | Pinned, then newest |
| Count in the header | “2 / 6 done” | “24 links” |
| Board tile | To-do count and progress bar | Number of links, no progress bar |
| Settings row | “4 to do · 2 done” | “24 links” |
| “Waiting for you” and “done this week” on Home | Counted | Not counted |
| 30-day strip on Home | Counted | Counted (it shows saves) |
| Weekly review | Included | Skipped |
| “Done with …?” prompt | Shown on return | Never shown |
| Calendar: days, shades, “Saved in” | Counted | Counted |
| Calendar: “Done in” and its progress bar | Counted | Not counted |
| Search, pins, “Opened” label, export | Yes | Yes |

**Choosing the type**

- The board form (new and edit) has a “Type” choice with two options: **To-do list** (“Tick links off as you finish them”) and **Collection** (“Keep links to come back to”). New boards start as To-do list. The inline new-board panel on the save screen has the same choice.
- The options menu item becomes “Edit board”.
- Existing boards have no `kind`, so they stay to-do lists until changed. No data migration.

**Rules**

- Changing the type never changes a link. `done` and `doneAt` are kept but ignored while the board is a collection, and come back if it becomes a to-do list again.
- Links in a collection have no checkbox anywhere, including Calendar and search results, and are never dimmed as done.
- Moving a link keeps its `done` value; the new board’s type decides whether it shows.
- Group card and group page: the to-do count and progress bar use only the group’s to-do lists. A group with only collections shows its number of links and no progress bar.
- The “Already saved” notice on the save screen doesn’t mention done for a link in a collection, and opens the board without the Done view.
- The export includes each board’s `kind`.

## Tags (Phase 8)

Tags split a growing board into areas, such as Hips, Lower body and Back on Mobility. They belong to one board and work on both board types. A link can have several.

**On the board**

- A row of tag chips: All, then the board’s tags with their link counts, most used first, then “+” to add one. One chip is active at a time. Counts follow the current To do / Done view and source filter.
- The chip row appears once the board has a tag. Until then the board looks as it does now, and the options menu has “Add tags”.
- With tags, the source filter (Instagram, YouTube, Shorts, Others) moves into one small button, so there is only one row of chips.
- **Group by tag** switch: collapsible sections, one per tag with its count, then “No tag”. Empty sections are hidden, and the sections replace the chip row. The first section starts open. A link with two tags appears in both sections and is still one link. The switch and the open sections are remembered per board on this device.
- Cards show their tags as small labels. All tag labels are soft lime; tags have no colour of their own.

**Adding tags to links**

- The save screen and the edit sheet show the chosen board’s tags as chips, plus “+ New tag”. Tags are optional.
- On the save screen, a tag is preselected when its name is in the title. Matching ignores case and a final “s” (“hip” matches Hips) and uses whole words only. No AI and no synonyms. A preselected tag can be tapped off, and stays off.

**Rules**

- Tag names are unique within a board, ignoring case, up to 24 characters.
- “Manage tags” in the options menu renames and deletes. Deleting a tag asks first, removes it from its links and never deletes a link.
- Moving a link to another board keeps the tags whose names also exist there and drops the rest. The undo restores them.
- Search also matches tag names. The export includes tags.

**Not in this phase:** tagging several links at once, tags shared between boards, tags inside tags.

## Sharing (Phases 9 and 10)

Send someone a board, or a whole group, as a link. They can look through it without signing in, and add their own copy to their Later.

A share is a copy, not the live board. My own boards stay private to my account, and the link opens only the copy.

**Sharing a board (Phase 9)**

- “Share board” in the board’s options menu opens a sheet. Nothing is shared until I tap **Create link**.
- The link is `https://getlater.web.app/shared/<id>`, with a random 20-character id. Anyone who has the link can open it, and it can be forwarded.
- **Shared:** board name, type, tags, and each link with its title and tags, in board order (pinned first, then newest).
- **Never shared:** my name and email, the group, done, opened and open counts, pins, and dates.
- **Notes** are left out unless I switch on “Include my notes” for that board. Switching it off removes them from the shared copy at once.
- Once shared, the sheet has the link with Copy, **Send link** (the phone’s share menu; hidden where there isn’t one) and **Stop sharing**. The board’s header says “Shared”.
- **Update shared link** appears when the board differs from its copy, and says what changed. The link stays the same.
- Stop sharing deletes the copy, so the link stops working. So does deleting the board. Copies people have already added are theirs and stay.
- An empty board can’t be shared. Creating, updating and stopping need a connection.

**Opening a shared link** (`/shared/:id`)

- View only, no sign-in, no tab bar: “Shared board”, the name, the number of links, tag chips that filter, and the links. Tapping a link opens it.
- Links are cleaned and checked again on opening; anything that isn’t a web link is dropped.
- **Add to my Later** signs in first if needed, then asks for a name and a group (existing, new or none). If the name is taken, “Japan 2” is suggested.
- The copy keeps the type, tags, order and any shared notes. Every link starts as not done and not opened, and is saved today. The two boards are not connected afterwards.
- On my own shared link, the button opens my board instead.
- If the link was stopped or is wrong: “This link no longer works”.

**Sharing a group (Phase 10)**

- “Share group” on the group page, with the same sheet. One link covers the group’s name, icon and all its boards.
- Opening it lists the boards. Tapping one shows it as in Phase 9.
- Every board starts ticked; untick the ones not wanted, then **Add 2 boards**. They arrive in a new group with the same name, or in an existing group they choose.

**Not in these phases:** editing a board together, copies that update by themselves, seeing who opened a link, and link previews with the board’s name (that needs a server).

## Build phases

Build in six small phases. Finish each one, deploy it, and check it on the real iPhone before starting the next.

1. **Scaffold.** Vite + React + TypeScript project, Firebase SDK with the web config, Firebase Hosting set up, a placeholder Home page deployed.
   - Check: `https://<project>.web.app` loads on the iPhone and the laptop.
2. **Core data.** Google sign-in, create/rename/delete boards, add a link manually, board view with To do / Done and the checkbox, Firestore rules deployed.
   - Check: add a link on the laptop and see it appear on the iPhone within a few seconds; signed out, no data is readable.
3. **Install and open.** PWA manifest, icons and service worker; opening links; the “Opened” label; the “Done with this?” prompt.
   - Check: added to the iPhone home screen, it opens full-screen; tapping a YouTube and an Instagram item lands in those apps (via Safari is fine); the prompt shows on return.
4. **Share flows.** The `/save` page with board chips and inline new board; Android `share_target`; the iPhone Shortcut; duplicate check.
   - Check: share a reel from Instagram on the iPhone and a YouTube video on Android; each is saved in under 10 seconds.
5. **Calendar and Home stats.** Calendar month grid with saved days marked, day and month lists, stat cards; Home “Waiting for you” card, bar strip and search.
   - Check: counts match the items in Firestore; switching months works.
6. **Polish.** Full soft-3D styling from the Visual style section, empty states, undo toast, Settings with JSON export, offline behaviour.
   - Check: screens match the mockup; the app opens and shows boards with no network; in a 1440 px desktop browser the layout stays centred and readable.

Phases 1–6 are built. Added since, outside the phases: pin to top, a weekly review screen (`/review`) and board groups (`users/{uid}/groups`, with `groupId` on each board). The app uses only black, white, grey and neon: groups and boards no longer have visible colours, selected chips are black with neon text, and progress bars are neon on black. Settings has two more themes. Citrus: cream and forest green, with yellow in place of neon and orange for “Waiting for you” and the calendar’s saved days. Midnight: pale lavender and near-black, with mint in place of neon and indigo where Citrus has orange. Neon is the default, and the choice is remembered on that device. The groups’ and boards’ saved colours are kept in the data. Tapping the “Later” title on Home switches a dark look on or off, spreading from the title like a splash of water (1.5 s). It is meant to be hidden, so nothing in the app points to it; the choice is remembered on that device. Collections can be sorted by Newest (the default) or Most opened: pinned links first, then by `openCount`, latest opened and newest. The choice is remembered per board on that device.

7. **Board types.** (Built.) To-do list or Collection for each board, and every count that depends on it. See “Board types”.
   - Check: switch Mobility to a collection. Its checkboxes go, “Waiting for you” drops by its to-do count and the weekly review skips it. Switch it back and anything done is still done.
8. **Tags.** (Built.) Tag chips, Group by tag, tags when saving and editing, and managing tags. See “Tags”.
   - Check: add Hips to Mobility and tag both hip reels; the chip shows only those two; a new link titled “Hip stretch” has Hips preselected; deleting the tag keeps the links.
9. **Share a board.** (Built.) The share sheet, the shared page and adding a copy. See “Sharing”.
   - Check: share Japan and open the link in a private tab: it shows without signing in, with no notes. Add it from another Google account into a new group; ticking a link there changes nothing on mine. Stop sharing, and the link no longer works.
10. **Share a group.** One link for a group and its boards. See “Sharing”.
   - Check: share Travel, untick one board while adding, and only the others arrive.

## Setup and working with Claude Code

About 30 minutes of setup before Phase 1.

- [ ] Firebase project created on the free Spark plan (no billing account)
- [ ] Authentication → Google sign-in enabled
- [ ] Firestore database created in production mode (a nearby region such as asia-south1)
- [ ] Web app registered and its config snippet copied
- [ ] Node.js LTS installed, Firebase CLI installed (`npm install -g firebase-tools`) and `firebase login` done
- [ ] Claude Code installed and signed in
- [ ] GitHub repo cloned locally

**Using this spec with Claude Code**

1. Export this doc as Markdown and save it in the repo as `docs/SPEC.md`.
2. Add a short `CLAUDE.md`: “Read docs/SPEC.md. Spark plan only: no Cloud Functions, no Cloud Storage. Build one phase at a time and stop for me to test.”
3. Start each phase with a prompt like: “Implement Phase 2 from docs/SPEC.md. Show me the plan first, then build it, deploy to Firebase Hosting and tell me what to test.”
4. After testing, commit, then move to the next phase.
