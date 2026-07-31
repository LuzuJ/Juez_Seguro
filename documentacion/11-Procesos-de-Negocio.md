# Lista de Procesos de Negocio

[[_TOC_]]

## Contexto

Esta página enumera los procesos de negocio que soporta la aplicación. Para cada uno se indica su actor, su objetivo, el flujo y los controles de seguridad que intervienen. Cada proceso está implementado y verificado en el sistema.

## PN-01, acceso institucional

Actor. Cualquier usuario del sistema, sea juez, secretario, auditor o administrador.

Objetivo. Iniciar sesión con la identidad institucional.

Flujo. El usuario entra por el proveedor de identidad con OpenID Connect y Entra ID usando Authorization Code con PKCE. Tras autenticarse, el gateway comprueba que el dominio esté permitido y que la cuenta exista en el Padrón con un rol asignado. Si pasa, emite una credencial de sesión firmada con HMAC y lo redirige a la consola de su rol.

Regla de negocio clave. La autenticación no es la autorización. Un usuario institucional válido pero no inscrito en el Padrón queda autenticado por el proveedor de identidad y aun así el sistema le deniega el acceso.

## PN-02, provisión de cuentas y asignación de rol

Actor. Administrador.

Objetivo. Dar de alta una cuenta en el Padrón judicial y asignarle una función.

Flujo. El administrador registra el correo institucional y elige uno de los cuatro roles. Si la cuenta es de un juez, fija además su nivel de habilitación, que puede ser público, reservado o secreto. El alta y el cambio de rol quedan auditados.

Regla de negocio clave. Los cuatro roles son fijos y ninguna cuenta acumula dos roles.

## PN-03, baja de cuentas

Actor. Administrador.

Objetivo. Retirar una cuenta del sistema.

Flujo. Se elimina la cuenta del Padrón junto con su rol. Si era juez, sus causas pendientes se re-sortean entre los jueces habilitados que quedan. Si alguna no tiene reemplazo, la baja se rechaza. Las causas ya resueltas conservan su registro histórico.

Regla de negocio clave. Un administrador no puede darse de baja a sí mismo.

## PN-04, ingreso y sorteo de una causa penal

Actor. Secretario.

Objetivo. Registrar una causa y asignarle un juez.

Flujo. El secretario ingresa la ficha de la causa con su número único, el delito, las partes, la acusación, los hechos, los elementos de convicción y el nivel de reserva. El sistema sortea de forma imparcial al juez ponente entre los habilitados para ese nivel.

Regla de negocio clave. El secretario no elige al juez ni conoce su identidad. El resultado del sorteo no revela quién fue asignado.

## PN-05, revisión y emisión de la sentencia

Actor. Juez ponente sorteado.

Objetivo. Resolver la causa con una sentencia firmada.

Flujo. El juez ve en su despacho solo las causas que le fueron asignadas y cuyo nivel su habilitación autoriza. Revisa el expediente y redacta la sentencia. El sistema depura de forma automática los metadatos, como autor, dispositivo, IP, sesión y ubicación, antes de firmar con la clave del tribunal, y luego remite el fallo. Al emitir, la causa pasa a estado resuelto.

Regla de negocio clave. La sentencia publicada nunca referencia la identidad del juez. La firma demuestra la pertenencia al tribunal sin identificar al individuo.

## PN-06, mensajería del despacho

Actor. Secretario y juez ponente.

Objetivo. Comunicar novedades procesales de una causa.

Flujo. Existe un hilo de mensajes por causa. La secretaría escribe al despacho de la causa y el juez asignado responde. Los mensajes se guardan cifrados y los remitentes se identifican por función, como Secretaría o Despacho, y nunca por nombre.

Regla de negocio clave. La comunicación no rompe el anonimato del juez. Su identidad no viaja en el hilo y solo queda en la traza de auditoría.

## PN-07, consulta del registro de auditoría

Actor. Auditor.

Objetivo. Revisar los eventos de seguridad y del ciclo de las causas.

Flujo. El auditor consulta el registro con filtros de fecha, tipo de evento y estado. Los eventos muestran una referencia protegida en lugar del nombre. La revelación de la identidad real solo es posible con la aprobación conjunta del cuerpo de auditores.

Regla de negocio clave. Solo el rol auditor puede consultar. Cualquier otro rol se deniega.

## PN-08, consulta pública y verificación de fallos

Actor. Ciudadano, sin autenticación.

Objetivo. Consultar los fallos publicados y comprobar su autenticidad.

Flujo. El portal público lista los fallos y verifica la firma en el navegador contra la clave pública del tribunal, además de la integridad de la cadena.

Regla de negocio clave. La verificación es independiente del servidor. El ciudadano no confía en el backend y comprueba la firma él mismo.

## PN-09, gobernanza de cambios críticos

Actor. Responsables de gobernanza.

Objetivo. Autorizar operaciones que degradarían la seguridad, como desactivar el anonimato, el cifrado o la inmutabilidad.

Flujo. Estas operaciones exigen la aprobación conjunta de varios responsables con el esquema de m de n. Ninguna persona, ni siquiera un administrador, puede ejecutarlas en solitario.

Regla de negocio clave. El sistema registra la aprobación y la ceremonia de firma es presencial.

## Resumen de actores y sus procesos

| Actor | Procesos que ejecuta |
|---|---|
| Administrador | PN-02, PN-03, PN-09 |
| Secretario | PN-04, PN-06 |
| Juez | PN-05, PN-06 |
| Auditor | PN-07, PN-09 |
| Ciudadano | PN-08 |
| Todos los usuarios internos | PN-01 |
