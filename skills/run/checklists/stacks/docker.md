---
detect: Dockerfile, Containerfile, compose.yaml, docker-compose.yml, docker-bake.hcl
---

# Docker

- **Secrets**: `ARG`, `ENV`, or a copied file with a secret. It stays in the history or in a layer, also after `rm` in a later step. Correct is `RUN --mount=type=secret`. A secret in a build stage that is not in the final image can still be in the build cache: who can read that cache?
- **Build context**: a `.dockerignore` that is missing or too short, together with `COPY . .`: `.git`, `.env`, keys, and local packages go into the image.
- **User**: the final stage runs as root, or it changes the user before a step that needs root and then back. Which files can the user write? A numeric user is necessary when Kubernetes must prove `runAsNonRoot`.
- **Start and stop**: `CMD` or `ENTRYPOINT` in shell form, a start script without `exec`, or a package manager as the first process: does the application get SIGTERM? Compare it with the shutdown code of the application. Does the first process collect its ended children?
- **Base image**: `latest` or no tag, a tag without a digest, an old or unsupported system, a base that differs from the version in CI and in the manifest. A pinned digest needs something that updates it.
- **Correct build**: an install without the lock file, `apt-get update` in a separate step (old cache), a download without a checksum, `curl` piped to a shell where a failure before the pipe is hidden, files of another processor type.
- **Final image**: build tools, tests, development packages, source maps, or a shell that nobody needs. Multi-stage builds that copy too much with `COPY --from`.
- **Order of steps**: source files are copied before the install, so each change installs everything again.
- **Settings in the image**: a value of one environment is fixed at build time, for example an API address in a frontend. Is a different image built for each environment, so that production runs something that nobody tested?
- **Health**: a `HEALTHCHECK` that is always good, or that needs a tool that is not in the image. Kubernetes does not use it.
- **Compose**: is it also used in production? Ports that are open on all addresses (`5432:5432`), default passwords, `privileged`, the Docker socket in a container, data without a volume, `depends_on` without `condition: service_healthy`, no restart rule, logs without a limit.
- **Commands**: `docker build --check .`, `hadolint`, and `trivy config .` if they are installed. Build the image only in the copy, only if Docker is running and the build needs no secret. Then use `docker history --no-trunc` and `docker image inspect` on it, and remove it at the end. Never push, never sign in to a registry, and do not start a compose file that contacts a live service.
