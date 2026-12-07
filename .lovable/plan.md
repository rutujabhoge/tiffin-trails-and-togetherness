# Separate Flask/MySQL Rebuild

## User-facing result
Create a downloadable source project using Python, Flask, HTML, CSS, JavaScript, and MySQL. Keep the existing Lovable preview unchanged; the separate project will not run or publish inside Lovable.

## Build scope
- Recreate the TiffinHub customer pages and workflows from the supplied Flask archive, including menu browsing, meal plans, checkout, tracking, customer lookup, donations, and chatbot.
- Recreate the kitchen dashboard, order management, menu availability/editor, subscription list, and donation status management.
- Preserve the existing visual direction and food photos where the archive contains usable assets; do not add unrelated features.
- Configure SQLAlchemy for MySQL through a documented `DATABASE_URL`, and provide MySQL schema/initialization and source-defined demo fixtures.
- Exclude `.env`, credentials, the raw SQLite database, and unfiltered customer records. Note that existing data export/import and live hosting remain separate user actions.

## Technical details
- Stage a clean source tree under `/tmp`, with Flask routes/templates/static assets, requirements, MySQL configuration, and setup documentation; package it as a ZIP in `/mnt/documents`.
- Validate archive contents, inspect the final ZIP, and run safe checks on the authored project without deploying it or altering the Lovable app.