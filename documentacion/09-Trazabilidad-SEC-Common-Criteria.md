# Trazabilidad de requisitos SEC y Common Criteria

[[_TOC_]]

## Contexto

Esta página mapea cada requisito de seguridad del proyecto con su componente funcional de seguridad de Common Criteria, según la norma ISO/IEC 15408 parte 2. Para cada requisito se indica su resumen, la familia SFR, el responsable, dónde está implementado en el código y su estado. Sirve para demostrar que cada requisito tiene una implementación concreta y verificable.

Las familias SFR que aparecen son FIA para identificación y autenticación, FDP para protección de datos de usuario, FCS para soporte criptográfico, FPR para privacidad, FAU para auditoría, FPT para protección de la función de seguridad, FMT para gestión de seguridad, FTP para canales de confianza, FTA para acceso a la TOE, FCO para no repudio y FRU para utilización de recursos.

## Tabla de trazabilidad

| SEC | Requisito en resumen | SFR de Common Criteria | Responsable | Implementación en código | Estado |
|---|---|---|---|---|---|
| 01 | Cargar solo las funciones del rol y bloquear las funciones ajenas | FMT_SMR.1, FDP_ACC.1 | Carlos | `internal/acceso/roles.go` | ✅ |
| 02 | Identificar sin revelar si la cuenta existe | FIA_UID.2, FIA_ATD.1 | Carlos | `internal/identidad` y el endpoint `/identificacion` | ✅ |
| 03 | Impedir la acción sin autenticar y re autenticar al expirar | FTA_SSL.3, FIA_UAU.1 | Emilio | `cliente-magistrado`, con gating por sesión | ✅ |
| 04 | Rechazar un token o firma de sesión alterado o reutilizado | FIA_UAU.6, FCS_COP.1 | Carlos | `internal/sesion/token.go`, con HMAC y nonce | ✅ |
| 05 | Bloqueo temporal tras cinco intentos, con alerta y mensaje genérico | FIA_AFL.1 | Carlos | `internal/acceso`, el control de intentos | ✅ |
| 06 | Denegar un expediente restringido y permitirlo por nivel | FDP_ACC.1, FDP_ACF.1 | Joel | `internal/expedientes` y el endpoint `/expediente` | ✅ |
| 07 | El auditor no emite y un firmante suspendido se rechaza en el backend | FMT_MSA.3, FIA_UAU.2 | Joel | `internal/suspension` y el validador | ✅ |
| 08 | Generar el par de claves de forma local y no enviar la privada al backend | FCS_CKM.1 | Emilio | `crates/seguridad`, generación local | ✅ |
| 09 | Aleatoriedad segura y cancelar si la entropía es insuficiente | FCS_RNG.1 | Emilio | `crates/seguridad`, entropía verificada | ✅ |
| 10 | Verificar la firma de grupo contra la clave del tribunal | FCS_COP.1, FDP_DAU.1 | Joel | `internal/crypto` y el validador | ✅ |
| 11 | Purgar la clave privada de la memoria tras firmar | FCS_CKM.4, FDP_RIP.1 | Emilio | `crates/seguridad`, con zeroize | ✅ |
| 12 | Base de fallos sin identificador del emisor | FPR_ANO.1 | Jonathan | `internal/persistencia` y la migración `0001_fallos` | ✅ |
| 13 | No correlacionar firmas del mismo juez | FPR_UNL.1 | Joel | Firma de grupo FROST con aleatorización | ✅ |
| 14 | Ocultar el momento exacto de emisión con jitter | FPR_UNO.1 | Emilio | `crates/seguridad/jitter.rs` | ✅ |
| 15 | Revelar solo con un quórum k-de-n de autoridades | FPR_ANO.2, FCS_COP.1 | Joel | `crates/seguridad` en dkg, firma_umbral y desanonimizacion | ✅ como librería |
| 16 | Verificación pública de origen legítimo sin comprometer al juez | FCO_NRO.1, FDP_DAU.2 | Joel | Portal, verificación Ed25519 en el navegador | ✅ |
| 17 | Rechazar el fallo si el contenido fue alterado | FDP_UIT.1 | Joel | `internal/crypto`, integridad con SHA-256, y el validador | ✅ |
| 18 | Registro de auditoría aislado con fecha, hash y resultado | FAU_GEN.1 | Jonathan | `cmd/ms-auditoria` y la migración `0003_auditoria` | ✅ |
| 19 | Referencia pseudónima verificable sin revelación individual | FPR_PSE.1 | Jonathan | `internal/domain` y la migración `0005` | ✅ |
| 20 | Consulta de logs restringida al rol auditor y con filtros | FAU_SAR.1, FAU_SAR.2 | Carlos | `internal/auditoria` y el endpoint `/auditoria` | ✅ |
| 21 | Rechazar la modificación o el borrado de logs por triggers, con alerta | FAU_STG.4 | Jonathan | Migración `0004_auditoria_inmutable`, con triggers | ✅ |
| 22 | Verificación periódica de integridad y marcar lo comprometido | FPT_TST.1, FAU_STG.1 | Jonathan | `internal/persistencia/integridad.go` y el endpoint `/integridad` | ✅ |
| 23 | Marca de tiempo inmutable e independiente del reloj del servidor | FPT_STM.1 | Jonathan | `internal/persistencia/sello.go`, con UUIDv7 | ✅ |
| 24 | Encadenar por hash, de modo que alterar un registro rompe la cadena | FAU_STG.2, FDP_SDI.2 | Jonathan | `internal/persistencia/ledger.go` y la migración `0002_ledger` | ✅ |
| 25 | Cifrado en reposo frente a un administrador de base de datos superusuario | FDP_SDC.1, FCS_COP.1 | Jonathan | Outbox con SQLCipher en el cliente y pgcrypto disponible | ◑ parcial |
| 26 | Depurar los metadatos de red entre el gateway y los microservicios | FDP_IFF.1, FPR_ANO.1 | Carlos | `internal/transito/depuracion.go` | ✅ |
| 27 | Eliminar metadatos de autor, dispositivo, IP, sesión y ubicación | FPR_ANO.1, FDP_RIP.1 | Emilio | `crates/seguridad/saneamiento.rs` | ✅ |
| 28 | mTLS obligatorio en todas las conexiones del broker | FTP_ITC.1 | Carlos | `internal/mensajeria` con NATS y mTLS, y certificados | ✅ |
| 29 | Outbox cifrado con retransmisión sin volver a firmar | FRU_FLT.1, FDP_SDI.1 | Emilio | `crates/outbox-sqlcipher` y `src-tauri` | ✅ |
| 30 | Multifirma para desactivar anonimato, cifrado o inmutabilidad | FMT_MOF.1 | Jonathan | `internal/gobernanza` y el endpoint `/gobernanza/cambio-critico` | ✅ |

El estado con marca de verificación indica implementado y probado. La media marca indica implementado de forma parcial.

## Nota sobre el estado parcial

Sobre SEC-25 y el cifrado en reposo. El outbox del cliente sí cifra en reposo con SQLCipher. Se probó que el documento no aparece en claro, que una clave incorrecta no lo abre y que persiste entre reinicios. El cifrado en reposo de las bases del servidor cuenta con la extensión pgcrypto disponible y con el aislamiento de instancias, pero el cifrado transparente a nivel de disco depende de la plataforma de despliegue, así que se documenta como un control de infraestructura.

## Resumen por responsable

| Responsable | Dominio | SEC | Estado |
|---|---|---|---|
| Emilio | Cliente seguro en Tauri y Rust | 03, 08, 09, 11, 14, 27, 29 | Completo |
| Carlos | Tránsito, gateway y NATS | 01, 02, 04, 05, 20, 26, 28 | Completo |
| Joel | Core criptográfico y validación | 06, 07, 10, 13, 15, 16, 17 | Completo |
| Jonathan | Persistencia e inmutabilidad | 12, 18, 19, 21, 22, 23, 24, 25, 30 | Completo |
