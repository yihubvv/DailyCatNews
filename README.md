# DailyCatNews

DailyCatNews is a Vue 3 article management app based on **Big Event (大事件)**, a Chinese web development course project by **iTheima (黑马程序员)**.

Editors can organize articles by category, search by publication status, write and format stories in Quill, upload cover images, and save drafts for publication. The app uses Vue Router, Pinia, Element Plus, and Vite.

## What changed from the original project

### From login to dashboard

We built the new theme around the orange tabby in the DailyCatNews logo. The cats scroll behind the logo on the login page. After sign-in, the login panels slide away as the sidebar, top bar, and article list move into place.

![The login screen transitions to the English article dashboard and back again.](docs/images/dashboard-tour.webp)

### Cats that react to your pointer

<table>
  <tr>
    <td align="center" width="24%">
      <img src="docs/images/sidebar-cats.gif" width="150" alt="Different cats appear beside Categories, Articles, and the Account menu items.">
    </td>
    <td>
      <p><strong>Random sidebar cats</strong></p>
      <p>Hover over a menu item and a randomly chosen cat appears to the right of its label. Move to another item to meet a different cat.</p>
      <p><strong>Custom buttons</strong></p>
      <p>Hover over an orange button to reveal tabby stripes and a paw that follows your pointer. Click for a high five.</p>
      <img src="docs/images/paw-button.gif" width="460" alt="A paw follows the pointer across the Log in button and gives it a high five on click.">
    </td>
  </tr>
</table>

### See the article as a reader

Click the orange eye beside **Edit** to open a full-screen preview without publishing the draft. Check the headline, byline, cover image, and formatted text, then press **Escape** to return to your place in the article list.

![Desktop and mobile previews of Ginger’s window diary, with an illustrated cover of a tabby watching two sparrows.](docs/images/reader-preview.png)

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) with the [Vue extension](https://marketplace.visualstudio.com/items?itemName=Vue.volar).

## Customize configuration

See [Vite Configuration Reference](https://vitejs.dev/config/).

## Project Setup

Use pnpm 8.15.9 with the included lockfile.

```sh
pnpm install --frozen-lockfile
```

### Compile and Hot-Reload for Development

```sh
pnpm dev
```

Open the local address printed by Vite and add `/login`, for example [http://localhost:5173/login](http://localhost:5173/login). Select **Create an account** to register or **Log in** to sign in. Both forms send requests to the course API at `https://big-event-vue-api-t.itheima.net`. Use a practice account and a password you do not use elsewhere.

If Git Bash cannot find `pnpm` and you have Corepack, use `corepack pnpm install --frozen-lockfile` and `corepack pnpm dev`. Before each commit, Husky runs `pnpm run lint-staged`. When Git cannot find pnpm on its PATH, the hook uses `corepack pnpm run lint-staged` with the version pinned in `package.json`.

The local Vite server uses [a small API handler](dev/classroomApi.js) to contact the course service. Use Node.js 20 or newer for its built-in fetch support. The static production build calls the course API directly.

### Try article management with sample data

Run `pnpm run dev:demo` and open [the local demo](http://127.0.0.1:5178/article/manage). Sign in with `catdemo` and `demo123`. This account works only on the demo server. It starts with 11 articles in three categories. Restarting the server resets the examples. Profile and category changes are unavailable in this mode.

1. Select **Draft** and click **Search**. Click **Reset** to see all articles. Try a different page size or enter a page number.
2. Click **New article**. Enter a title, choose a category, upload a JPG, PNG, WebP or GIF up to 5 MB, and format a paragraph. Click **Save draft**.
3. Click the orange eye next to the pencil to preview the saved draft. The reader shows the cover and formatted article without publishing it. Press **Escape** or select **Back to articles** to return to the same place in the list.
4. Click the new title or the blue pencil. Check that the text and cover are still there. Make a change and click **Publish**.
5. Click the red trash icon. Try **Cancel** first, then **Delete** to remove the test article.

Run `pnpm test` for offline tests of the article API and image uploads. The normal `pnpm dev` command uses the classroom service, where publishing and deleting articles change the signed-in account's data.

### Check the dashboard

1. While signed out, open `/user/profile`. The app should ask you to sign in and return you to the profile page.
2. Change your nickname or avatar. Check the header and refresh the page. Pinia keeps the login token and the app loads your profile from `/my/userinfo`.
3. Open the avatar menu and select **Log out**. Try canceling first. Confirming clears the session and returns you to sign-in.
4. Revisit a protected page. You should see the sign-in form again.

The classroom service can reset practice accounts. Use **Create an account** if you need a fresh one. New accounts can have empty article and category lists.

### Compile and Minify for Production

```sh
pnpm build
```

### Lint with [ESLint](https://eslint.org/)

```sh
pnpm lint
```
