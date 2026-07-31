# Estructura del Proyecto

[[_TOC_]]

## Contexto

Esta página es el mapa del repositorio. Explica qué hace cada carpeta, cada subcarpeta y cada archivo relevante, además de los Dockerfile, los pipelines y los servicios del despliegue. La idea es que cualquiera del equipo pueda ubicar una pieza y explicar para qué sirve sin abrir el código a ciegas.

Para el detalle de los endpoints HTTP revisa la [Referencia de API](/07-Referencia-de-API).

## Visión general

El Juez Seguro es una plataforma judicial web de microservicios con enfoque zero trust. Es un monorepo que reúne el backend en Go con varios microservicios, los frontends en TypeScript, un cliente de escritorio en Rust y Tauri que se conserva como referencia, y toda la infraestructura como código.

| Carpeta raíz | Qué contiene |
|---|---|
| `cmd/` | Puntos de entrada de los microservicios Go, un `main.go` por servicio |
| `internal/` | Lógica de negocio pura y adaptadores en Go, compartidos por los servicios |
| `consola-web/` | Frontend de las consolas por rol para administrador, secretaría, juez y auditor |
| `portal-consulta/` | Frontend del portal público de consulta y verificación |
| `cliente-magistrado/` | Cliente de escritorio de referencia en Tauri y Rust. No forma parte del producto web |
| `infra-ops/` | Infraestructura como código con docker-compose, Caddy, PostgreSQL, NATS, observabilidad, pipelines y scripts |
| `docs/` | Documentación de arquitectura, ejecución y entregables |
| Raíz | Dockerfile, `go.mod` y `go.sum`, y la configuración del repositorio y de CI |

## Backend Go en cmd

Cada subcarpeta es un ejecutable independiente. Todos comparten `internal/` y el mismo `go.mod`.

### cmd/gateway, el API Gateway

Es la frontera de seguridad y la única puerta pública a la lógica. Autentica, autoriza y depura. Concentra la mayoría de los requisitos SEC.

| Archivo | Qué hace |
|---|---|
| `main.go` | Arranque. Cablea la identificación, la sesión HMAC, el bloqueo por intentos y el control de acceso por rol. Elige almacenes en memoria para desarrollo o PostgreSQL para producción, y levanta el servidor HTTP y el de métricas |
| `servidor.go` | Estructura del servidor, registro de rutas y handlers base de emisión de fallos, expedientes y auditoría, con sus middlewares |
| `oauth.go` | Handlers del login institucional OIDC. Inician el flujo y emiten la sesión tras validar el token de identidad |
| `gestion.go` | Handlers de provisión de cuentas y roles, y de expedientes, con su alta, su sorteo, su listado y sus validaciones |
| `mensajes.go` | Mensajería del despacho. Hilo por causa entre secretaría y juez ponente, cifrado en reposo y remitentes por función |
| `gobernanza.go` | Handler de cambios críticos con multifirma |
| `metricas.go` | Métricas de Prometheus sobre peticiones, latencia y solicitudes en curso, y el servidor de `/metrics` en el puerto interno 2112 |
| `memoria.go` | Adaptadores en memoria de los puertos, solo para desarrollo y pruebas |
| `padron_pg.go` | Adaptadores PostgreSQL del Padrón con cuentas, roles, expedientes y mensajes. Persistentes, con mínimo privilegio y consultas parametrizadas |
| `auditoria_pg.go` | Adaptador PostgreSQL del registro de auditoría consultable, que sobrevive a los reinicios |
| `*_test.go` | Pruebas unitarias de cada área |

### cmd/ms-validador, el motor de validación

Verifica la integridad y la firma de grupo del tribunal antes de persistir. No toca la base de datos.

| Archivo | Qué hace |
|---|---|
| `main.go` | Arranque. Toma la clave pública del tribunal de una variable de entorno |
| `servidor.go` y `consumidor.go` | Servidor HTTP de salud y consumidor de NATS. Valida cada sobre y reenvía los legítimos, descarta los inválidos |

### cmd/ms-persistencia, el servicio de ledger

Persiste los fallos de forma anónima y encadenada, verificando la firma antes de almacenar.

| Archivo | Qué hace |
|---|---|
| `main.go` | Arranque. Conexión a PostgreSQL con un rol de mínimo privilegio y mTLS |
| `servidor.go` | API HTTP de consulta pública de fallos y de verificación de integridad |
| `consumidor.go` | Consumidor de NATS que escribe cada fallo validado como un bloque del ledger |
| `integridad.go` | Verificación periódica de la integridad de la cadena |

### cmd/ms-auditoria, el registro aislado

Consume los fallos validados y agrega un evento en la base de auditoría, físicamente separada.

| Archivo | Qué hace |
|---|---|
| `main.go`, `servidor.go` y `consumidor.go` | Arranque, salud y consumidor de NATS que persiste eventos con una referencia pseudónima |

### cmd/firmar, herramienta de prueba

`main.go` genera una clave Ed25519 del tribunal, firma un documento y emite un sobre de fallo en JSON listo para enviar. Sirve para probar el flujo sin frontend.

## Backend Go en internal

Aquí vive la lógica pura separada de la red. Los servicios de `cmd/` dependen de estos paquetes. Cada paquete trae su archivo de pruebas.

| Paquete | Qué hace | SEC |
|---|---|---|
| `acceso/` | Control de acceso de la frontera. RBAC en `roles.go` y bloqueo por intentos en `lockout.go` | 01, 05 |
| `identidad/` | Identificación inicial del usuario con denegación anti enumeración que no revela si la cuenta existe | 02 |
| `sesion/` | Credencial de sesión HMAC-SHA256 con nonce y caducidad, infalsificable | 04 |
| `oidc/` | Adaptador OpenID Connect con Authorization Code y PKCE contra Entra ID, que valida el token de identidad | 02 |
| `expedientes/` | Control de acceso a expedientes por nivel en `expedientes.go` y sorteo criptográfico del juez en `sorteo.go` | 06 |
| `crypto/` | Utilidades criptográficas. El puerto de verificación en `firma.go`, la verificación de firma de grupo Ed25519 en `firma_grupo.go`, el hashing en `hashing.go`, la integridad en `integridad.go` y la verificación pública en `verificacion_publica.go`. Cero cripto casera | 07, 10, 16, 17 |
| `contracts/` | Contratos de mensajería como el sobre del fallo, la sentencia penal y los asuntos de NATS, más el esquema JSON canónico | — |
| `domain/` | Lógica de negocio pura. El fallo en `fallo.go` y el registro de auditoría en `registro_auditoria.go`, sin dependencias externas | 12, 19 |
| `persistencia/` | Puertos y adaptadores de almacenamiento. Fallos anónimos en `fallos.go` y `fallos_pg.go`, ledger encadenado en `ledger.go`, sello temporal UUIDv7 en `sello.go`, verificación de integridad en `integridad.go` y auditoría en `auditoria.go` y `auditoria_pg.go` | 12, 22, 23, 24 |
| `auditoria/` | Registro de eventos consultable con filtros, restringido por rol | 20 |
| `cifrado/` | Cifrado autenticado en reposo con AES-256-GCM para documentos | 25 |
| `mensajeria/` | Cliente de NATS con mTLS obligatorio en `nats.go`, `jetstream.go` y `config.go` | 28 |
| `suspension/` | Lista de habilitaciones revocadas que rechaza fallos de firmantes suspendidos | 07 |
| `transito/` | Depuración de metadatos de red como la IP y las huellas del navegador en el gateway | 26 |
| `gobernanza/` | Multifirma de m de n para desactivar controles críticos | 30 |

Los archivos de vectores en `internal/crypto` validan la interoperabilidad de firmas entre Rust y Go con vectores reales.

## Frontends en TypeScript

### consola-web, las consolas por rol

Es la aplicación principal. Se sirve con nginx bajo `/app`. El login institucional detecta el rol y monta su consola.

| Archivo | Qué hace |
|---|---|
| `src/main.ts` | Punto de entrada. Captura la sesión del fragmento, resuelve el perfil y monta la consola del rol |
| `src/api.ts` | Cliente del gateway. Adjunta la sesión y maneja los errores. La sesión vive en `sessionStorage`, nunca en `localStorage` |
| `src/ui.ts` | Utilidades de DOM sin framework. Todo con `textContent` para evitar XSS |
| `src/roles/admin.ts` | Consola de administrador para provisionar cuentas, asignar rol, dar de baja y gobernanza |
| `src/roles/secretaria.ts` | Consola de secretaría para ingresar la causa, sortear, listar causas y mensajería |
| `src/roles/juez.ts` | Consola del juez con bandeja, revisión del expediente, compositor de sentencia y emisión firmada |
| `src/roles/firma.ts` | Firma en el navegador con `@noble/ed25519`. Carga o genera la clave y arma el sobre del fallo |
| `src/roles/saneamiento.ts` | Saneamiento de metadatos portado a TypeScript, que falla cerrado |
| `src/roles/auditor.ts` | Consola del auditor para consultar el registro con filtros |
| `src/roles/mensajeria.ts` | Componente del hilo de mensajería por causa, con refresco por sondeo |
| `src/styles.css` | Estilos de la aplicación |
| `Dockerfile` | Build de la aplicación y la imagen nginx que la sirve |
| `vite.config.ts`, `tsconfig.json`, `package.json` | Configuración de build con base `/app/`, TypeScript estricto y dependencias |

### portal-consulta, el portal público

Es una aplicación sin login para consultar fallos y verificar la firma en el navegador del ciudadano. Está formada por `src/main.ts` con la lógica de consulta y verificación Ed25519, `src/styles.css`, un `Dockerfile` para nginx y sus archivos de configuración.

### cliente-magistrado, el cliente de escritorio de referencia

Es una aplicación Tauri v2 en Rust y TypeScript. No forma parte del producto web entregado. Se conserva como implementación de referencia de alta seguridad, porque implementa el umbral k-de-n real y los requisitos SEC del cliente.

La crate `crates/seguridad/` es el núcleo criptográfico puro, sin Tauri, sin interfaz y sin red. El archivo `src/lib.rs` es su fachada. El detalle de `src/` es el siguiente.

| Archivo | Qué hace | SEC |
|---|---|---|
| `claves.rs` | Generación local del par de claves de identidad del magistrado | 08 |
| `entropia.rs` | Fuente de aleatoriedad segura con verificación de salud previa a la firma | 09 |
| `firma_umbral.rs` | Firma de grupo por umbral k-de-n con FROST | 15, 10, 16 |
| `dkg.rs` | Generación distribuida de la clave del tribunal | 15 |
| `desanonimizacion.rs` | Revelación de identidad por umbral con k-de-n auditores | 15, 19 |
| `sesion.rs` | Gating de acciones críticas por autenticación y expiración de sesión | 03 |
| `jitter.rs` | Retrasos aleatorios en la transmisión contra el análisis de tráfico | 14 |
| `purga.rs` | Purga de claves y datos sensibles de la memoria volátil con zeroize | 11 |
| `saneamiento.rs` | Saneamiento de metadatos del documento antes de publicar, que falla cerrado | 27 |
| `lib.rs` | Fachada del núcleo puro que reexporta los módulos | — |

El subdirectorio `crates/seguridad/src/outbox/` contiene el patrón Outbox como lógica pura.

| Archivo | Qué hace | SEC |
|---|---|---|
| `mod.rs` | Núcleo del patrón Outbox, una cola local cifrada para redes intermitentes | 29 |
| `clave.rs` | Clave maestra de 256 bits del outbox y su custodia | 29, 11 |
| `entrada.rs` | Modelo de la cola y puertos de persistencia y transporte | 29 |
| `sincronizacion.rs` | Orquesta la retransmisión. Drena la cola y purga tras el acuse de recibo | 29 |

El subdirectorio `crates/seguridad/examples/` tiene ejemplos ejecutables de verificación. `revelar_identidad.rs` demuestra la desanonimización por umbral y `vector_umbral.rs` genera un vector de firma de umbral para validar la interoperabilidad con Go.

El resto de crates y la aplicación Tauri se reparten así.

| Ruta | Qué contiene | SEC |
|---|---|---|
| `crates/outbox-sqlcipher/src/lib.rs` | Adaptador SQLCipher del puerto de almacenamiento del outbox, sobre SQLite cifrado | 29 |
| `crates/ceremonia-dkg/src/main.rs` | Herramienta de línea de comandos de la ceremonia DKG que genera la clave de grupo del tribunal | 15 |
| `src-tauri/src/boveda.rs` | Custodia de la clave maestra del outbox en el llavero del sistema operativo | 29 |
| `src-tauri/src/transmisor.rs` | Transmisor HTTP que entrega los sobres encolados al gateway. Refresca la marca de emisión sin volver a firmar | 29 |
| `src-tauri/src/lib.rs` | Cableado de la aplicación Tauri con comandos, estado y arranque | — |
| `src-tauri/src/main.rs` | Punto de entrada del binario de escritorio | — |
| `src-tauri/build.rs`, `tauri.conf.json`, `capabilities/default.json`, `.cargo/audit.toml`, `icons/` | Build, configuración, permisos de Tauri, política de cargo-audit e iconos | — |
| `src/main.ts`, `src/styles.css`, `index.html`, `vite.config.ts`, `tsconfig.json`, `package.json` | Frontend del cliente y su build | — |

## Infraestructura en infra-ops

### Orquestación y borde

| Archivo | Qué hace |
|---|---|
| `docker-compose.yml` | Define todos los contenedores del stack y sus redes |
| `.env.example` | Plantilla de variables de entorno con contraseñas, OIDC y dominios |
| `caddy/Caddyfile` | Borde TLS con HTTPS de Let's Encrypt, cabeceras de seguridad y enrutamiento por prefijo |
| `nats/nats-server.conf` | Configuración de NATS con mTLS obligatorio |

### Bases de datos en postgres

| Archivo | Qué hace |
|---|---|
| `init-fallos.sql`, `init-auditoria.sql` e `init-padron.sql` | Inicialización de cada instancia aislada con usuarios, esquemas y mínimo privilegio |
| `migrations/0001_fallos.sql` | Tabla de fallos anónimos |
| `migrations/0002_ledger.sql` | Ledger inmutable encadenado por hash |
| `migrations/0003_auditoria.sql` | Registro de auditoría aislado |
| `migrations/0004_auditoria_inmutable.sql` | Triggers que impiden actualizar o borrar la auditoría |
| `migrations/0005_auditoria_identidad.sql` | Identidad cifrada para la revelación por umbral |
| `migrations/0006_padron.sql` | Padrón con cuentas, roles y expedientes |
| `migrations/0007_mensajes_auditoria.sql` | Tablas de mensajería cifrada y de auditoría consultable, con permisos de mínimo privilegio |
| `pg_hba.conf` | Reglas de conexión de PostgreSQL |

### Observabilidad en monitoring

| Archivo | Qué hace |
|---|---|
| `prometheus.yml` | Configuración de Prometheus que raspa el gateway y cAdvisor |
| `loki/config.yml` | Configuración de Loki como almacén de logs |
| `promtail/config.yml` | Promtail recoge los logs de los contenedores y los envía a Loki |
| `grafana/provisioning/datasources/*.yml` | Datasources autoprovisionados de Prometheus y Loki |
| `grafana/provisioning/dashboards/provider.yml` | Carga automática de dashboards |
| `grafana/dashboards/microservicios.json` | Dashboard de microservicios con RPS, latencia, códigos y logs |

### Scripts y agente

| Archivo | Qué hace |
|---|---|
| `scripts/backup-postgres.sh` | Respaldo con pg_dump de las tres bases hacia Azure Blob por cron |
| `scripts/generar-certs-dev.ps1` | Genera la CA y los certificados TLS de desarrollo para NATS y PostgreSQL |
| `scripts/setup-azure-devops.ps1` | Aprovisiona el proyecto y los work items en Azure Boards |
| `agente/Dockerfile` y `start.sh` | Agente self hosted de Azure DevOps en Docker para la CI y el CD |

### Pipelines de CI y CD

| Archivo | Qué hace |
|---|---|
| `infra-ops/azure-pipelines.yml` y el `azure-pipelines.yml` de la raíz | Integración continua. En cada cambio corre Gitleaks para secretos, GoSec para análisis estático de Go, cargo-audit para dependencias de Rust y la compilación estricta de TypeScript |
| `infra-ops/azure-pipelines-deploy.yml` | Despliegue. Al integrar en Develop genera el archivo de entorno desde el Variable Group, lo copia por SSH a la máquina virtual y ejecuta la reconstrucción con docker compose. Pasa por un entorno con aprobación manual |

## Docker

### Dockerfiles

| Dockerfile | Qué construye |
|---|---|
| `Dockerfile` de la raíz | Imagen de los microservicios Go. Multi etapa parametrizada por servicio. Compila estático y publica en distroless, sin root y sin shell |
| `consola-web/Dockerfile` | Build de la consola y la imagen nginx que la sirve |
| `portal-consulta/Dockerfile` | Build del portal y la imagen nginx |
| `infra-ops/agente/Dockerfile` | Imagen del agente self hosted de CI y CD con Go, Rust y herramientas |

### Servicios del docker-compose

| Servicio | Imagen | Rol |
|---|---|---|
| caddy | caddy:2-alpine | Borde TLS y única entrada pública por los puertos 80 y 443 |
| consola | juez-seguro/consola | Sirve la consola web en `/app` |
| portal | juez-seguro/portal | Portal público en la raíz |
| gateway | juez-seguro/gateway | API Gateway en `/api` y métricas en el puerto 2112 |
| validador | juez-seguro/validador | Verifica firma e integridad |
| persistencia | juez-seguro/persistencia | Ledger y API de consulta en `/consulta` |
| auditoria | juez-seguro/auditoria | Registro de auditoría aislado |
| nats | nats:2.10-alpine | Bus de mensajes con mTLS |
| postgres-fallos, postgres-auditoria y postgres-padron | postgres:18 | Las tres bases aisladas |
| prometheus | prom/prometheus | Métricas |
| cadvisor | cadvisor | Métricas de host y contenedor |
| loki y promtail | grafana/loki y grafana/promtail | Agregación de logs |
| grafana | grafana/grafana | Dashboards y logs en `/grafana` |

Las redes separan el núcleo entre gateway y NATS, el almacenamiento entre los servicios y PostgreSQL, y la observabilidad, que queda aislada sin puertos públicos. Hay volúmenes con nombre para los datos de cada base, NATS, Caddy, Prometheus, Grafana y Loki.

## Configuración raíz

| Archivo | Qué hace |
|---|---|
| `go.mod` y `go.sum` | Módulo Go y dependencias fijadas |
| `.gitignore` | Ignora artefactos de build, secretos y la carpeta de entregables locales |
| `.gitleaks.toml` | Configuración del escáner de secretos |
| `.dockerignore` | Excluye archivos del contexto de build |
| `.gitattributes` | Normalización de fin de línea |
| `README.md` | Presentación del proyecto |

## Cómo se separa el código

1. El dominio puro está separado de los adaptadores. Las carpetas de `internal/` no conocen HTTP ni SQL. Los `cmd/` y los archivos con sufijo `_pg` son los adaptadores.
2. Hay un microservicio por responsabilidad. El gateway es la frontera, el validador verifica, la persistencia mantiene el ledger y la auditoría lleva el registro.
3. Los datos están aislados. Tres bases PostgreSQL sin credenciales compartidas evitan que un compromiso correlacione zonas.
4. La criptografía usa solo librerías verificadas. Ed25519 de la biblioteca estándar de Go y frost-ed25519 en Rust. Nada de implementación casera.
5. Cada pieza tiene su archivo de pruebas.
6. La frontera es única. Todo entra por Caddy y las bases y el bus nunca quedan expuestos.
