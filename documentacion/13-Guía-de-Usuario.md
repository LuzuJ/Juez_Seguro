# Guía de Usuario

[[_TOC_]]

## Contexto

Esta guía explica cómo usar el sistema según tu rol. Todas las pantallas se abren desde el mismo dominio institucional y el sistema te lleva de forma automática a la consola que te corresponde. No necesitas recordar direcciones internas ni pegar identificadores, la interfaz te guía en cada paso.

Si aún no conoces los términos que aparecen aquí, revisa el [Glosario](/03-Glosario).

## 1. Ingreso al sistema

1. Abre en tu navegador la dirección de la plataforma. Por ejemplo `https://juez-seguro-lynx.eastus.cloudapp.azure.com/`. Esa raíz es el portal público de consulta.
2. Para entrar a tu consola de trabajo escribe directamente la dirección `https://juez-seguro-lynx.eastus.cloudapp.azure.com/app/` y pulsa el botón Ingresar con cuenta institucional. A la consola se llega solo por esa dirección directa, no hay un enlace hacia ella desde la raíz.
3. El sistema te redirige a Microsoft para el inicio de sesión institucional. Ingresa con tu correo `@lynxjuez.onmicrosoft.com` y tu contraseña. Si tu cuenta tiene segundo factor, complétalo.
4. Al volver, el sistema reconoce tu rol y te muestra la consola que te corresponde.

[Captura: pantalla de ingreso con el botón Ingresar con cuenta institucional]

Iniciar sesión en Microsoft no basta para usar el sistema. Tu cuenta además debe estar registrada en el Padrón con un rol asignado. Si no lo está, verás un mensaje genérico de acceso denegado. En ese caso pide al administrador que te provisione.

Para cerrar sesión usa el botón Salir de la barra superior.

## 2. Roles y qué puede hacer cada uno

Cada persona trabaja con un solo rol y cada rol tiene funciones separadas de los demás. Esta separación es estricta y ningún rol acumula poderes de otro.

| Rol | Puede | No puede |
|---|---|---|
| Administrador | Provisionar cuentas, asignar roles y participar en la gobernanza multifirma | Juzgar, auditar o gestionar causas |
| Secretario | Crear causas y asignarlas por sorteo | Juzgar, auditar o administrar |
| Juez | Ver sus causas asignadas, revisar el expediente y dictar sentencia | Crear causas, autoasignarse o auditar |
| Auditor | Consultar el registro de eventos con referencias pseudónimas | Emitir fallos o gestionar causas y cuentas |

## 3. Consola del Administrador

Esta consola sirve para dar de alta usuarios y asignarles su rol.

1. En el bloque Provisionar cuenta y asignar rol, escribe el correo institucional de la persona.
2. Elige el rol. Las opciones son juez, secretario, auditor y administrador.
3. Si la persona es juez, elige su nivel de habilitación. Los niveles son Público, Reservado y Secreto, y determinan qué causas puede recibir por sorteo y consultar.
4. Pulsa Provisionar cuenta. La operación queda registrada en la auditoría.

[Captura: consola del administrador con el formulario de provisión de cuenta]

La cuenta también debe existir en el directorio institucional Entra ID. Aquí se le asigna su función dentro del sistema y el directorio es donde la persona inicia sesión. Si falta cualquiera de las dos mitades, el acceso se deniega.

### Dar de baja una cuenta

En el bloque Dar de baja una cuenta escribe el correo y confirma. Si la cuenta es de un juez con causas pendientes, esas causas se re-sortean de forma automática entre los jueces habilitados que queden. Si alguna causa no tuviera reemplazo, la baja se rechaza. En ese caso provisiona antes otro juez del mismo nivel y vuelve a intentarlo. No puedes darte de baja a ti mismo.

Los cambios de rol y las bajas quedan registrados. Hay operaciones que degradan la seguridad del sistema, como desactivar el anonimato, el cifrado o la inmutabilidad. Ningún administrador puede hacerlas por su cuenta, porque requieren la aprobación conjunta de varios responsables mediante multifirma.

## 4. Consola de Secretaría

Esta consola sirve para registrar una causa penal y asignarla a un juez.

1. Completa el número de causa, el procesado, la fiscalía, los hechos y el nivel de reserva.
2. Pulsa Crear y sortear juez.
3. El sistema sortea de forma criptográfica al juez entre los habilitados para ese nivel. El secretario no elige al juez, y así se preserva la imparcialidad.

[Captura: consola de secretaría con el formulario de creación de causa]

Si no hay jueces habilitados para el nivel elegido, el sistema lo indica y no crea la causa.

## 5. Consola del Juez

1. Al entrar verás la bandeja con tus causas asignadas.
2. Pulsa Revisar en una causa para abrir el expediente. Ahí están el delito, la fiscalía, el procesado, la defensa, el ofendido, la acusación, los hechos y las pruebas.
3. Pulsa Dictar y firmar sentencia para abrir el compositor.

[Captura: bandeja del juez con la lista de causas asignadas]

Dentro del compositor el flujo es el siguiente.

1. Carga tu clave de firma. Pega tu clave privada del tribunal desde tu gestor de contraseñas y pulsa Cargar clave. La clave vive solo en esta ventana y se descarta al cerrarla o al recargar la página. Por eso se pide en cada sesión.
2. Compón la sentencia. Indica el veredicto de culpable o absuelto, los considerandos, las normas aplicadas y la pena o el motivo de absolución.
3. Pulsa Firmar y emitir. El navegador depura los datos identificatorios del texto antes de firmar. Si quedara alguno, no te deja firmar. Luego remite la sentencia y la causa pasa a estado resuelto.

[Captura: compositor de sentencia con el campo de clave de firma y el editor del fallo]

Solo ves las causas que te fueron asignadas y para las que tienes nivel suficiente. Tu firma prueba que la sentencia proviene de una autoridad legítima del tribunal sin exponer tu identidad al público ni a las partes.

### Mensajería del despacho

La secretaría y el despacho de una causa pueden comunicarse por un hilo dedicado a esa causa.

- En la consola de secretaría abres la causa y su hilo. En la consola del juez el hilo aparece bajo el expediente.
- Los mensajes se identifican por función, como Secretaría o Despacho, y nunca por nombre. La secretaría no sabe qué juez lleva la causa.
- Los mensajes se guardan cifrados con AES-256. El hilo se actualiza cada pocos segundos.

[Captura: hilo de mensajería del despacho dentro de una causa]

## 6. Consola del Auditor

1. En el bloque Consulta de auditoría filtra por tipo de evento y por el rango de fechas desde y hasta.
2. Pulsa Consultar registro. Verás la tabla de eventos con su referencia pseudónima.
3. La identidad real detrás de un pseudónimo no se muestra aquí ni en ninguna consulta. Por diseño, su revelación exigiría el proceso de umbral de auditores k-de-n, que ningún auditor individual puede ejecutar por su cuenta.

[Captura: consola del auditor con la tabla de eventos y sus referencias pseudónimas]

## 7. Portal público de consulta

Cualquier persona puede verificar un fallo sin iniciar sesión.

1. Abre la raíz del dominio. Por ejemplo `https://juez-seguro-lynx.eastus.cloudapp.azure.com/`.
2. Busca por número de causa o por folio.
3. Abre el detalle. Verás el documento, la marca de tiempo y el resultado de la verificación de la firma. Esa verificación se calcula en tu propio navegador contra la clave pública del tribunal. Una firma válida prueba que el fallo fue emitido por un miembro legítimo del tribunal sin revelar quién lo hizo.

[Captura: portal público con el detalle de un fallo y el resultado de la verificación de firma]

## 8. Preguntas frecuentes

Inicié sesión en Microsoft pero el sistema me deniega el acceso.

Tu cuenta no está en el Padrón o no tiene un rol asignado. Pide al administrador que te provisione.

La primera vez la aplicación pidió aprobación del administrador.

Es una política del tenant institucional. La aplicación debe ser aprobada una vez por el área de tecnología. Después de esa aprobación el ingreso es directo para todos.

Puede el administrador leer los fallos o saber qué juez los firmó.

No. La base de fallos es anónima por diseño y está aislada del Padrón de identidades. La identidad del juez nunca se almacena junto al fallo.

Dónde queda mi clave de firma.

Queda solo en la memoria de la pestaña del navegador mientras dura la sesión y se descarta al cerrar o recargar. El sistema nunca la almacena ni la conoce. Guárdala en tu gestor de contraseñas.

Olvidé mi contraseña y no puedo ingresar.

La contraseña la gestiona el directorio institucional de Microsoft, no esta plataforma. Usa el enlace de la pantalla de acceso o contacta al administrador para que la restablezca.
