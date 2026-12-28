---
prefix: DEP
label: Dependencies and versions
scopes: frontend, mobile, backend, infrastructure
---

# Dependencies and versions

Use only the measurements. Give the source and the date.

- Which languages, runtimes, frameworks, databases, and base images are out of support, or will be in the next 6 months?
- Which advisories reach the running product? Which are only in the build?
- Which packages are 1 or more major versions behind? Which upgrade blocks others? How large is each, from its migration guide and the uses in the code?
- Which packages are deprecated or have no release for a long time? What replaces them, or can they go?
- Which packages are not used, or do the same job as another?
- Does the same technology have different versions in local files, CI, images, and infrastructure?
- Is there a lock file, is it used in CI, and are versions pinned?
- Does something update dependencies and fail on new advisories? Do its exceptions have an end date?
- Which licenses do not permit the use of the product?
