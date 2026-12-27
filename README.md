# DailyCatNews

DailyCatNews is a Vue 3 practice project built with Vue Router, Pinia, Element Plus and Vite. Sign in to browse articles by category and status, edit your profile, change your avatar or reset your password.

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

Open the local address printed by Vite and add `/login`, for example [http://localhost:5173/login](http://localhost:5173/login). Select **注册** to register or **登录** to sign in. Both forms send requests to the course API at `https://big-event-vue-api-t.itheima.net`. Use a practice account and a password you do not use elsewhere.

If Git Bash cannot find `pnpm` and you have Corepack, use `corepack pnpm install --frozen-lockfile` and `corepack pnpm dev`.

The local Vite server uses [a small API handler](dev/classroomApi.js) to contact the course service. Use Node.js 20 or newer for its built-in fetch support. The static production build calls the course API directly.

### Check the dashboard

1. While signed out, open `/user/profile`. The app should ask you to sign in and return you to the profile page.
2. Change your nickname or avatar. Check the header and refresh the page. Pinia keeps the login token and the app loads your profile from `/my/userinfo`.
3. Open the avatar menu and select **退出登录**. Try canceling first. Confirming clears the session and returns you to sign-in.
4. Revisit a protected page. You should see the sign-in form again.

The classroom service can reset practice accounts. Use **注册** if you need a fresh one. New accounts can have empty article and category lists.

### Compile and Minify for Production

```sh
pnpm build
```

### Lint with [ESLint](https://eslint.org/)

```sh
pnpm lint
```
