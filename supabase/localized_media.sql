alter policy site_media_read on storage.objects
  using (bucket_id = 'site-media' and exists (
    select 1 from public.site_catalog c cross join lateral jsonb_array_elements(c.apps) a
    where a->'published' = 'true'::jsonb
      and (
        a->>'icon' = 'media/' || name or (a->'screenshots') ? ('media/' || name)
        or a->'en'->>'icon' = 'media/' || name
        or (a->'en'->'screenshots') ? ('media/' || name)
      )
  ));
