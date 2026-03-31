-- Crear schemas para organización de entidades
CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS clients;
CREATE SCHEMA IF NOT EXISTS training;
CREATE SCHEMA IF NOT EXISTS nutrition;
CREATE SCHEMA IF NOT EXISTS chat;

-- Dar permisos al usuario postgres
GRANT ALL ON SCHEMA auth TO postgres;
GRANT ALL ON SCHEMA clients TO postgres;
GRANT ALL ON SCHEMA training TO postgres;
GRANT ALL ON SCHEMA nutrition TO postgres;
GRANT ALL ON SCHEMA chat TO postgres;
