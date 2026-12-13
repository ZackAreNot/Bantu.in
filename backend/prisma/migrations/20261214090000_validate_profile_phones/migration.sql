BEGIN;

CREATE FUNCTION normalize_profile_phone(value TEXT)
RETURNS TEXT
LANGUAGE SQL IMMUTABLE STRICT
AS $$
    SELECT CASE
        WHEN compact ~ '^([+]?62|0)8[0-9]{8,11}$'
        THEN regexp_replace(compact, '^([+]?62|0)', '0')
    END
    FROM (SELECT regexp_replace(value, '[[:space:]().-]', '', 'g') AS compact) AS input
$$;

-- Indexes include legacy contacts so a new write cannot reuse their numbers.
CREATE INDEX "customers_normalized_phone_idx" ON "customers" (normalize_profile_phone("phone"));
CREATE INDEX "workers_normalized_phone_idx" ON "workers" (normalize_profile_phone("phone"));

CREATE FUNCTION enforce_profile_phone()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    normalized TEXT;
BEGIN
    IF TG_OP = 'UPDATE' AND NEW."phone" IS NOT DISTINCT FROM OLD."phone" THEN
        RETURN NEW;
    END IF;

    normalized := normalize_profile_phone(NEW."phone");
    IF normalized IS NULL THEN
        RAISE check_violation USING MESSAGE = 'profile_phone_format',
            CONSTRAINT = 'profile_phone_format';
    END IF;

    -- Serialize claims for the same phone across both profile tables.
    PERFORM pg_advisory_xact_lock(142025, hashtext(normalized));
    IF EXISTS (
        SELECT 1 FROM "customers"
        WHERE normalize_profile_phone("phone") = normalized
            AND (TG_TABLE_NAME <> 'customers' OR "id" <> NEW."id")
    ) OR EXISTS (
        SELECT 1 FROM "workers"
        WHERE normalize_profile_phone("phone") = normalized
            AND (TG_TABLE_NAME <> 'workers' OR "id" <> NEW."id")
    ) THEN
        RAISE unique_violation USING MESSAGE = 'profile_phone_unique',
            DETAIL = 'Key (phone)=(redacted) already exists.',
            CONSTRAINT = 'profile_phone_unique';
    END IF;

    NEW."phone" := normalized;
    RETURN NEW;
END;
$$;

CREATE TRIGGER "customers_validate_phone"
BEFORE INSERT OR UPDATE OF "phone" ON "customers"
FOR EACH ROW EXECUTE FUNCTION enforce_profile_phone();

CREATE TRIGGER "workers_validate_phone"
BEFORE INSERT OR UPDATE OF "phone" ON "workers"
FOR EACH ROW EXECUTE FUNCTION enforce_profile_phone();

COMMIT;
