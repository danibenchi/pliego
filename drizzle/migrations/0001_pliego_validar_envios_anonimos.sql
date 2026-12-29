alter policy "insertar estadisticas anonimas" on public.pliego_stats with check (
  day = current_date
  and v ~ '^[0-9]+(\.[0-9]+)*[a-z0-9.-]*$'
  and (
    (
      kind = 'action' and action is not null
      and num_nonnulls(piece, press, inks, paper, binding, country, content, pages, size, secs, verdict, errors, warns, infos, app, light, batch, printer_saved) = 0
      and cardinality(checks) = 0 and cardinality(langs) = 0
    )
    or
    (
      kind = 'review' and action is null
      and num_nulls(piece, press, verdict, errors, warns, infos, light, batch, printer_saved) = 0
      and least(errors, warns, infos) >= 0
      and pages ~ '^([0-9]+-[0-9]+|>[0-9]+)$'
      and size ~ '^([0-9]+-[0-9]+|>[0-9]+) MB$'
      and secs ~ '^([0-9]+-[0-9]+|>[0-9]+) s$'
      and array_position(checks, null) is null
      and array_to_string(checks, ',') ~ '^([A-Za-z0-9_-]{1,40}:(info|warn|error)(,|$))*$'
      and array_position(langs, null) is null
      and char_length(array_to_string(langs, ',')) <= 200
    )
  )
);

alter policy "enviar comentarios" on public.pliego_feedback with check (
  created_at = now()
  and v ~ '^[0-9]+(\.[0-9]+)*[a-z0-9.-]*$'
  and char_length(btrim(message)) >= 3
  and (contact is null or btrim(contact) <> '')
  and (check_id is null or check_id ~ '^[A-Za-z0-9_-]+$')
  and (context is null or (jsonb_typeof(context) = 'object' and context->>'kind' = 'review'))
);