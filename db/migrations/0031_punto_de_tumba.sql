-- El punto exacto de una sepultura en el mapa (latitud y longitud). Va en el hecho y no en el lugar:
-- el cementerio es el mismo para todos, pero cada tumba queda en un punto distinto.
alter table events add column if not exists latitude numeric;
alter table events add column if not exists longitude numeric;
