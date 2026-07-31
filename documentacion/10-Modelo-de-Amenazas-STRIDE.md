# Modelo de Amenazas STRIDE

[[_TOC_]]

## Contexto

Esta página presenta el modelo de amenazas de la plataforma web con un análisis STRIDE por componente, centrado en los controles de seguridad reales. El modelo de amenaza de partida es zero trust, así que asume red pública hostil, administradores de base de datos comprometidos y servidores en la nube vulnerados.

El diagrama de flujo de datos y la generación de amenazas se elaboran en Microsoft Threat Modeling Tool a partir del archivo `.tm7`. Esta página define el DFD con sus fronteras de confianza y el análisis STRIDE ya resuelto con los controles reales. Las instrucciones para renderizar los diagramas están en la [Arquitectura Modelo C4](/05-Arquitectura-C4).

## Resumen del modelo

El modelo generado en Microsoft Threat Modeling Tool identifica 156 amenazas, todas de prioridad alta. De ellas, 152 están mitigadas con controles implementados y 4 se marcaron como no aplicables. No quedan amenazas sin iniciar ni pendientes de investigación. El reparto por nivel es de 31 amenazas en el L0 de contexto y 125 en el L1 detallado.

Este es el reparto por categoría STRIDE.

| Categoría | Total | L0 | L1 |
|---|---:|---:|---:|
| Denegación de servicio | 52 | 9 | 43 |
| Elevación de privilegios | 44 | 9 | 35 |
| Repudio | 28 | 6 | 22 |
| Manipulación | 14 | 3 | 11 |
| Suplantación | 13 | 4 | 9 |
| Divulgación de información | 5 | 0 | 5 |
| Total | 156 | 31 | 125 |

## Diagrama de flujo de datos y fronteras de confianza

El modelo se trabajó en dos niveles, igual que la Arquitectura C4. El nivel L0 es la vista de contexto y el nivel L1 es la vista detallada por contenedor.

### Nivel L0, contexto

[imagen L0]

En este nivel el sistema aparece como una sola pieza, la Plataforma Juez Seguro, frente a sus entidades externas. Las entidades externas son el usuario del tribunal, que puede ser juez, secretario, auditor o administrador, el ciudadano que consulta sin autenticarse y Microsoft Entra ID como proveedor de identidad. Los flujos son las operaciones judiciales, las respuestas hacia las consolas, la consulta y verificación de fallos, la solicitud de autenticación con OIDC y PKCE y el token de identidad.

### Nivel L1, detalle por contenedor

[imagen L1]

En este nivel se abren los contenedores del sistema. El borde TLS con Caddy enruta hacia las consolas en `/app`, el portal en la raíz, el gateway en `/api` y la consulta pública en `/consulta`. El gateway consulta la base del Padrón para las cuentas, los roles, los expedientes y los mensajes, y publica en NATS el asunto de entrada de fallos. El validador consume esa entrada, verifica la firma y la integridad y publica los fallos validados. La persistencia los consume e inserta cada bloque del ledger en la base de fallos. La auditoría consume los eventos e inserta en la base de auditoría. Microsoft Entra ID entrega el token de identidad tras la solicitud OIDC con PKCE.

Los procesos del modelo son P1 la consola web con firma en el navegador, P2 el portal público, P3 el API Gateway, P4 el validador, P5 la persistencia y P6 la auditoría. Los almacenes son D1 la base del Padrón con la identidad, D2 la base de fallos anónima, D3 la base de auditoría y D4 el bus NATS.

Las fronteras de confianza marcan dónde cambia el nivel de confianza.

1. Internet hacia el borde TLS. Todo lo externo es hostil y la única entrada es Caddy.
2. Navegador del usuario hacia el backend. El backend no confía en el cliente. La clave de firma del juez vive solo en la memoria de la pestaña y nunca cruza al backend.
3. Backend hacia las zonas de datos. Cada base es una frontera y un administrador de una zona no accede a otra.
4. Proveedor de identidad externo hacia el sistema.

## Análisis STRIDE por componente

### Borde TLS con Caddy

| Amenaza | Riesgo | Mitigación implementada |
|---|---|---|
| Suplantación | Sitio falso o intermediario en la conexión | TLS con certificado de Let's Encrypt y HSTS que fuerza HTTPS |
| Manipulación | Alterar el tráfico | TLS protege la integridad en tránsito |
| Divulgación de información | Reconocimiento del servidor | Se oculta la versión y se aplican CSP y cabeceras de aislamiento |
| Denegación de servicio | Saturación | Entrada única controlada y servicios internos no expuestos |

### Gateway con identificación, sesión y control de acceso

| Amenaza | Riesgo | Mitigación |
|---|---|---|
| Suplantación | Suplantar a un usuario | OIDC con PKCE, sesión HMAC firmada y login clásico que se puede desactivar |
| Manipulación | Manipular el token o el rol | El rol no viaja en el token, se resuelve en el servidor y la firma es HMAC |
| Repudio | Negar una acción | Cada acción se audita con el sujeto y la marca de tiempo |
| Divulgación de información | Enumerar cuentas | Denegación genérica y depuración de metadatos de red |
| Denegación de servicio | Fuerza bruta | Bloqueo por intentos |
| Elevación de privilegios | Escalar privilegios | Autorización por rol en cada petición y separación de funciones |

### Validador de firma de grupo

| Amenaza | Riesgo | Mitigación |
|---|---|---|
| Suplantación | Fallo de un firmante ilegítimo | Verificación de firma Ed25519 contra la clave del tribunal |
| Manipulación | Alterar el documento firmado | La firma cubre el contenido y cualquier cambio la invalida |
| Repudio | El emisor niega el fallo | Firma criptográfica no repudiable |
| Elevación de privilegios | Un firmante suspendido emite | Rechazo de firmantes suspendidos |
| Anti replay | Reenviar un fallo viejo | Nonce UUIDv7, ventana de 10 minutos y nonce de un solo uso |

### Persistencia del ledger de fallos

| Amenaza | Riesgo | Mitigación |
|---|---|---|
| Manipulación | Alterar un fallo almacenado | Ledger encadenado por hash y verificación periódica de integridad |
| Repudio | Borrar un fallo | Zona de datos aislada y detección de alteración por la cadena |
| Divulgación de información | Identidad del juez en la base | La base de fallos es anónima y no tiene columna capaz de contener identidad |

### Auditoría con registro aislado

| Amenaza | Riesgo | Mitigación |
|---|---|---|
| Manipulación | Modificar o borrar eventos | Triggers que solo permiten agregar, así la base rechaza modificar o borrar |
| Divulgación de información | Revelar identidades | Referencia pseudónima e identidad cifrada hacia una clave de umbral k-de-n |
| Repudio | Negar un evento | Registro inmutable con sello temporal |

### Zonas de datos con tres PostgreSQL

| Amenaza | Riesgo | Mitigación |
|---|---|---|
| Divulgación de información | Un administrador comprometido correlaciona datos | Tres bases físicamente aisladas sin credenciales compartidas |
| Elevación de privilegios | La aplicación crea o borra estructuras | Usuario de aplicación con solo manipulación de datos y mínimo privilegio |
| Manipulación | Inyección SQL | Consultas totalmente parametrizadas |

### Firma en el navegador de la consola del juez

| Amenaza | Riesgo | Mitigación |
|---|---|---|
| Suplantación | Robo de la clave de firma | La clave del tribunal vive solo en la memoria de la pestaña, el servidor nunca la conoce ni la almacena, y se descarta al cerrar o recargar |
| Divulgación de información | Los metadatos delatan al juez | Saneamiento de metadatos en el navegador antes de firmar, con una verificación que falla cerrado si queda algún dato identificatorio |
| Manipulación | Alterar la sentencia tras firmar | La firma Ed25519 cubre el documento y cualquier cambio la invalida en el validador |

### Superficies web de consolas y portal

| Amenaza | Riesgo | Mitigación |
|---|---|---|
| Manipulación | XSS por interpolación | Interfaz con textContent sin innerHTML y CSP estricta |
| Divulgación de información | Identidad del ponente hacia la secretaría | La respuesta no revela al juez asignado |
| Elevación de privilegios | Acceso a datos de otro rol | Mismo origen sin CORS y autorización en el servidor |

## Riesgos residuales conocidos

- Cifrado de extremo a extremo del contenido del documento. El módulo existe pero el documento se publica en claro. La confidencialidad recae hoy en el TLS de tránsito y el cifrado en reposo.
- Estado efímero del gateway. Los nonces, el bloqueo por intentos y el estado del login viven en memoria y un reinicio los restablece. En producción migrarían a un almacén con expiración.
- Firma con clave única en la emisión web. Sin el protocolo de umbral completo en el navegador, la emisión web firma con una sola clave del tribunal y no con el umbral k-de-n.
- Infraestructura de CI. El agente de integración corre en el equipo del desarrollador y forma parte de la frontera de confianza.
