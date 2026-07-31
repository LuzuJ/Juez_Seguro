# Referencia de API

[[_TOC_]]

## Contexto

Esta página describe los endpoints HTTP de cada microservicio. Para cada uno se indica el método, la ruta, la autenticación que exige, el rol o la función que autoriza, qué hace y los códigos de respuesta que puede devolver. Es la referencia para defender la superficie de la API, y se corresponde uno a uno con el registro de rutas de cada servicio en el archivo `servidor.go` de su carpeta.

El proyecto no usa Swagger ni OpenAPI. La API es interna, la consumen las consolas web y el portal del propio sistema, no terceros. Por eso la superficie se documenta aquí en tablas. Un archivo OpenAPI sería infraestructura sin un consumidor externo que la justifique, y esta página cubre lo que se necesita para revisar y defender la API.

Si quieres ubicar dónde vive cada handler en el repositorio, revisa la [Estructura del Proyecto](/06-Estructura-del-Proyecto).

## Convenciones comunes

- El formato de petición y respuesta es JSON. La respuesta lleva la cabecera `Content-Type: application/json; charset=utf-8`.
- El límite de cuerpo es de 1 MiB por petición en todos los servicios.
- Los errores usan un cuerpo uniforme con la forma `{"error":"mensaje"}`. Los mensajes de autenticación son genéricos a propósito para no revelar si una cuenta existe. Un caso de cuenta inexistente y uno de acceso no autorizado responden igual.
- Todo el tráfico externo entra por el borde Caddy sobre HTTPS. El prefijo `/api` va al gateway, el prefijo `/consulta` va a la persistencia y solo para sus GET públicos, el prefijo `/app` va a las consolas y la raíz va al portal.

### Credencial de sesión

La mayoría de los endpoints del gateway exigen una credencial de sesión HMAC reutilizable. Se obtiene al identificarse por `/identificacion` en el modo clásico o por `/oauth/callback` con el login institucional. Se envía en el cuerpo como un objeto `sesion`. El único endpoint que la aplana en campos sueltos es `/accion`.

```json
{ "sesion": { "sujeto": "juez@lynxjuez.onmicrosoft.com", "nonce": "hex", "expira": 1780000000, "firma": "hex" } }
```

El rol no viaja dentro del token. El gateway lo resuelve contra el Padrón en cada petición, de modo que es imposible escalar el rol desde el cliente. Una firma inválida o alterada devuelve 401. Un sujeto sin rol devuelve 403.

### Matriz de roles y funciones

La definición vive en `internal/acceso/roles.go`.

| Rol | Funciones permitidas |
|---|---|
| juez | emitir_fallo, firmar_fallo, consultar_expediente |
| secretario | gestionar_expedientes |
| auditor | consultar_logs, revisar_auditoria |
| administrador | gestionar_usuarios, gestionar_roles, solicitar_cambio_critico |
| operador_tecnico | operar_infraestructura, ver_estado_sistema |

Los roles son disjuntos y la política deniega por defecto. Un rol o una función desconocidos se tratan como no autorizados.

## Gateway

El gateway es la única puerta pública a la lógica y responde bajo el prefijo `/api`. Toda petición pasa primero por la depuración de metadatos de red, que borra la dirección IP y las huellas del navegador antes de que cualquier handler procese la solicitud. El registro de rutas está en `cmd/gateway/servidor.go`.

### Autenticación y sesión

| Método y ruta | Autenticación | Descripción | Códigos |
|---|---|---|---|
| GET /salud | Ninguna | Chequeo de salud que responde `{"estado":"ok"}` | 200 |
| POST /identificacion | Ninguna | Login clásico con solo el identificador. Aplica bloqueo por intentos y allowlist de dominio, y emite la sesión. En producción se desactiva y entonces responde 404 | 200, 400, 401, 404, 429 |
| GET /oauth/login | Ninguna | Inicia el login institucional con Entra ID y PKCE, y redirige al proveedor de identidad | 302, 500, 503 |
| GET /oauth/callback | Estado y código de OIDC | Valida el token de identidad, reaplica el bloqueo, la allowlist y la pertenencia al Padrón, y entrega la sesión en el fragmento de la URL de retorno | 303, 401, 429, 503 |
| POST /mi-perfil | Sesión | Devuelve el sujeto y el rol para que la web monte la consola correspondiente | 200, 400, 401, 403 |
| POST /accion | Sesión aplanada más el campo funcion | Autoriza una función por rol. Distingue la sesión expirada de la alterada | 200, 400, 401, 403 |

### Expedientes y causas

| Método y ruta | Autorización | Descripción | Códigos |
|---|---|---|---|
| POST /expedientes | Sesión y función gestionar_expedientes del secretario | Crea la causa y sortea al juez ponente. No revela quién resultó sorteado | 201, 400, 401, 403, 409, 500, 503 |
| POST /expedientes/recientes | Sesión y función gestionar_expedientes | Devuelve las últimas causas para la secretaría, sin el juez asignado | 200, 400, 401, 403, 503 |
| POST /mis-expedientes | Sesión y función consultar_expediente del juez | Lista las causas asignadas al juez, filtradas por su nivel | 200, 400, 401, 403, 503 |
| POST /expediente | Sesión y control de acceso por rol, asignación y nivel | Devuelve el detalle de una causa. Deniega de forma uniforme cuando no corresponde | 200, 400, 401, 403, 404, 503 |
| POST /fallos | Sesión y función emitir_fallo del juez | Encola el sobre del fallo firmado en NATS. Si se refiere una causa, exige que esté asignada al emisor y pendiente, y luego la marca como resuelta | 202, 400, 401, 403, 404, 409, 500, 502, 503 |

### Mensajería del despacho

| Método y ruta | Autorización | Descripción | Códigos |
|---|---|---|---|
| POST /mensajes | Sesión del juez asignado o del secretario | Publica un mensaje de hasta 2000 caracteres, cifrado en reposo con AES-256-GCM. El remitente se muestra por función | 201, 400, 401, 403, 404, 503 |
| POST /mensajes/hilo | Sesión del juez asignado o del secretario | Lee el hilo de la causa. Muestra los remitentes por función, sin identidades | 200, 400, 401, 403, 404, 503 |

### Administración y gobernanza

| Método y ruta | Autorización | Descripción | Códigos |
|---|---|---|---|
| POST /usuarios | Sesión y función gestionar_usuarios del administrador | Provisiona una cuenta con su rol y deja traza. A un juez le fija su nivel | 201, 400, 401, 403, 503 |
| POST /usuarios/baja | Sesión y función gestionar_usuarios del administrador | Retira el rol y la cuenta del Padrón y re-sortea las causas pendientes. Falla cerrado con 409 si alguna quedaría sin juez. No permite la autobaja | 200, 400, 401, 403, 404, 409, 500, 503 |
| POST /auditoria | Sesión y función consultar_logs del auditor | Consulta el registro con filtros de rango de fechas, tipo y estado | 200, 400, 401, 403, 503 |
| POST /gobernanza/cambio-critico | Sesión y función solicitar_cambio_critico del administrador más el quórum de aprobadores | Guardián multifirma que bloquea la operación salvo que reúna suficientes aprobaciones Ed25519. Todo intento queda auditado | 200, 400, 401, 403, 503 |

### Métricas

| Método y ruta | Puerto | Descripción |
|---|---|---|
| GET /metrics | 2112 en la red interna | Métricas de Prometheus sobre peticiones, latencia y solicitudes en curso. Prometheus lo raspa y no está expuesto al público |

## MS Validador

Verifica la firma de grupo y la integridad del contenido. No usa base de datos. Consume de NATS y además expone una superficie HTTP. Las rutas están en `cmd/ms-validador/servidor.go`.

| Método y ruta | Descripción | Códigos |
|---|---|---|
| GET /salud | Chequeo de salud | 200 |
| POST /validar | Valida un sobre de fallo. Comprueba la estructura, la ventana anti replay y la firma Ed25519 contra la clave del tribunal, no la que venga en el sobre. Rechaza a los firmantes suspendidos y devuelve un recibo con el hash | 200, 400, 401, 403 |
| POST /verificar-integridad | Comprueba un documento contra su hash esperado | 200, 400, 409 |

## MS Persistencia

Mantiene el ledger de fallos encadenado. Sus GET públicos llevan CORS abierto porque solo exponen la vista pública sin identidad, de modo que el portal los lea desde el navegador. Las rutas están en `cmd/ms-persistencia/servidor.go`.

| Método y ruta | Acceso | Descripción | Códigos |
|---|---|---|---|
| GET /salud | Interno | Chequeo de salud | 200 |
| POST /fallos | Interno | Recibe un fallo, verifica la firma de grupo y lo persiste como un bloque | 201, 400, 401, 500 |
| GET /fallos | Público | Lista pública de las últimas sentencias, sin identidad del emisor | 200, 500 |
| GET /fallos/{id} | Público | Vista pública de un fallo con documento, prueba, hashes, posición y marca de tiempo | 200, 404, 500 |
| GET /clave-tribunal | Público | Devuelve la clave pública del tribunal para verificar firmas en el navegador | 200 |
| GET /ledger/verificar | Público | Comprueba la continuidad criptográfica de toda la cadena | 200, 409 |
| GET /integridad | Público | Verificación de integridad bajo demanda con un reporte de los identificadores comprometidos | 200, 409, 500 |

## MS Auditoría

Es un registro que solo agrega eventos, en una base físicamente aislada. Expone únicamente la vista pseudónima. Devuelve una referencia verificable y metadatos, nunca la identidad real ni el material de revelación. Esa identidad solo se descifra con el quórum de auditores k-de-n, fuera del backend. En producción se accede tras el control de rol auditor del gateway. Las rutas están en `cmd/ms-auditoria/servidor.go`.

| Método y ruta | Descripción | Códigos |
|---|---|---|
| GET /salud | Chequeo de salud | 200 |
| GET /eventos | Vista pseudónima de los últimos eventos con referencia, marca de tiempo, hash, resultado y pseudónimo | 200, 500 |

## Notas de seguridad transversales

- El control anti replay se apoya en un nonce UUIDv7 y una ventana de validez de 10 minutos. Se valida en el validador y en la persistencia.
- Cada dependencia opcional del gateway responde 503 cuando no está configurada, en lugar de degradarse en silencio. Esto aplica a la auditoría, los expedientes, la mensajería, la gobernanza y el login institucional.
- La depuración de metadatos de red corre antes que cualquier handler del gateway. Los microservicios internos nunca reciben la IP ni las huellas del cliente.
- Solo los GET públicos de la persistencia habilitan CORS, y lo hacen sin credenciales. El gateway no expone CORS porque lo consumen las consolas del mismo origen tras el borde.
