# Documento Técnico

[[_TOC_]]

## Contexto

Esta página reúne el detalle técnico del sistema. Cubre los objetivos de seguridad, la arquitectura, el flujo completo de un fallo, los componentes, las decisiones de diseño, el stack y los límites conocidos. Está pensada para quien necesita entender cómo funciona el sistema por dentro y defender esas decisiones.

Asignatura Desarrollo de Software Seguro, Escuela Politécnica Nacional, periodo 2026-A. Equipo Lynx Core. Versión de la plataforma totalmente web.

## Resumen ejecutivo

El Juez Seguro es un sistema judicial cloud native con arquitectura zero trust que permite emitir fallos judiciales anónimos y a la vez legalmente auditables, todo desde el navegador. El problema que resuelve es proteger la identidad del juez emisor frente a represalias, presiones o corrupción sin renunciar a la trazabilidad legal. La identidad nunca se almacena junto al fallo y solo podría revelarse mediante un proceso de autoridades independientes.

El modelo de amenaza asume el peor escenario. Red pública hostil, administradores de base de datos comprometidos y servidores en la nube vulnerados. Ninguna pieza individual del sistema es de confianza.

Las garantías del producto entregado son tres.

- Legitimidad verificable. Cada fallo lleva una firma Ed25519 que cualquiera puede verificar contra la clave pública del tribunal. Esa firma prueba que lo emitió una autoridad legítima.
- Anonimato por diseño. La base de fallos no tiene ninguna columna capaz de contener la identidad del juez. Los metadatos se depuran antes de firmar y la auditoría usa referencias pseudónimas.
- Firma de umbral k-de-n como objetivo de diseño. El esquema de firma de grupo con criptografía de umbral basado en FROST y Ed25519 es el corazón conceptual del proyecto y existe como librería. En la plataforma web la firma se realiza hoy con una clave única del tribunal. Ejecutar el protocolo de umbral íntegro en el navegador es trabajo futuro, y se detalla en la sección de estado y límites conocidos. Esto se declara de forma abierta, es una decisión de alcance y no una omisión.

## Objetivos de seguridad

| Objetivo | Cómo se logra |
|---|---|
| Anonimato del emisor | La firma de grupo demuestra la pertenencia al tribunal sin identificar al individuo. La base de fallos no tiene ninguna columna capaz de contener identidad |
| Auditabilidad reversible | La identidad viaja cifrada hacia una clave de umbral. Solo k-de-n auditores colaborando pueden revelarla |
| Integridad e inmutabilidad | Ledger encadenado por hash, triggers que solo permiten agregar y verificación periódica de integridad |
| Confidencialidad en tránsito y reposo | mTLS en la comunicación interna, cifrado en reposo de los datos sensibles como la mensajería del despacho con AES-256 y aislamiento físico de las bases |
| Separación de funciones | Roles disjuntos de juez, secretario, auditor y administrador. Ningún rol acumula poderes de otro |
| Gobernanza | Las operaciones que degradan la seguridad exigen aprobación multifirma |

## Arquitectura general

El sistema es totalmente web. Las consolas por rol y el portal público corren en el navegador, y un backend de microservicios desplegado en la nube y no confiable vive tras un borde TLS. La firma de la sentencia ocurre en el navegador del juez.

El detalle de contenedores y componentes de seguridad está en la [Arquitectura Modelo C4](/05-Arquitectura-C4), con los diagramas fuente en C4-PlantUML.

### Flujo de emisión de un fallo de extremo a extremo

1. El juez revisa el expediente y redacta la sentencia en su consola web. Antes de firmar, el navegador sanea los metadatos como autor, dispositivo, IP, sesión y ubicación. La verificación falla cerrado, de modo que si tras sanear aún quedan datos identificatorios no se firma.
2. La firma se produce en el navegador con Ed25519 mediante `@noble/ed25519`. La clave del tribunal vive solo en la memoria de la pestaña y nunca se persiste. Con el documento y la firma se arma el sobre del fallo.
3. El gateway autentica la sesión, aplica el control de acceso por rol resuelto contra el Padrón, depura los metadatos de red y encola el fallo en NATS JetStream sobre mTLS. Al emitir, la causa pasa a estado resuelto.
4. El validador comprueba la firma y la integridad del contenido contra la clave pública del tribunal. Si es legítimo lo reenvía y rechaza a los firmantes suspendidos.
5. La persistencia lo escribe como un nuevo bloque del ledger encadenado por hash, sin ninguna identidad del emisor.
6. En paralelo, la auditoría genera un registro aislado en una segunda base de datos con una referencia pseudónima, para la trazabilidad sin exponer al juez.
7. El portal público lista el fallo y verifica la firma en el navegador del ciudadano contra la clave pública del tribunal. Una firma válida prueba la legitimidad sin revelar quién la emitió.

## Componentes

| Componente | Tecnología | Responsabilidad |
|---|---|---|
| Consola web por rol | Vite, TypeScript y nginx | Superficies de administrador, secretaría, juez y auditor tras el login institucional. En la del juez se firma con Ed25519 y se sanean metadatos en el navegador |
| Portal público | Vite, TypeScript y nginx | Consulta y verificación Ed25519 en el navegador |
| Gateway | Go | Identificación, sesión HMAC, control de acceso por rol, depuración de red, login OIDC y gobernanza |
| Validador | Go | Verificación de firma de grupo, integridad y rechazo de firmantes suspendidos |
| Persistencia | Go y PostgreSQL | Ledger de fallos encadenado y verificación periódica de integridad |
| Auditoría | Go y PostgreSQL | Registro aislado, pseudónimos y material de revelación k-de-n |
| Padrón | PostgreSQL | Cuentas, roles y expedientes persistentes, la zona de identidad |
| Borde | Caddy | TLS público con Let's Encrypt y enrutamiento por prefijo |
| Mensajería | NATS JetStream | Transporte asíncrono con mTLS entre microservicios |

Sobre el aislamiento de datos, hay tres instancias de PostgreSQL físicamente separadas. Una para fallos que es anónima, otra para auditoría que está aislada y otra para el Padrón que guarda la identidad. No comparten usuarios ni contraseñas. Un administrador de base de datos que comprometa una zona no puede correlacionarla con las otras.

## Decisiones de diseño relevantes

- Verificación Ed25519 sin emparejamientos. Una firma agregada de FROST sobre Ed25519 es una firma Ed25519 estándar según la RFC 8032, así que se verifica con `crypto/ed25519` de la biblioteca estándar de Go, que es auditada y de tiempo constante. Se evita implementar criptografía a mano.
- El rol no viaja en el token de sesión. El token solo lleva el sujeto, un nonce y una firma HMAC. El rol se resuelve en el servidor contra el Padrón en cada petición, de modo que es imposible inyectar o escalar el rol desde el cliente.
- La autenticación no es lo mismo que la autorización. El login institucional con Entra ID confirma la identidad, pero el acceso además exige estar registrado en el Padrón con un rol. Un usuario institucional cualquiera queda autenticado pero se le deniega el acceso.
- Fallar cerrado. Ante un error de base de datos o una verificación indeterminada, el sistema deniega por defecto.

## Stack tecnológico

- Frontend web con TypeScript y Vite, servido por nginx. La firma en el navegador usa `@noble/ed25519` y el saneamiento de metadatos está portado a TypeScript.
- Backend en Go 1.26.5 con la biblioteca estándar para Ed25519, `pgx` para PostgreSQL, `nats.go` para la mensajería, `go-oidc` y `oauth2` para el login con PKCE y `prometheus/client_golang` para las métricas.
- Datos en tres instancias de PostgreSQL 18 aisladas, con TLS por certificado de cliente, triggers que solo permiten agregar y un usuario de aplicación con mínimo privilegio.
- Mensajería y borde con NATS JetStream sobre mTLS y Caddy con TLS de Let's Encrypt, HSTS y CSP.
- Observabilidad con Prometheus, Grafana y Loki con Promtail, en una red interna sin exposición pública.
- DevOps con Azure DevOps. La integración continua corre Gitleaks, GoSec, cargo-audit y la compilación estricta de TypeScript. El despliegue pasa por aprobación manual y toma su configuración de un Variable Group. Las imágenes van en Docker sobre distroless y sin root, con despliegue en una máquina virtual de Azure.

Sobre el cliente de escritorio, el repositorio conserva un cliente Tauri y Rust en la carpeta `cliente-magistrado`. Fue la implementación de referencia original de alta seguridad, con firma FROST local, outbox cifrado y purga de memoria. No forma parte del producto web entregado. Se mantiene como evidencia histórica y como base para el trabajo futuro de firma de umbral en el navegador.

## Seguridad de la aplicación en CI y CD

El pipeline de integración continua ejecuta en cada cambio lo siguiente.

- Gitleaks para detectar secretos filtrados
- GoSec para el análisis estático de seguridad del código Go
- cargo-audit para vulnerabilidades conocidas en dependencias de Rust
- La compilación estricta de TypeScript
- Las pruebas unitarias y de integración de Go y de Rust

## Capacidades adicionales de la plataforma web

Sobre el flujo base se implementaron además estas capacidades.

- Emisión de la sentencia en el navegador. El juez firma la sentencia desde la consola web con la clave del tribunal. El documento se sanea y se remite. Al emitir, la causa pasa a estado resuelto y así se cierra el ciclo entre la causa y la sentencia. Se verificó la interoperabilidad de la firma entre el navegador y el backend.
- Mensajería del despacho. Un hilo de comunicación por causa entre la secretaría y el juez ponente, con remitentes por función y no por nombre, y mensajes cifrados en reposo con AES-256-GCM. No rompe el anonimato del juez.
- Baja de cuentas con re-sorteo. El administrador puede retirar una cuenta. Las causas pendientes de un juez dado de baja se re-sortean, con un ancla que impide quedarse sin el último administrador.
- Auditoría consultable persistente. El registro que consulta el auditor se persiste y sobrevive a los reinicios.
- Observabilidad. Métricas de aplicación por endpoint, tableros y logs centralizados de los microservicios, en una red interna sin exposición pública.

## Estado y límites conocidos

Aquí se declaran los límites con honestidad técnica.

- Los 30 requisitos SEC están implementados y probados. El detalle está en la [Trazabilidad de requisitos SEC](/09-Trazabilidad-SEC-Common-Criteria).
- La firma de umbral está implementada y validada con vectores reales entre Rust y Go. La emisión web firma hoy con una clave única del tribunal y no con el umbral k-de-n en el navegador. Es un límite documentado.
- El cifrado del documento de extremo a extremo a nivel de contenido existe como módulo pero aún no está cableado en el flujo vivo. El documento se publica en claro y la confidencialidad recae hoy en el cifrado en reposo y el mTLS de transporte.
- El estado efímero del gateway, como los nonces, el bloqueo por intentos y el estado del login, vive en memoria y se restablece al reiniciar.
- La notarización externa con Trillian y OpenTimestamps está planeada y no implementada.

## Despliegue

El sistema se despliega con docker compose y todas las imágenes se construyen desde el repositorio. El borde Caddy obtiene de forma automática el certificado TLS de Let's Encrypt para el dominio público y es la única entrada desde Internet. Las bases de datos y la mensajería nunca se exponen. La guía paso a paso está en la documentación de ejecución del repositorio.
