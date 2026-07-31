-- Migración 0008 — Permiso DELETE para la baja de cuentas (des-provisioning).
--
-- La baja del administrador ejecuta DELETE sobre cuentas, roles y jueces
-- (padron_pg.go: Eliminar, QuitarRol, QuitarJuez). La migración 0006 concedió
-- solo SELECT/INSERT/UPDATE, así que esos DELETE fallaban con "permission
-- denied" de forma silenciosa: la auditoría registraba la baja pero las filas
-- seguían en el Padrón.
--
-- Mínimo privilegio: DELETE únicamente sobre las tres tablas que la baja
-- necesita. padron.expedientes queda SIN DELETE a propósito: las causas nunca
-- se borran (registro histórico; el re-sorteo es un UPDATE).

\set ON_ERROR_STOP on

GRANT DELETE ON padron.cuentas, padron.roles, padron.jueces TO padron_app;
