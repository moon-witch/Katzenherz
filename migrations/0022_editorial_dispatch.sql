CREATE TABLE "editorial_dispatch" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"notice" uuid NOT NULL,
	"state" text NOT NULL,
	"at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "editorial_dispatch" ADD CONSTRAINT "editorial_dispatch_notice_notices_id_fk" FOREIGN KEY ("notice") REFERENCES "public"."notices"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX editorial_delivery_order ON editorial_dispatch(notice,at);
--> statement-breakpoint
CREATE INDEX editorial_targets ON notices(purpose,target);
--> statement-breakpoint
-- Older records have a known state, but no reliable transition timestamp.
INSERT INTO editorial_dispatch(notice,state)
 SELECT id,state FROM notices WHERE purpose IN ('update','answer');
--> statement-breakpoint
CREATE FUNCTION record_dispatch() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='UPDATE' AND OLD.purpose IN ('update','answer') THEN
   IF (to_jsonb(OLD)-'state') IS DISTINCT FROM (to_jsonb(NEW)-'state') OR
     (OLD.state<>NEW.state AND NOT (
      (OLD.state='queued' AND NEW.state IN ('sending','suppressed')) OR
      (OLD.state='sending' AND NEW.state IN ('accepted','uncertain','failed'))
     )) THEN RAISE EXCEPTION 'Invalid editorial delivery transition'; END IF;
   IF OLD.state=NEW.state THEN RETURN NEW; END IF;
 END IF;
 IF NEW.purpose IN ('update','answer') THEN
   INSERT INTO editorial_dispatch(notice,state,at) VALUES (NEW.id,NEW.state,clock_timestamp());
 END IF;
 RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER record_editorial_delivery AFTER INSERT OR UPDATE ON notices
 FOR EACH ROW EXECUTE FUNCTION record_dispatch();
--> statement-breakpoint
CREATE FUNCTION retain_dispatch() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'Immutable editorial delivery';
END $$;
--> statement-breakpoint
CREATE TRIGGER retain_editorial_delivery BEFORE UPDATE OR DELETE ON editorial_dispatch
 FOR EACH ROW EXECUTE FUNCTION retain_dispatch();
--> statement-breakpoint
CREATE VIEW editorial_history AS
 SELECT h.*,r.content->>'story' body,r.content->>'alt' alt FROM profile_history h
 JOIN profile_publications r ON r.revision=h.revision
 UNION ALL
 SELECT 'update',s.id,s.id,s.author,s.published,
 coalesce(s.review->'snapshot'->>'animal',a.name,'Mitfutter-Katze') || ' · ' ||
 coalesce(s.review->'snapshot'->>'location',l.name),NULL,NULL,s.approval,
 CASE WHEN s.recipient IS NULL THEN 'Patinnen und Paten' ELSE 'Persönlich' END,
 s.id,false,true,NULL,s.content->>'story',s.content->>'alt'
 FROM supporter_updates s JOIN animals a ON a.id=s.animal JOIN locations l ON l.id=a."locationId"
 WHERE s.published IS NOT NULL AND s.approval IS NOT NULL
 UNION ALL
 SELECT 'answer',m.id,m.question,m.author,m.sent,coalesce(a.name,'Mitfutter-Katze') || ' · ' || l.name,
 NULL,NULL,m.id,'Persönlich',m.id,false,true,NULL,NULL,NULL
 FROM question_messages m JOIN questions q ON q.id=m.question JOIN animals a ON q.animal=a.id
 JOIN locations l ON l.id=a."locationId" WHERE m.answer
 UNION ALL
 SELECT 'memorial',m.version,m.animal,m.author,m.published,coalesce(a.name,'Mitfutter-Katze') || ' · ' || l.name,
 NULL,NULL,m.approval,'Öffentlich',m.version,false,true,NULL,m.content->>'story',m.content->>'alt'
 FROM memorials m JOIN animals a ON a.id=m.animal JOIN locations l ON l.id=a."locationId"
 WHERE m.published IS NOT NULL;
