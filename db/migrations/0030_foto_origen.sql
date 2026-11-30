-- De dónde salió la foto de un acta (por ejemplo, su enlace de FamilySearch). Se muestra junto a la foto.
alter table media add column if not exists source_url text;
