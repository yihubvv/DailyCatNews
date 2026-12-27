# DailyCatNews

DailyCatNews is a Vue 3 practice project built with Vue Router, Pinia, Element Plus and Vite. The login page supports registration, input checks and sign-in. The article and profile pages are still placeholders.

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

### Compile and Minify for Production

```sh
pnpm build
```

### Lint with [ESLint](https://eslint.org/)

```sh
pnpm lint
```
