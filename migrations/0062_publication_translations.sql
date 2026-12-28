-- Supplemental copy is tied to one immutable publication, never to a mutable slug or name.
-- Only the staging importer populates this table. Live editorial translations take precedence.
CREATE TABLE publication_translations (
  kind text NOT NULL CHECK (kind IN ('profile','story','page')),
  revision uuid NOT NULL,
  translations jsonb NOT NULL CHECK (jsonb_typeof(translations) = 'object'
    AND translations - ARRAY['de-CH','en','el'] = '{}'::jsonb),
  PRIMARY KEY (kind,revision)
);
--> statement-breakpoint
CREATE VIEW localized_stories AS
 SELECT s.entry,s.version,
   CASE WHEN t.revision IS NULL THEN s.content ELSE
     s.content || jsonb_build_object('translations',t.translations || coalesce(s.content->'translations','{}'::jsonb))
   END AS content,
   s.image,s.published,s.campaign,s.archived,s.original,s.region
 FROM published_stories s
 LEFT JOIN publication_translations t ON t.kind='story' AND t.revision=s.version;
