# Listado de Componentes de Seguridad

[[_TOC_]]

## Contexto

Esta página es el inventario de los controles de seguridad implementados. Para cada control se indica qué hace, qué propiedad protege y el requisito SEC asociado. La correspondencia detallada entre los requisitos SEC y Common Criteria está en la [Trazabilidad de requisitos SEC](/09-Trazabilidad-SEC-Common-Criteria).

## Identidad y control de acceso

| Componente | Qué hace | Propiedad | SEC |
|---|---|---|---|
| Autenticación OIDC con OAuth 2.0, PKCE y Entra ID | Login institucional delegado. La plataforma nunca almacena contraseñas | Autenticación | 02, 04 |
| Credencial de sesión HMAC | Token firmado con sujeto, nonce y caducidad. El rol no viaja en el token | Integridad de sesión | 04 |
| Control de acceso por rol con cuatro roles disjuntos | Autoriza por función. El rol se resuelve en el servidor en cada petición | Autorización y separación de funciones | 01 |
| Allowlist de dominios | Solo pasan los correos institucionales | Control de acceso | 02 |
| Bloqueo por intentos | Frena la fuerza bruta y la enumeración | Anti abuso | 05 |
| Control de acceso por nivel | El juez solo ve las causas asignadas y de su nivel de reserva | Confidencialidad | 06 |
| Denegación genérica | El mismo mensaje para un caso inexistente y uno no autorizado | Anti enumeración | 02 |

## Comunicaciones y borde

| Componente | Qué hace | Propiedad | SEC |
|---|---|---|---|
| Borde TLS con Caddy y Let's Encrypt | HTTPS como única entrada pública, con certificado automático | Confidencialidad en tránsito | 28 |
| mTLS interno con NATS JetStream | Autenticación mutua entre microservicios | Confidencialidad e integridad interna | 28 |
| Cabeceras de seguridad | HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy y CSP | Defensa frente a XSS y clickjacking | 08 |
| Depuración de metadatos de red | El gateway elimina la IP y las huellas del navegador antes de procesar | Anonimato | 26 |
| Segmentación de red | Bases de datos, mensajería y métricas sin puertos públicos | Reducción de superficie | 28 |

## Criptografía y anonimato

| Componente | Qué hace | Propiedad | SEC |
|---|---|---|---|
| Verificación de firma de grupo Ed25519 | Comprueba que el fallo proviene del tribunal sin identificar al juez | Anonimato y autenticidad | 13, 15, 16 |
| Firma en el cliente y el navegador | La clave privada firma de forma local y nunca sale al backend | No repudio y anonimato | 15 |
| Cifrado en reposo AES-256-GCM | Protege la mensajería del despacho y el outbox del cliente | Confidencialidad en reposo | 25 |
| Saneamiento de metadatos del documento | Elimina autor, dispositivo, IP, sesión y ubicación antes de firmar. Falla cerrado si queda residuo | Anonimato | 27 |
| Referencia pseudónima y desanonimización k-de-n | La identidad viaja cifrada hacia una clave de umbral. Solo un quórum la revela | Auditabilidad reversible | 19, 15 |
| Anti replay | Nonce UUIDv7, ventana de 10 minutos y nonce de un solo uso | Integridad temporal | 23 |

## Persistencia e inmutabilidad

| Componente | Qué hace | Propiedad | SEC |
|---|---|---|---|
| Tres zonas PostgreSQL aisladas | Fallos anónima, Auditoría aislada y Padrón de identidad, sin credenciales compartidas | Aislamiento de datos | 12, 18 |
| Usuario de aplicación de mínimo privilegio | La aplicación solo manipula datos. Las tablas las crea el usuario privilegiado en las migraciones | Mínimo privilegio | 18 |
| Ledger encadenado por hash | Cada fallo es un bloque enlazado y detecta la alteración | Integridad e inmutabilidad | 24 |
| Auditoría que solo permite agregar por triggers | La base rechaza modificar o borrar eventos | Inmutabilidad | 21 |
| Verificación periódica de integridad | Comprueba la cadena y alerta ante la alteración | Detección de manipulación | 22 |
| Registro de auditoría persistente | El historial consultable sobrevive a los reinicios | Trazabilidad | 20 |
| Sello temporal UUIDv7 | Marca de tiempo ordenable e inmutable | No repudio temporal | 23 |

## Gobernanza y resiliencia

| Componente | Qué hace | Propiedad | SEC |
|---|---|---|---|
| Multifirma de gobernanza de m de n | Los cambios críticos exigen aprobación conjunta | Control de cambios | 30 |
| Suspensión de firmantes | El validador rechaza fallos de firmantes suspendidos | Revocación | 07 |
| Patrón Outbox cifrado del cliente | Reintenta sin volver a firmar ante una red intermitente | Disponibilidad e integridad | 09, 11 |
| Jitter de transmisión | Difiere el envío para ocultar el momento de emisión | Anonimato temporal | 14 |
| Fallar cerrado | Ante un error o una duda, se deniega por defecto | Robustez | — |

## Ingeniería y operación segura

| Componente | Qué hace |
|---|---|
| Análisis estático en CI con GoSec | Revisa la seguridad del código Go en cada cambio |
| Detección de secretos con Gitleaks | Bloquea credenciales filtradas en el historial |
| Auditoría de dependencias con cargo-audit | Detecta vulnerabilidades conocidas en dependencias |
| SQL totalmente parametrizado | Inmunidad a la inyección SQL sin concatenación |
| Interfaz con textContent | Sin innerHTML, por lo que no hay superficie de XSS por interpolación |
| Imágenes distroless y sin root | Contenedores mínimos, sin shell ni usuario privilegiado |
| Despliegue con aprobación manual | El despliegue pasa por una compuerta auditable |
| Observabilidad con Prometheus, Grafana y Loki | Métricas por endpoint y logs centralizados de los microservicios |
