-- An option can return to a previous spelling. Keep each reviewed change.
ALTER TABLE kai_options DROP CONSTRAINT kai_options_field_prior_key;
--> statement-breakpoint
CREATE INDEX kai_options_latest ON kai_options(field,key,created DESC,id DESC);
