ALTER TABLE questions ADD COLUMN "certificateYear" integer,
 ADD CONSTRAINT certificate_question CHECK ("certificateYear" IS NULL OR
 ("contactTopic" IS NOT DISTINCT FROM 5 AND "certificateYear" BETWEEN 1900 AND 9999));
