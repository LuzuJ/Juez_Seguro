# Arquitectura Modelo C4

[[_TOC_]]

## Contexto

Esta página describe la arquitectura del sistema con la notación C4, que va del contexto general a los contenedores y luego a los componentes internos. El enfoque resalta los componentes de seguridad y refleja el sistema desplegado y en ejecución sobre Azure. La firma de la sentencia se realiza en el navegador del juez con una clave única del tribunal. La firma de umbral k-de-n con FROST y DKG se documenta como límite conocido y trabajo futuro en la sección final.

Para ubicar cada componente en el repositorio revisa la [Estructura del Proyecto](/06-Estructura-del-Proyecto). Para el detalle de los endpoints revisa la [Referencia de API](/07-Referencia-de-API).

## Nivel 1, contexto del sistema

Muestra quién usa el sistema y con qué sistemas externos habla. Cinco actores humanos, que son el juez, el secretario, el auditor, el administrador y el ciudadano, usan el sistema desde el navegador sobre HTTPS. El sistema delega la autenticación en Microsoft Entra ID con OIDC y PKCE, y la autorización es propia a partir del Padrón y el rol.

![image.png](/.attachments/image-c5877e15-7436-4719-a9fd-0bf774b847eb.png)

## Nivel 2, contenedores

Muestra las piezas desplegables y cómo se comunican. Todo el tráfico externo entra por el borde TLS de Caddy, que es la única entrada pública y enruta por prefijo hacia las consolas web en `/app`, el portal público en la raíz, el API Gateway en `/api`, la API de consulta en `/consulta` y Grafana en `/grafana`. El gateway habla con la base del Padrón y publica los fallos en NATS JetStream sobre mTLS. De ahí los consumen el validador que verifica firma e integridad, la persistencia que mantiene el ledger en la base de fallos y la auditoría que escribe en la base de auditoría aislada. Una red interna de observabilidad con Prometheus, Loki y Grafana recolecta métricas y logs sin exposición pública.

![c4-2-diagrama-contenedores.png](/.attachments/c4-2-diagrama-contenedores-bcda512d-5604-4474-8f9b-9c34cc87483d.png)

## Nivel 3, componentes del API Gateway

El gateway es la única puerta a la lógica y es la frontera de seguridad. Concentra la autenticación, la autorización y la depuración. Cada componente corresponde a un paquete real de `internal/` o de `cmd/gateway`. Reúne el login OIDC, la identificación anti enumeración, la sesión HMAC, el bloqueo por intentos, el control de acceso por rol resuelto en el servidor, la depuración de metadatos de red, la mensajería cifrada, la auditoría consultable, la gobernanza multifirma y las métricas.

![c4-3-diagrama-componentes.png](/.attachments/c4-3-diagrama-componentes-7abff865-b1ba-4c2e-8a2d-28480aea4468.png)

## Componentes de seguridad por contenedor

| Contenedor | Componentes de seguridad | SEC |
|---|---|---|
| Consola web en el navegador | Firma Ed25519 en memoria de la pestaña con clave única, saneamiento de metadatos portado a TypeScript que falla cerrado, uso de `textContent` contra XSS y sesión en `sessionStorage` y nunca en `localStorage` | 27, y parcial en 13 y 16 |
| Borde TLS con Caddy | HTTPS de Let's Encrypt, HSTS, CSP estricta que solo admite scripts del propio origen, X-Frame-Options, nosniff, Referrer-Policy y ocultamiento de la versión del servidor | 28 |
| API Gateway | Denegación anti enumeración, sesión HMAC con caducidad, bloqueo por intentos, control de acceso por rol resuelto en el servidor, depuración de red, OIDC con PKCE, gobernanza multifirma, mensajería cifrada y auditoría consultable persistente | 01, 02, 04, 05, 20, 26, 30 |
| MS Validador | Verificación Ed25519 según la RFC 8032 con la biblioteca estándar, integridad con SHA-256, ventana anti replay de 10 minutos y rechazo de firmantes suspendidos | 06, 07, 10, 16, 17 |
| MS Persistencia | Ledger encadenado por hash, anonimato estructural sin identidad del emisor, sello temporal UUIDv7 inmutable y verificación periódica de integridad | 12, 22, 23, 24 |
| MS Auditoría | Registro físicamente aislado, referencia pseudónima verificable e identidad cifrada hacia una clave de umbral de auditoría | 18, 19 |
| PostgreSQL en tres instancias | Aislamiento físico de bases y credenciales, TLS con certificado de cliente, mínimo privilegio con un usuario de aplicación sin permisos de definición, triggers que impiden actualizar o borrar y cifrado en reposo | 21, 25 |
| Observabilidad | Red interna aislada sin puertos públicos, Grafana con login propio y métricas en un puerto que el borde no enruta | — |

## Notas de estado y límites conocidos

- Firma de umbral como límite conocido. El producto web firma la sentencia con una clave única del tribunal en Ed25519 estándar, verificable por el validador sin cambios. El protocolo de umbral k-de-n con FROST y DKG, que reparte la clave entre varios jueces, existe como lógica criptográfica en la librería `frost-ed25519` pero no se ejecuta en el navegador. Llevarlo al cliente web es trabajo futuro. Se declara de forma abierta, es una decisión de alcance y no una omisión silenciosa.
- Sobre mTLS. Es efectivo en la red interna, con NATS y PostgreSQL usando certificados. En el borde público Caddy termina TLS estándar sobre HTTPS.
- Cifrado del documento. El documento de la sentencia viaja firmado e íntegro, pero no cifrado de extremo a extremo. La confidencialidad la aportan el TLS de tránsito y el cifrado en reposo de la base. Es una mejora futura.
- Estado en memoria del gateway. Los nonces de sesión y el bloqueo por intentos viven en memoria y se reinician con el gateway. En producción se trasladarían a un almacén con expiración.
- Notarización externa. Estaba contemplada en el diseño original, no está implementada y es trabajo futuro.
