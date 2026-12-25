<p align="center">
  <img src="public/favicon.svg" width="88" alt="Later logo">
</p>

<h1 align="center">Later</h1>

<p align="center">
  Save links now, work through them later.
</p>

<p align="center">
  <a href="https://github.com/aruntharapurath/Later/actions/workflows/build.yml"><img src="https://github.com/aruntharapurath/Later/actions/workflows/build.yml/badge.svg" alt="Build status"></a>
</p>

Later is a personal "watch later" web app. Share a reel, a video or any other link into it, say why you saved it, and pick a board. Each board is either a to-do list you work through or a collection you come back to, and tags keep a big board easy to browse.

It installs to the home screen on iPhone, Android and desktop, syncs between devices, and runs entirely on Firebase's free plan.

<p align="center">
  <img src="docs/media/walkthrough.gif" width="300" alt="Walkthrough: saving a shared reel with a suggested tag and watching it drop into its group, browsing a collection by tag, marking a link done, then the calendar and weekly review">
</p>

<p align="center">
  <a href="docs/media/walkthrough.mp4">Watch the walkthrough in higher quality (MP4, 30 seconds)</a>
</p>

## Screens

| Home | Group | Board |
| :---: | :---: | :---: |
| <img src="docs/media/home.png" width="240" alt="Home: links waiting, a 30-day chart and the groups"> | <img src="docs/media/group.png" width="240" alt="Learn group with its AI and PC boards"> | <img src="docs/media/board.png" width="240" alt="AI board with to-do links and source filters"> |
| What's waiting, and your groups | The boards inside a group | To do and Done, filtered by source |

| Collection | Group by tag | Board type |
| :---: | :---: | :---: |
| <img src="docs/media/collection.png" width="240" alt="Mobility collection with tag chips for Hips, Lower body and Back, and no checkboxes"> | <img src="docs/media/group-by-tag.png" width="240" alt="Mobility collection split into sections that open and close, one per tag"> | <img src="docs/media/board-type.png" width="240" alt="New board form with a choice of To-do list or Collection"> |
| Links to keep, filtered by tag | The same board in sections | To-do list or collection |

| Save | Done prompt | Weekly review |
| :---: | :---: | :---: |
| <img src="docs/media/save.png" width="240" alt="Save screen with the Mobility board chosen and the Hips tag suggested from the title"> | <img src="docs/media/done-prompt.png" width="240" alt="Prompt asking whether you are done with the link you opened"> | <img src="docs/media/review.png" width="240" alt="Weekly review showing one link with Delete, Keep and Done"> |
| Board, and tags suggested from the title | Asks when you come back from a link | One link at a time |

| Calendar | Settings | Sign in |
| :---: | :---: | :---: |
| <img src="docs/media/calendar.png" width="240" alt="Month calendar with days shaded neon by how many links were saved"> | <img src="docs/media/settings.png" width="240" alt="Settings with the account, a theme picker, groups and boards"> | <img src="docs/media/sign-in.png" width="240" alt="Sign-in screen with a Google button"> |
| What you saved, day by day | Themes, boards, export data | Google sign-in |

### On bigger screens

| Desktop | Tablet |
| :---: | :---: |
| <img src="docs/media/desktop.png" width="560" alt="Home on a desktop: a side menu with the groups, links waiting, and the groups in two columns"> | <img src="docs/media/tablet.png" width="250" alt="Home on a tablet: links waiting, with the groups in two columns below"> |
| A side menu with your groups | Two columns, with the same menu as on a phone |

### Themes

| Neon | Citrus | Midnight |
| :---: | :---: | :---: |
| <img src="docs/media/home.png" width="240" alt="Home in Neon: light grey and black with bright lime"> | <img src="docs/media/theme-citrus.png" width="240" alt="Home in Citrus: cream and forest green, with an orange card and yellow details"> | <img src="docs/media/theme-midnight.png" width="240" alt="Home in Midnight: pale lavender and near-black, with an indigo card and mint details"> |
| The default | Cream, green and orange | Lavender, indigo and mint |

The screenshots and recording use sample data.

## Features

- **Save from the share sheet.** Android shares straight to the installed app; iPhone uses a Shortcut. You can also paste a link by hand.
- **Any web link.** Instagram, YouTube and Shorts each have a filter. Articles, online PDFs and everything else are under Others.
- **Clean links.** Tracking parameters are removed, and Later tells you if you've already saved a link.
- **Boards and groups.** Put boards such as AI and PC inside a group such as Learn, with an icon for each group.
- **To-do lists and collections.** Choose per board. To-do lists have To do and Done; collections have nothing to tick off. You can switch at any time.
- **Tags.** Split a board into areas such as Hips and Back, then filter by tag or group the board into sections. Later suggests a tag when its name is in the title.
- **Share a board or a group.** Send anyone a link to a copy. They can look through it without signing in, and add it, or just some of a group's boards, to their own Later. Your notes stay out unless you include them, and you can stop sharing at any time.
- **Pin and undo.** Keep important links at the top, and undo mistakes.
- **"Done with this?" prompt.** Opening a link never marks it done. On a to-do list, Later asks when you come back.
- **Weekly review.** Go through the past week's to-do links one by one: done, keep or delete.
- **Calendar and search.** Find links by the day you saved them, or by title, note and tag.
- **Friends.** Add someone with a link that works once. They see the name and drawn character you choose, never your email or photo.
- **Boards together.** Fill a board with up to 10 people. Everyone adds links, and each person ticks off their own. Your own boards stay private.
- **Done together.** See who has finished a link, celebrate when everyone has, and keep a weekly streak. No points or rankings.
- **Four themes.** Pick Neon, Citrus, Midnight or a snowy Christmas in Settings, and all your devices follow.
- **Phone, tablet and desktop.** The layout adapts to the screen, from one column on a phone to a side menu on a desktop.
- **Works offline.** Changes sync when you're back online.
- **Your data stays yours.** Export everything as JSON at any time.

Later stores only links and your own text. It doesn't download videos, thumbnails or captions.

## Install and share

Open the app in a browser and sign in, then:

| Device | Install | Share a link to Later |
| --- | --- | --- |
| iPhone | Safari → Share → **Add to Home Screen** | Set up the **Save To Later** Shortcut once: [step-by-step guide (PDF)](docs/iphone-shortcut-guide.pdf) |
| Android | Chrome → menu → **Install app** | Choose **Later** in the share sheet |
| Desktop | Chrome or Edge → **Install app** | Press Ctrl/Cmd+V on Home with a link copied |

On iPhone, the Shortcut opens Later in Safari, which keeps its own sign-in. Sign in once there as well.

## How it works

```mermaid
flowchart LR
  A[Share sheet or paste] --> B[Later, in the browser]
  B <--> C[(Cloud Firestore)]
  D[Google sign-in] --> B
  E[Firebase Hosting] --> B
```

There is no server code. The app talks to Firestore directly, and [security rules](firestore.rules) let each signed-in person read and write only their own data.

| Part | Built with |
| --- | --- |
| App | React, TypeScript, Vite, React Router |
| Styling | Plain CSS |
| Install and offline | vite-plugin-pwa, Firestore's offline cache |
| Sign-in and data | Firebase Authentication (Google), Cloud Firestore |
| Hosting | Firebase Hosting |

## Run your own copy

You need Node.js 24, the [Firebase CLI](https://firebase.google.com/docs/cli) and a Firebase project on the free Spark plan.

1. In the Firebase console, turn on **Google** sign-in, create a Firestore database and register a web app.
2. Clone the repo and install the packages:

   ```sh
   git clone https://github.com/aruntharapurath/Later.git
   cd Later
   npm ci
   ```

3. Put your project's details in [`src/firebase.ts`](src/firebase.ts), including `HOSTING_DOMAINS` and the `firebaseapp.com` address, your project ID in [`.firebaserc`](.firebaserc), and your Hosting site names in [`firebase.json`](firebase.json).
4. Copy `.env.example` to `.env.local` and add your Firebase web API key.
5. Start the app:

   ```sh
   npm run dev
   ```

6. Deploy the app and the Firestore rules:

   ```sh
   npm run build
   firebase deploy --only hosting,firestore:rules
   ```

Two Google Cloud settings to know about:

- **Sign-in from the installed app** needs `https://<project>.web.app/__/auth/handler` in the OAuth client's **Authorized redirect URIs**. Without it, Google shows `redirect_uri_mismatch`.
- **If you restrict the API key to websites**, allow both `https://<project>.web.app/*` and `https://<project>.firebaseapp.com/*`. Add your `localhost` address too if you want to sign in while developing.
- **A second Hosting site** (a shorter `<name>.web.app`) needs both of the above for its own address, plus an entry in Firebase **Authentication → Settings → Authorized domains**.

A Firebase web API key isn't a secret, because it ships inside the built app. The security rules are what protect the data.

### Builds on GitHub

Every push to `main` is type-checked and built by [GitHub Actions](.github/workflows/build.yml), using a repository secret named `VITE_FIREBASE_API_KEY`. It doesn't deploy.

## Project layout

```text
src/
  pages/        One file per screen
  components/   Cards, sheets, pickers, the tab bar and the side menu
  data/         Sign-in and the Firestore store
  lib/          Links, dates, stats, groups and tags
docs/
  SPEC.md       The build spec
  iphone-shortcut-guide.pdf   How to set up sharing on iPhone
  media/        Screenshots and the walkthrough
```

The reasoning behind the design is in the [build spec](docs/SPEC.md). Board groups, pinning and the weekly review were added later and aren't covered in detail.
