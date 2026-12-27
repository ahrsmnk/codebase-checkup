---
detect: *.yaml with apiVersion and kind, kustomization.yaml, Chart.yaml, helmfile.yaml, skaffold.yaml
---

# Kubernetes and Helm

Read the result, not only the templates: values, overlays, and patches can change each point below. Check each environment.

- **Probes**: a liveness probe that checks a database or another service: one outage restarts all pods. No readiness probe, or the same check for both without a reason. A slow start without a startup probe. A probe on a path or a port that the application does not have.
- **Stop and release**: does the application handle SIGTERM within `terminationGracePeriodSeconds`? New requests can arrive for a short time after the signal. `maxUnavailable` and `maxSurge` with 1 replica, `Recreate`, a database change that the old version cannot use while both run.
- **Which version runs**: `latest` or a tag that is used again. If the text of the manifest does not change, `kubectl apply` starts no new pod, and a rollback does nothing. Nodes can have different content for one tag.
- **Resources**: no memory request or limit, a memory limit below what the runtime takes (heap settings), a CPU limit that slows the start or the requests. An `emptyDir` without a size. An autoscaler that has no request to compare with, or that competes with a fixed `replicas` in the manifest.
- **More than one copy**: jobs, migrations, or schedulers that run in each replica. Local files or memory as shared state. A volume with `ReadWriteOnce` and several nodes.
- **CronJob and Job**: `concurrencyPolicy` is `Allow` when it is not set: can 2 runs do the same work, for example charge 2 times? `startingDeadlineSeconds`, `activeDeadlineSeconds`, `backoffLimit`, the time zone, and who sees a failed job.
- **Rights of the container**: root, `privileged`, `allowPrivilegeEscalation`, added capabilities, `hostPath`, `hostNetwork`, a root file system that can be written, no seccomp profile. Compare with the Pod Security Standards and with the label of the namespace.
- **Access rights (RBAC)**: `*`, `cluster-admin`, `list` or `watch` on secrets (this shows their content), rights to create pods, `escalate`, `bind`, `impersonate`. A service account token in a pod that does not call the API.
- **Network**: no NetworkPolicy means that all pods can connect. In `from` and `to`, 2 list items mean "or", and 2 selectors in one item mean "and": one `-` too many opens a whole namespace. Outgoing traffic, also to the metadata address of the cloud. Policies work only when the network plugin supports them: use `Verify`.
- **Secrets**: a real value in a manifest, a values file, or a ConfigMap. Base64 is not encryption. Secrets as environment variables or files do not change in a running process without a restart, and a `subPath` mount is never updated.
- **Entrance**: TLS, the redirect from HTTP, size and time limits, internal paths (`/metrics`, admin) that are public, a `LoadBalancer` or `NodePort` without need. Is the ingress controller still maintained? Check its official page.
- **Failure of a node**: replicas on one node or in one zone (`topologySpreadConstraints`), no PodDisruptionBudget, or one that blocks each node update (`minAvailable` equal to `replicas`).
- **Names that must fit**: selectors, labels, ports, names of ConfigMaps and Secrets, `optional: true` that hides a missing one. Old API versions that the target cluster does not have.
- **Helm**: values that are not in the templates (a typing error does nothing), `required` for values without a safe default, hooks without a delete rule, random passwords that change at each upgrade, a chart dependency without a version.
- **Commands**: `helm lint`, `helm template`, `kubectl kustomize`, `kubeconform`, and `trivy config` if they are installed. These read files. Never use a command that contacts a cluster: no `kubectl get`, `diff`, `apply`, or `--dry-run=server`, no `helm install`, `upgrade`, or `list`. Do not read `~/.kube`.
