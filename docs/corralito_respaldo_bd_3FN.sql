-- =====================================================================
-- Corralito respaldo · Modelo de base de datos relacional en 3FN
-- PostgreSQL 14+ · AgroTech Challenge 2027
-- Arquitectura objetivo (servidor). El prototipo guarda lo mismo en el
-- celular (IndexedDB) y cada registro ya trae un id único para subirlo.
-- Reglas 3FN: sin grupos repetidos (cada peso es una fila), llaves
-- simples (sin dependencias parciales) y sin datos derivados guardados
-- (edad, "no vender hasta", tipo de parto, costo y ganancia diaria se
-- calculan en las vistas).
-- =====================================================================

CREATE SCHEMA IF NOT EXISTS corralito;
SET search_path TO corralito;

-- ---------- Catálogos ----------
CREATE TABLE asociacion (
  asociacion_id   SERIAL PRIMARY KEY,
  nombre          VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE raza (
  raza_id         SERIAL PRIMARY KEY,
  nombre          VARCHAR(40) NOT NULL UNIQUE
);

CREATE TABLE producto (
  producto_id     SERIAL PRIMARY KEY,
  nombre          VARCHAR(80) NOT NULL,
  tipo            VARCHAR(15) NOT NULL CHECK (tipo IN ('vacuna','vitamina','selenio','desparasitante','tratamiento')),
  dias_retiro_sugeridos SMALLINT NOT NULL DEFAULT 0 CHECK (dias_retiro_sugeridos >= 0),
  UNIQUE (nombre, tipo)
);

-- ---------- Rancho y usuarios ----------
CREATE TABLE rancho (
  rancho_id       SERIAL PRIMARY KEY,
  nombre          VARCHAR(80)  NOT NULL,
  domicilio       VARCHAR(200),
  propietario     VARCHAR(120) NOT NULL,
  asociacion_id   INT REFERENCES asociacion(asociacion_id)
);

CREATE TABLE parametro_rancho (            -- 1 a 1 con rancho (valores del Excel de Proyección)
  rancho_id       INT PRIMARY KEY REFERENCES rancho(rancho_id) ON DELETE CASCADE,
  precio_kg_alimento NUMERIC(8,2) NOT NULL DEFAULT 1.80 CHECK (precio_kg_alimento > 0),
  consumo_kg_ms_dia  NUMERIC(5,2) NOT NULL DEFAULT 1.20,
  fraccion_ms        NUMERIC(4,3) NOT NULL DEFAULT 0.900 CHECK (fraccion_ms > 0 AND fraccion_ms <= 1),
  dias_destete       SMALLINT     NOT NULL DEFAULT 75,
  dias_gestacion     SMALLINT     NOT NULL DEFAULT 150
);

CREATE TABLE usuario (
  usuario_id      SERIAL PRIMARY KEY,
  rancho_id       INT REFERENCES rancho(rancho_id),          -- NULL para técnico/asociación
  asociacion_id   INT REFERENCES asociacion(asociacion_id),
  nombre          VARCHAR(120) NOT NULL,
  usuario         VARCHAR(40)  NOT NULL UNIQUE,
  hash_contrasena VARCHAR(255) NOT NULL,                     -- bcrypt/argon2, nunca texto plano
  rol             VARCHAR(12)  NOT NULL CHECK (rol IN ('dueno','trabajador','tecnico','asociacion'))
);

CREATE TABLE corral (
  corral_id       SERIAL PRIMARY KEY,
  rancho_id       INT NOT NULL REFERENCES rancho(rancho_id),
  nombre          VARCHAR(40) NOT NULL,
  es_cuarentena   BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (rancho_id, nombre)
);

CREATE TABLE foto (
  foto_id         UUID PRIMARY KEY,
  tomada_en       TIMESTAMPTZ NOT NULL DEFAULT now(),
  ruta            VARCHAR(300) NOT NULL                       -- archivo en almacenamiento
);

-- ---------- Animales ----------
CREATE TABLE animal (
  animal_id       UUID PRIMARY KEY,                           -- id interno inmutable
  rancho_id       INT  NOT NULL REFERENCES rancho(rancho_id),
  arete           VARCHAR(20) NOT NULL,                       -- "la 80"
  siniiga         VARCHAR(20) UNIQUE,                         -- chip oficial (prefijo 484)
  folio           VARCHAR(30),                                -- ej. DPS-8950-M
  registro_uno    VARCHAR(30),                                -- ej. 268309MM-RP
  sexo            CHAR(1) NOT NULL CHECK (sexo IN ('H','M')),
  categoria       VARCHAR(10) NOT NULL CHECK (categoria IN ('borrega','semental','cria')),
  estado_repro    VARCHAR(10) CHECK (estado_repro IN ('vacia','empadre','prenada','concria','descanso')),
  raza_id         INT REFERENCES raza(raza_id),
  color           VARCHAR(30),
  fecha_nac       DATE,
  motivo_ingreso  VARCHAR(15) NOT NULL CHECK (motivo_ingreso IN ('Nacimiento','Compra','Reingreso','Transferencia','Otro')),
  fecha_ingreso   DATE NOT NULL,
  madre_id        UUID REFERENCES animal(animal_id),
  padre_id        UUID REFERENCES animal(animal_id),
  madre_externa   VARCHAR(30),                                -- progenitor de otro rancho
  padre_externo   VARCHAR(30),
  parto_id        UUID,                                       -- parto en que nació (FK abajo)
  corral_id       INT REFERENCES corral(corral_id),
  circunferencia_cm NUMERIC(4,1),
  foto_id         UUID REFERENCES foto(foto_id),
  CHECK (madre_id IS NULL OR madre_id <> animal_id),
  CHECK (padre_id IS NULL OR padre_id <> animal_id)
);
-- un arete no se repite dentro del mismo rancho
CREATE UNIQUE INDEX ux_arete_rancho ON animal (rancho_id, arete);

-- ---------- Reproducción ----------
CREATE TABLE empadre (
  empadre_id      UUID PRIMARY KEY,
  borrega_id      UUID NOT NULL REFERENCES animal(animal_id),
  semental_id     UUID NOT NULL REFERENCES animal(animal_id),
  fecha           DATE NOT NULL,
  metodo          CHAR(2) NOT NULL DEFAULT 'MN' CHECK (metodo IN ('MN','IA','TE')),
  CHECK (borrega_id <> semental_id)
);

CREATE TABLE parto (
  parto_id        UUID PRIMARY KEY,
  madre_id        UUID NOT NULL REFERENCES animal(animal_id),
  empadre_id      UUID REFERENCES empadre(empadre_id),
  fecha           DATE NOT NULL,
  crias_muertas   SMALLINT NOT NULL DEFAULT 0 CHECK (crias_muertas >= 0),
  foto_id         UUID REFERENCES foto(foto_id),
  huella_sha256   CHAR(64),                                   -- innovación B
  registrado_en   TIMESTAMPTZ NOT NULL DEFAULT now(),
  registrado_por  INT REFERENCES usuario(usuario_id),
  CHECK (fecha <= registrado_en::date),
  CHECK (registrado_en::date - fecha <= 30)                   -- regla antifraude de 30 días
);
ALTER TABLE animal ADD CONSTRAINT fk_animal_parto FOREIGN KEY (parto_id) REFERENCES parto(parto_id);

CREATE TABLE correccion_parto (            -- solo técnico o asociación; queda el valor anterior
  correccion_id   SERIAL PRIMARY KEY,
  parto_id        UUID NOT NULL REFERENCES parto(parto_id),
  usuario_id      INT  NOT NULL REFERENCES usuario(usuario_id),
  fecha           TIMESTAMPTZ NOT NULL DEFAULT now(),
  motivo          VARCHAR(300) NOT NULL,
  evidencia_foto_id UUID REFERENCES foto(foto_id),
  valor_anterior  JSONB NOT NULL
);

-- ---------- Eventos del animal ----------
CREATE TABLE pesaje (
  pesaje_id       UUID PRIMARY KEY,
  animal_id       UUID NOT NULL REFERENCES animal(animal_id),
  fecha           DATE NOT NULL,
  kg              NUMERIC(6,2) NOT NULL CHECK (kg > 0 AND kg < 300),
  nota            VARCHAR(60)
);

CREATE TABLE aplicacion (                  -- vacunas, vitaminas, selenio, desparasitación
  aplicacion_id   UUID PRIMARY KEY,
  animal_id       UUID NOT NULL REFERENCES animal(animal_id),
  producto_id     INT  NOT NULL REFERENCES producto(producto_id),
  fecha           DATE NOT NULL,
  dias_retiro     SMALLINT NOT NULL DEFAULT 0 CHECK (dias_retiro >= 0),
  grupo           VARCHAR(40)                                 -- "Todo el rancho", "Corral 1"
);

CREATE TABLE destete (
  cria_id         UUID PRIMARY KEY REFERENCES animal(animal_id),   -- una vez por cría
  fecha           DATE NOT NULL,
  kg              NUMERIC(5,2),
  destino         VARCHAR(10) NOT NULL CHECK (destino IN ('Engorda','Venta','Se queda'))
);

CREATE TABLE baja (                        -- muerte o venta: el animal NUNCA se borra
  animal_id       UUID PRIMARY KEY REFERENCES animal(animal_id),
  tipo            VARCHAR(6) NOT NULL CHECK (tipo IN ('muerte','venta')),
  fecha           DATE NOT NULL,
  causa           VARCHAR(80),
  precio          NUMERIC(10,2) CHECK (precio IS NULL OR precio >= 0)
);

CREATE TABLE nota_voz (
  nota_id         UUID PRIMARY KEY,
  animal_id       UUID NOT NULL REFERENCES animal(animal_id),
  grabada_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
  segundos        SMALLINT,
  ruta_audio      VARCHAR(300) NOT NULL
);

CREATE INDEX ix_pesaje_animal ON pesaje (animal_id, fecha);
CREATE INDEX ix_aplicacion_animal ON aplicacion (animal_id, fecha);
CREATE INDEX ix_parto_madre ON parto (madre_id, fecha);
CREATE INDEX ix_empadre_borrega ON empadre (borrega_id, fecha);

-- ---------- Regla: no vender con medicina reciente ----------
CREATE OR REPLACE FUNCTION fn_bloquear_venta_con_retiro() RETURNS trigger AS $$
DECLARE hasta DATE;
BEGIN
  IF NEW.tipo = 'venta' THEN
    SELECT max(a.fecha + a.dias_retiro) INTO hasta FROM aplicacion a WHERE a.animal_id = NEW.animal_id;
    IF hasta IS NOT NULL AND hasta > NEW.fecha THEN
      RAISE EXCEPTION 'No vender hasta el %: tiene medicina reciente', hasta;
    END IF;
  END IF;
  RETURN NEW;
END $$ LANGUAGE plpgsql;
CREATE TRIGGER tg_baja_retiro BEFORE INSERT ON baja FOR EACH ROW EXECUTE FUNCTION fn_bloquear_venta_con_retiro();

-- ---------- Regla: los partos no se editan ni se borran (solo vía correccion_parto) ----------
CREATE OR REPLACE FUNCTION fn_parto_cerrado() RETURNS trigger AS $$
BEGIN
  IF current_setting('corralito.rol', true) IS DISTINCT FROM 'asociacion' THEN
    RAISE EXCEPTION 'Parto cerrado. Para corregir, pida el cambio a su asociación';
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$ LANGUAGE plpgsql;
CREATE TRIGGER tg_parto_cerrado BEFORE UPDATE OR DELETE ON parto FOR EACH ROW EXECUTE FUNCTION fn_parto_cerrado();

-- =====================================================================
-- VISTAS (datos derivados: no se guardan, se calculan)
-- =====================================================================

-- Animales activos con edad y "no vender hasta"
CREATE OR REPLACE VIEW v_animal_activo AS
SELECT a.animal_id, a.rancho_id, a.arete, a.sexo, a.categoria, a.estado_repro, r.nombre AS raza,
       a.fecha_nac, (current_date - a.fecha_nac) AS edad_dias,
       round((current_date - a.fecha_nac) / 30.4, 2) AS edad_meses,
       (SELECT max(ap.fecha + ap.dias_retiro) FROM aplicacion ap WHERE ap.animal_id = a.animal_id
         HAVING max(ap.fecha + ap.dias_retiro) >= current_date) AS no_vender_hasta
FROM animal a LEFT JOIN raza r ON r.raza_id = a.raza_id
WHERE NOT EXISTS (SELECT 1 FROM baja b WHERE b.animal_id = a.animal_id);

-- Innovación A: ¿cuánto le cuesta cada borrega que no ha parido?
CREATE OR REPLACE VIEW v_costo_borrega AS
SELECT a.rancho_id, a.arete,
       COALESCE(up.ultimo_parto, a.fecha_ingreso) AS desde,
       current_date - COALESCE(up.ultimo_parto, a.fecha_ingreso) AS dias_sin_parir,
       round((current_date - COALESCE(up.ultimo_parto, a.fecha_ingreso))
             * p.consumo_kg_ms_dia / p.fraccion_ms * p.precio_kg_alimento, 2) AS costo_alimento,
       CASE WHEN current_date - COALESCE(up.ultimo_parto, a.fecha_ingreso) <= 275 THEN 'Va bien'
            WHEN current_date - COALESCE(up.ultimo_parto, a.fecha_ingreso) <= 365 THEN 'Revisar'
            ELSE 'No le está dejando' END AS semaforo
FROM animal a
JOIN parametro_rancho p ON p.rancho_id = a.rancho_id
LEFT JOIN (SELECT madre_id, max(fecha) AS ultimo_parto FROM parto GROUP BY madre_id) up ON up.madre_id = a.animal_id
WHERE a.categoria = 'borrega' AND a.sexo = 'H'
  AND COALESCE(a.estado_repro, 'vacia') NOT IN ('prenada','concria')
  AND NOT EXISTS (SELECT 1 FROM baja b WHERE b.animal_id = a.animal_id);

-- Indicadores de los últimos 12 meses (fórmulas del Excel de Proyección)
CREATE OR REPLACE VIEW v_indicadores AS
WITH pa AS (
  SELECT an.rancho_id, p.parto_id, p.crias_muertas,
         (SELECT count(*) FROM animal c WHERE c.parto_id = p.parto_id) AS vivas
  FROM parto p JOIN animal an ON an.animal_id = p.madre_id
  WHERE p.fecha >= current_date - 365
)
SELECT r.rancho_id,
       count(pa.parto_id) AS partos,
       COALESCE(sum(pa.vivas + pa.crias_muertas), 0) AS crias_nacidas,
       round(sum(pa.vivas + pa.crias_muertas)::numeric / NULLIF(count(pa.parto_id), 0), 2) AS crias_por_parto,
       round(sum(pa.crias_muertas)::numeric / NULLIF(sum(pa.vivas + pa.crias_muertas), 0), 3) AS fraccion_nacen_muertas
FROM rancho r LEFT JOIN pa ON pa.rancho_id = r.rancho_id
GROUP BY r.rancho_id;

-- La Sábana (columnas A–X de la SABANA OCT 2026)
CREATE OR REPLACE VIEW v_sabana AS
SELECT a.arete AS folio, NULL::text AS adn, a.siniiga AS chip_siniiga,
       a.fecha_nac, d.fecha AS fecha_destete,
       round((current_date - a.fecha_nac) / 30.4, 2) AS edad_meses,
       current_date - a.fecha_nac AS edad_dias,
       (SELECT kg FROM pesaje x WHERE x.animal_id = a.animal_id ORDER BY abs(x.fecha - a.fecha_nac) LIMIT 1) AS peso_nac,
       (SELECT kg FROM pesaje x WHERE x.animal_id = a.animal_id AND abs(x.fecha - a.fecha_nac - 120) <= 20 ORDER BY abs(x.fecha - a.fecha_nac - 120) LIMIT 1) AS peso_120_dias,
       (SELECT kg FROM pesaje x WHERE x.animal_id = a.animal_id AND abs(x.fecha - a.fecha_nac - 150) <= 20 ORDER BY abs(x.fecha - a.fecha_nac - 150) LIMIT 1) AS peso_150_dias,
       (SELECT kg FROM pesaje x WHERE x.animal_id = a.animal_id ORDER BY x.fecha DESC LIMIT 1) AS peso_evaluacion,
       a.circunferencia_cm AS circunferencia, d.kg AS peso_destete,
       COALESCE(pa.folio, pa.arete, a.padre_externo) AS padre, pa.registro_uno AS folio_padre,
       COALESCE(ma.folio, ma.arete, a.madre_externa) AS madre, ma.registro_uno AS folio_madre,
       upper(rz.nombre) AS raza,
       CASE (SELECT count(*) FROM animal h WHERE h.parto_id = a.parto_id) + COALESCE(pt.crias_muertas, 0)
            WHEN 1 THEN 'SIMPLE' WHEN 2 THEN 'GEMELAR' WHEN 3 THEN 'TRIPLE' WHEN 4 THEN 'CUÁDRUPLE' WHEN 5 THEN 'QUÍNTUPLE' END AS tipo_parto,
       e.metodo AS concepcion, a.color, CASE a.sexo WHEN 'H' THEN 'HEMBRA' ELSE 'MACHO' END AS sexo,
       current_date AS fecha_corte
FROM animal a
LEFT JOIN destete d ON d.cria_id = a.animal_id
LEFT JOIN animal pa ON pa.animal_id = a.padre_id
LEFT JOIN animal ma ON ma.animal_id = a.madre_id
LEFT JOIN raza rz ON rz.raza_id = a.raza_id
LEFT JOIN parto pt ON pt.parto_id = a.parto_id
LEFT JOIN empadre e ON e.empadre_id = pt.empadre_id;

-- ---------- Datos mínimos de catálogo ----------
INSERT INTO raza (nombre) VALUES ('Dorper'),('Katahdin'),('Pelibuey'),('Blackbelly'),('Pelifolk'),('Suffolk'),('Dorset'),('Charollais'),('Hampshire'),('Cruza');
INSERT INTO producto (nombre, tipo, dias_retiro_sugeridos) VALUES
 ('Bacterina clostridial','vacuna',0),('Contra neumonía','vacuna',0),('Contra ántrax','vacuna',0),
 ('Vitaminas A, D y E','vitamina',0),('Complejo B','vitamina',0),('Selenio con vitamina E','selenio',0),
 ('Ivermectina','desparasitante',28),('Albendazol','desparasitante',14),('Closantel','desparasitante',28);
