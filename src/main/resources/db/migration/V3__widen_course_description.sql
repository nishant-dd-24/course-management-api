-- Raise the course description limit from 255 to 2000 characters.
-- Widening a VARCHAR is a catalog-only change in PostgreSQL: no table rewrite, no long lock.
-- The column stays VARCHAR, so an application instance still running the previous version
-- (blue-green deploy) passes ddl-auto=validate against it.
ALTER TABLE courses ALTER COLUMN description TYPE VARCHAR(2000);
