 
# NASA Frontend

Lightweight React + TypeScript frontend scaffolded with Vite used to serve a NASA-themed UI. This repo provides development, production build, Docker image, and Kubernetes manifests to run the app in-cluster.

**Tech stack**: React 19, TypeScript, Vite, ESLint, Nginx (production).

**Quick links**
- Source: [src](src/)
- Dev server: `npm run dev`
- Build: `npm run build`
- Dockerfile: [Dockerfile](Dockerfile)
- K8s manifests: [k8s/frontend-deployment.yaml](k8s/frontend-deployment.yaml) and [k8s/frontend-service.yaml](k8s/frontend-service.yaml)

## Prerequisites
- Node.js 20+ and npm (or use a Node 20 Docker image)
- Docker (for image creation)
- kubectl (if deploying to Kubernetes)

## Install

Install dependencies:

```bash
npm ci
```

## Development

Run the Vite dev server (HMR enabled):

```bash
npm run dev
```

Notes:
- The Vite dev server proxies `/exoplanets` to `http://localhost:3000` (see `vite.config.ts`). Ensure the backend API is running at that address when developing locally.

## Scripts
- `npm run dev` — start development server
- `npm run build` — runs `tsc -b` then `vite build` and produces `dist/`
- `npm run preview` — serve a production build locally via `vite preview`
- `npm run lint` — run ESLint across the repo

## Production Docker image

Build the multi-stage Docker image (the repository already contains a multi-stage `Dockerfile`):

```bash
docker build -t nasa-thing-frontend:latest .
```

Run the image locally:

```bash
docker run --rm -p 8080:80 nasa-thing-frontend:latest
# then open http://localhost:8080
```

The image serves the `dist/` contents with Nginx on port `80`.

## Kubernetes

Two simple manifests are included under `k8s/`:
- [k8s/frontend-deployment.yaml](k8s/frontend-deployment.yaml) — Deployment using image `nasa-thing-frontend:v2`
- [k8s/frontend-service.yaml](k8s/frontend-service.yaml) — NodePort service exposing port `30081`

Deploy to a cluster (adjust image tag or push to your registry first):

```bash
# build and push the image (example registry and tag)
docker build -t myregistry.example.com/nasa-thing-frontend:v2 .
docker push myregistry.example.com/nasa-thing-frontend:v2

# apply manifests (ensure image references are updated if necessary)
kubectl apply -f k8s/frontend-deployment.yaml
kubectl apply -f k8s/frontend-service.yaml
```

## Proxy / API integration

During development the app proxies `/exoplanets` to `http://localhost:3000`. In production the Nginx configuration included in this repo expects an in-cluster backend reachable at `http://backend-svc:3000` (see `nginx.conf`). Keep API paths same-origin from the browser.

## Project structure

- `src/` — application source
- `public/` — static assets
- `Dockerfile` — multi-stage build serving `dist/` with Nginx
- `k8s/` — Kubernetes manifests

## Contributing

Open an issue or submit a PR. Keep changes focused and add short testing steps.

## Notes

- There is no LICENSE file in this repository. Add one if you intend to open-source the project.
- If you add type-aware ESLint rules, update `tsconfig.app.json` and `tsconfig.node.json` parserOptions accordingly.

---

If you want, I can also:
- add a `Makefile` with common commands
- add a GitHub Actions workflow for building and publishing the Docker image
- update `k8s/frontend-deployment.yaml` to read image tags from a parameterized manifest
