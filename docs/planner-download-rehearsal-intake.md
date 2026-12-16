# Planner download intake — Rehearsal only

This batch defines a separate request record and extends the existing staging-only website-enquiry Edge Function. It is not an event registration, invitation, newsletter signup, commercial enquiry or CRM contact operation.

The exact fields are first name, last name, organisation, email, selected year and file format, random request ID, versioned privacy notice and CAPTCHA. No marketing consent is requested or inferred. A request record is not proof that the file was downloaded. The request ID supports exact retries. The service role can call a write-only RPC; no public table access or reporting API is added.

Activation remains blocked: review the precise privacy wording, processing purpose and retention/deletion policy; apply migration and deploy the updated Edge Function to the isolated Rehearsal project only; execute rollback SQL and mocked intake tests; verify with synthetic test data. The environment flag STAGING_PLANNER_DOWNLOAD_ENABLED must remain unset or false until those checks pass. No registration form or download buttons are activated by this commit. Do not apply this migration or merge any related planner changes into production. Existing production redirect remains unchanged.
