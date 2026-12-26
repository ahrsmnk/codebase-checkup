---
detect: *.tf with the provider aws
---

# Terraform on AWS

- **State**: where it is, encryption, locking, versioning, who can read it. Secrets in state through variables, random passwords, or outputs. A state or plan file in git.
- **Structure**: how much one state can destroy. Copies between environments that differ. Modules and providers without a version, no lock file.
- **Protection**: `prevent_destroy` and deletion protection for databases, buckets, and keys. `ignore_changes` that hides a manual change. A final snapshot that is skipped.
- **IAM**: `*` in actions or resources, `iam:PassRole` that is too wide, a trust policy for the pipeline without a condition on the repository and the branch, long-lived keys, one role for all services.
- **Network**: `0.0.0.0/0` to anything that is not the public entrance, databases with a public address, services that a load balancer or CDN protects but that can be reached around it, outgoing traffic with no limit.
- **Data**: public access of buckets, policies, encryption keys, versioning, lifecycle rules, backup time, a restore to another account or region.
- **Containers**: a mutable image tag, a user with root rights, secrets as plain environment variables, health checks, circuit breaker and rollback, one task or one zone in production.
- **Edge**: TLS versions, security headers, a WAF and its mode, logs, limits for requests, DNS records that point to nothing.
- **Visibility**: alarms for the errors that users feel, a target for the alarms, retention of logs, CloudTrail and threat detection. They can be in another repository: then use `Verify`.
- **Commands**: `terraform fmt -check -recursive`, `tflint`, `trivy config`. `terraform init -backend=false` and `terraform validate` only in the copy. Never `plan`, `apply`, `import`, `state`, or `output`. Read ignore files of the scanners: is each exception still true?
