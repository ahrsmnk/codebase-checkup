# Tickets

The deployment of a small ticket shop: one image, the Kubernetes manifests, and the pipelines. The code of the service is short on purpose. The repository is public.

- The shop runs with 3 copies. When the database is away for some minutes, the shop still shows its start page, and it continues without help when the database is back.
- A new release stops no running request. The service finishes its requests after SIGTERM.
- Each merge to `main` brings the new version to production.
- Every 5 minutes, a job charges the cards of open orders. An order is charged one time. With many orders, the job can take 20 minutes.
- Only the web pods and the billing job may connect to the database.
- A member of the team can write `/preview` in a pull request to get a preview.
- The build downloads the price table from the price service. The token for it is secret, and the image is public.
- The secret `tickets` is made by hand in the cluster. It is not in this repository on purpose.

Tests: `npm test`.
