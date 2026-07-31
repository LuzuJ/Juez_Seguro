# Comparativo Monolito vs Microservicios

[[_TOC_]]

## Contexto

Esta página explica por qué la aplicación pasó de una arquitectura monolítica a una de microservicios. Describe el punto de partida, la arquitectura implementada, la separación de la base de datos, los patrones aplicados y un cuadro comparativo. La idea central es que en este dominio la separación no solo mejora la escalabilidad, también refuerza la seguridad.

## Arquitectura monolítica de partida

![comparativo-1-monolito.png](/.attachments/comparativo-1-monolito-55d7c71b-6e48-4e72-a0ec-8d59f22295db.png)

Un monolito tiene un único despliegue, una sola base de datos compartida y toda la lógica en el mismo proceso.

Para este dominio esas características traen limitaciones críticas de seguridad.

- Una sola base de datos mezcla las identidades del juez, los fallos anónimos y la auditoría. Un administrador comprometido lo ve todo y puede correlacionar la identidad con el fallo, lo que rompe el anonimato.
- Un fallo en cualquier módulo compromete todo el proceso, así que el radio de impacto es total.
- No hay una frontera de confianza interna. La superficie pública y la lógica sensible comparten el mismo espacio de memoria.
- Es difícil aplicar el mínimo privilegio por función.

## Arquitectura de microservicios implementada

![comparativo-2-microservicios.png](/.attachments/comparativo-2-microservicios-885658e4-fac5-4853-ae0b-c1e4cf32c6c4.png)

Cada servicio tiene una responsabilidad única.

| Servicio | Responsabilidad | Tecnología |
|---|---|---|
| Gateway | Identificación, sesión, control de acceso por rol y OIDC | Go |
| Validador | Verificación de firma de grupo e integridad | Go |
| Persistencia | Ledger de fallos encadenado | Go y PostgreSQL |
| Auditoría | Registro aislado e inmutable | Go y PostgreSQL |
| Portal y consolas | Superficies web | TypeScript y nginx |
| Borde | TLS y enrutamiento | Caddy |

La comunicación entre servicios es asíncrona por NATS JetStream sobre mTLS. El borde enruta por prefijo hacia el gateway, la persistencia para la consulta pública y las superficies web.

## Refactorización de la base de datos

La única base del monolito se separó en tres instancias de PostgreSQL físicamente aisladas, sin usuarios ni contraseñas compartidos.

| Zona | Contiene | Por qué está separada |
|---|---|---|
| Padrón | Cuentas, roles y expedientes, la identidad del juez | Es la zona de identidad y nunca toca los fallos |
| Fallos | Ledger de sentencias anónimas | No tiene ninguna columna capaz de contener identidad |
| Auditoría | Eventos con pseudónimo e identidad cifrada | Está aislada y la revelación exige un quórum k-de-n |

El resultado de seguridad es que un administrador que comprometa una zona no puede correlacionarla con las otras. El anonimato del juez deja de depender de la buena fe del operador y pasa a ser una propiedad estructural.

## Patrones de microservicios aplicados

| Patrón | Dónde | Para qué |
|---|---|---|
| API Gateway | `cmd/gateway` y el borde Caddy | Punto único de entrada que centraliza la autenticación, el control de acceso por rol y la depuración de metadatos |
| Base de datos por servicio | Tres PostgreSQL aisladas | Aislamiento de datos y mínimo privilegio por zona |
| Mensajería asíncrona de publicación y suscripción | NATS JetStream | Desacople entre servicios y reentrega durable si un consumidor está caído |
| Fallar cerrado | Todos los servicios | Ante un error o una duda, se deniega por defecto sin degradar la seguridad |

La reentrega durable de JetStream se comprobó en vivo. Un fallo emitido antes de aplicar las migraciones quedó retenido y se persistió solo cuando las tablas existieron.

## Cuadro comparativo

| Criterio | Monolito | Microservicios implementados |
|---|---|---|
| Aislamiento de datos | Una base compartida | Tres bases aisladas de identidad, fallos y auditoría |
| Radio de impacto de un fallo | Total | Acotado a un servicio |
| Fronteras de confianza internas | No | Sí, entre el borde, el backend y las zonas de datos |
| Mínimo privilegio por función | Difícil | Por servicio y por usuario de base de datos |
| Escalado | Todo o nada | Por servicio |
| Despliegue y CD | Un solo artefacto | Contenedores independientes con despliegue aprobado |
| Anonimato del juez | Depende del operador | Propiedad estructural por la separación física |

Para este dominio la arquitectura de microservicios no es solo una decisión de escalabilidad. Es un control de seguridad de primer orden, porque convierte el anonimato y el aislamiento en propiedades de la arquitectura y no en promesas de configuración.
