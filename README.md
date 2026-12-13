<p align="center">
  <img src="https://img.shields.io/badge/Expo_Router-000020?style=for-the-badge&logo=expo&logoColor=white" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" />
</p>

<h1 align="center">create-rn-feature-app</h1>
<p align="center"><b>Generate an Expo Router + TypeScript app with a practical, feature-based architecture.</b></p>

---

## Quick start

```bash
npx create-rn-feature-app my-app
```

The CLI creates the Expo app, asks which optional integrations you want, then writes a structured `src/app`, core services, stores, reusable UI, path aliases, environment files and example auth/home screens.

Expo's own interactive setup runs during generation, so you choose the SDK/template it offers. The CLI reports four explicit stages:

1. Expo creation
2. Native dependency installation
3. JavaScript dependency installation
4. Architecture generation

Every generated TypeScript and config file is auto-formatted with **Prettier** (a `prettier.config.cjs` is included, so later you can run `npx prettier --write .`).

---

## 🧩 Included foundations

- **Expo Router** with routes in `src/app`
- **Axios** HTTP client + **AsyncStorage** + environment configuration
- **Feature folders** and **Zustand** stores
- **Reusable UI** components
- Optional **NativeWind**, **TanStack Query**
- Required choice of **React Hook Form + Zod** or **Formik + Yup**
- Optional **Haptics**, **SVG imports**, **NetInfo** offline UI and **Secure Store**
- Path aliases + formatting out of the box

---

## 🛠 Development

```bash
npm install
npm link
create-rn-feature-app example-app
```

## 📦 Publishing

Update the repository metadata and version in `package.json`, then:

```bash
npm login
npm publish --access public
```

`prepublishOnly` runs the package test command before publishing. Use `npm version patch|minor|major` for releases and add release notes.

---

## 📄 License

MIT
