# Glosario

[[_TOC_]]

## Contexto

Esta página reúne los términos y las siglas que se usan en el resto de la wiki. Está pensada para tenerla a mano mientras lees las demás páginas. Al final incluye los códigos de Common Criteria aplicados al proyecto con su significado y su uso concreto.

## Términos generales

| Término | Definición |
|---|---|
| El Juez Seguro | Sistema judicial de alta seguridad orientado a proteger la identidad del juez durante la emisión de fallos, sentencias y resoluciones |
| Common Criteria | Marco internacional usado para especificar y evaluar requisitos de seguridad en productos de tecnología de la información |
| TOE | Target of Evaluation. El producto o sistema que se evalúa desde el punto de vista de seguridad |
| TSF | TOE Security Functionality. Las funcionalidades del TOE responsables de aplicar las políticas de seguridad |
| SFR | Security Functional Requirement. Un requisito funcional de seguridad |
| MVP | Producto mínimo viable. La versión inicial funcional del sistema |

## Términos del proyecto

| Término | Definición |
|---|---|
| Juez autorizado | Magistrado validado por el sistema para emitir fallos judiciales |
| Auditor autorizado | Usuario con permisos para revisar registros de auditoría y trazabilidad del sistema |
| Administrador | Usuario técnico encargado del mantenimiento y la configuración del sistema |
| Fallo judicial | Documento emitido por un juez con una resolución o una decisión legal |
| Sentencia | Resolución judicial que decide sobre un proceso o una causa |
| Dictamen | Pronunciamiento formal emitido dentro de un proceso judicial |
| Resolución judicial | Decisión formal emitida por una autoridad judicial |
| Identidad del juez | Información que permite reconocer de forma individual al magistrado emisor |
| Identidad encapsulada | Representación protegida de la identidad que permite mantener la responsabilidad sin revelar los datos reales del juez |
| Ledger inmutable | Registro protegido donde se almacenan eventos que no deberían modificarse sin dejar evidencia |
| Fallo anónimo | Documento judicial cuya validez puede comprobarse sin revelar públicamente qué juez lo emitió |

## Términos de privacidad

| Término | Definición |
|---|---|
| Anonimato | Propiedad que impide revelar la identidad real del usuario que ejecuta una acción |
| Pseudonimidad | Uso de alias o identificadores alternativos para operar sin revelar la identidad real |
| Desvinculación | Propiedad que evita relacionar varias acciones con el mismo usuario |
| Inobservabilidad | Propiedad que impide observar que un usuario específico está usando un servicio |
| Metadatos | Datos secundarios que pueden revelar información como el origen, la fecha, el dispositivo, el usuario o la dirección de red |
| Privacidad | Capacidad de proteger información personal o sensible frente a accesos no autorizados |

## Términos criptográficos

| Término | Definición |
|---|---|
| Criptografía | Conjunto de técnicas matemáticas usadas para proteger la información |
| Firma de grupo | Técnica criptográfica que permite demostrar que un firmante pertenece a un grupo sin revelar cuál miembro firmó |
| Firma de umbral | Esquema en el que la firma requiere la colaboración de k custodios de un total de n, sin que un solo custodio pueda firmar solo |
| Firma digital | Mecanismo criptográfico que permite verificar la autenticidad y la integridad de un documento |
| Hash | Huella criptográfica usada para verificar si un dato fue alterado |
| SHA-256 | Algoritmo de hash que genera una huella de 256 bits |
| Llave privada | Clave secreta usada para firmar o descifrar información |
| Llave pública | Clave compartida que permite verificar firmas o cifrar datos |
| Par de claves | Conjunto formado por una llave pública y una llave privada |
| Zeroing | Técnica para sobrescribir y eliminar información sensible de la memoria |
| Entropía | Nivel de aleatoriedad usado para generar claves o valores criptográficos seguros |
| Aleatoriedad fuerte | Generación de valores impredecibles usados en operaciones de seguridad |

## Términos de seguridad

| Término | Definición |
|---|---|
| Confidencialidad | Protección para que la información solo sea accesible por usuarios autorizados |
| Integridad | Garantía de que la información no ha sido modificada sin autorización |
| Disponibilidad | Capacidad del sistema para estar operativo cuando se necesita |
| Autenticación | Proceso para verificar la identidad de un usuario |
| Autorización | Proceso para determinar qué acciones puede realizar un usuario |
| No repudio | Capacidad de impedir que una entidad niegue haber originado una acción válida |
| Control de acceso | Mecanismo que permite o restringe operaciones según los permisos |
| Auditoría | Registro y revisión de eventos relevantes para la seguridad |
| Canal cifrado | Medio de comunicación protegido contra la lectura o la alteración no autorizada |
| Estado seguro | Condición en la que el sistema mantiene protegidos los datos y las funciones críticas incluso ante fallos |
| Fuerza bruta | Ataque que prueba muchas credenciales hasta encontrar una válida |
| Suplantación | Acción de hacerse pasar por un usuario autorizado |
| Intermediario en la comunicación | Ataque donde un tercero intercepta o manipula la comunicación entre dos partes |

## Códigos de Common Criteria aplicados al proyecto

Esta sección resume los códigos de requisitos funcionales de seguridad usados en El Juez Seguro.

### Clases utilizadas

| Código de clase | Nombre de la clase | Propósito en el proyecto |
|---|---|---|
| FPR | Privacidad | Proteger la identidad del juez emisor |
| FCS | Soporte criptográfico | Gestionar firmas, claves, hashes y aleatoriedad |
| FAU | Auditoría de seguridad | Registrar eventos sin romper el anonimato |
| FCO | Comunicación | Garantizar la prueba de origen y el no repudio |
| FDP | Protección de datos de usuario | Proteger fallos, borradores, metadatos y datos almacenados |
| FIA | Identificación y autenticación | Validar usuarios antes de permitir acciones críticas |
| FMT | Gestión de seguridad | Administrar roles, permisos y funciones de seguridad |
| FPT | Protección del TSF | Proteger las funciones de seguridad del sistema |

### Requisitos de privacidad, FPR

| Código | Nombre | Significado | Aplicación en El Juez Seguro |
|---|---|---|---|
| FPR_ANO.1 | Anonimato | Permite ejecutar una operación sin revelar la identidad del usuario | El fallo se almacena sin nombre, cédula, correo ni identificador directo del juez |
| FPR_UNL.1 | Desvinculación | Evita relacionar varias operaciones con el mismo usuario | No debe poder determinarse si dos sentencias fueron emitidas por el mismo juez |
| FPR_UNO.1 | Inobservabilidad | Impide que terceros observen el uso de un servicio por parte de un usuario | Un atacante no debe saber cuándo un juez específico está emitiendo un fallo |
| FPR_PSE.1 | Pseudonimidad | Permite operar con un alias sin revelar la identidad real | Se usan identificadores criptográficos para validar la autoridad sin exponer al juez |

### Requisitos de soporte criptográfico, FCS

| Código | Nombre | Significado | Aplicación en El Juez Seguro |
|---|---|---|---|
| FCS_CKM.1 | Generación de claves criptográficas | Define cómo se generan las claves seguras | El cliente genera de forma local el par de llaves del juez |
| FCS_CKM.4 | Destrucción de claves criptográficas | Define la eliminación segura de las claves | La llave privada se purga de la memoria después de generar la firma |
| FCS_COP.1 | Operaciones criptográficas | Define operaciones como la firma, el hash o el cifrado | Se usan la firma de grupo Ed25519 y SHA-256 para validar el fallo |
| FCS_RNG.1 | Generación de bits aleatorios | Define la generación segura de aleatoriedad | La aleatoriedad protege el anonimato y la generación de las claves |

### Requisitos de auditoría, FAU

| Código | Nombre | Significado | Aplicación en El Juez Seguro |
|---|---|---|---|
| FAU_GEN.1 | Generación de datos de auditoría | Permite generar registros de eventos auditables | Cada fallo emitido genera un evento de auditoría |
| FAU_GEN.2 | Asociación de identidad del usuario | Asocia eventos con una identidad de usuario | La identidad se mantiene encapsulada o pseudónima para no revelar al juez |
| FAU_SAR.1 | Revisión de auditoría | Permite que usuarios autorizados revisen los registros | Solo los auditores autorizados pueden revisar la información de auditoría |
| FAU_STG.2 | Almacenamiento protegido de auditoría | Protege los registros contra la eliminación o la modificación | Los logs se almacenan de forma protegida e inmutable |

### Requisitos de comunicación, FCO

| Código | Nombre | Significado | Aplicación en El Juez Seguro |
|---|---|---|---|
| FCO_NRO.1 | Prueba de origen | Permite comprobar el origen de la información | La firma de grupo demuestra que el fallo fue emitido por un juez autorizado |

### Requisitos de protección de datos, FDP

| Código | Nombre | Significado | Aplicación en El Juez Seguro |
|---|---|---|---|
| FDP_DAU.1 | Autenticación de datos básica | Garantiza la validez de los datos | El backend verifica que el texto del fallo no haya sido alterado |
| FDP_ACC.1 | Control de acceso básico | Aplica una política de control de acceso | Solo los magistrados y el personal acreditado pueden operar funciones judiciales |
| FDP_ACF.1 | Control de acceso basado en atributos | Aplica permisos según atributos como los roles | Solo el rol de juez autorizado puede emitir fallos |
| FDP_IFC.1 | Control de flujo de información básico | Controla los flujos de información | Se bloquean fugas de metadatos que puedan identificar al juez |
| FDP_IFF.1 | Atributos de seguridad simples | Controla los flujos según atributos de seguridad | Se eliminan identificadores de red o de dispositivo para evitar el rastreo |
| FDP_SDC.1 | Confidencialidad de datos almacenados | Protege los datos almacenados en memoria o en base de datos | Los fallos, borradores y resoluciones se mantienen cifrados en reposo |
| FDP_SDI.1 | Monitorización de integridad de datos almacenados | Detecta errores o alteraciones en los datos almacenados | El sistema verifica que ningún fallo haya sido modificado después de emitirse |

### Requisitos de identificación y autenticación, FIA

| Código | Nombre | Significado | Aplicación en El Juez Seguro |
|---|---|---|---|
| FIA_AFL.1 | Manejo de fallos de autenticación | Controla los intentos fallidos de autenticación | El sistema bloquea ataques de fuerza bruta contra las cuentas de jueces |
| FIA_UAU.1 | Momento de autenticación | Exige autenticación antes de ciertas acciones | El juez debe identificarse antes de interactuar con procesos protegidos |
| FIA_UAU.2 | Autenticación antes de cualquier acción | Exige autenticación antes de ejecutar acciones controladas | No se permite redactar ni publicar fallos sin una autenticación válida |
| FIA_UAU.3 | Autenticación infalsificable | Previene la autenticación falsificada o copiada | Se rechazan credenciales o firmas robadas para evitar la suplantación |

### Requisitos de gestión de seguridad, FMT

| Código | Nombre | Significado | Aplicación en El Juez Seguro |
|---|---|---|---|
| FMT_MOF.1 | Gestión del comportamiento de funciones de seguridad | Limita quién puede modificar las funciones de seguridad | Solo los roles autorizados pueden administrar funciones críticas |
| FMT_MTD.1 | Gestión de datos del TSF | Restringe el acceso a los datos internos de seguridad | Las configuraciones de seguridad quedan protegidas frente a usuarios no autorizados |
| FMT_SMR.1 | Roles de seguridad | Define y mantiene los roles de seguridad | Se separan las funciones de juez, auditor y administrador |

### Requisitos de protección del TSF, FPT

| Código | Nombre | Significado | Aplicación en El Juez Seguro |
|---|---|---|---|
| FPT_FLS.1 | Fallo con preservación del estado seguro | Mantiene el sistema en estado seguro ante fallos | Si el sistema cae, se protegen la identidad del juez y sus claves |
| FPT_ITC.1 | Confidencialidad entre TSF durante la transmisión | Protege los datos transmitidos entre productos de confianza | El dictamen viaja por canales cifrados |
| FPT_ITI.1 | Detección de modificación entre TSF | Detecta alteraciones durante la transmisión | El backend verifica que el fallo no haya sido alterado en tránsito |
| FPT_STM.1 | Marcas de tiempo confiables | Proporciona sellos de tiempo seguros | Cada sentencia tiene una fecha y hora confiable de emisión |

### Resumen de códigos aplicados

| Clase | Códigos utilizados |
|---|---|
| FPR | FPR_ANO.1, FPR_UNL.1, FPR_UNO.1, FPR_PSE.1 |
| FCS | FCS_CKM.1, FCS_CKM.4, FCS_COP.1, FCS_RNG.1 |
| FAU | FAU_GEN.1, FAU_GEN.2, FAU_SAR.1, FAU_STG.2 |
| FCO | FCO_NRO.1 |
| FDP | FDP_DAU.1, FDP_ACC.1, FDP_ACF.1, FDP_IFC.1, FDP_IFF.1, FDP_SDC.1, FDP_SDI.1 |
| FIA | FIA_AFL.1, FIA_UAU.1, FIA_UAU.2, FIA_UAU.3 |
| FMT | FMT_MOF.1, FMT_MTD.1, FMT_SMR.1 |
| FPT | FPT_FLS.1, FPT_ITC.1, FPT_ITI.1, FPT_STM.1 |

## Enlaces

- [Volver a Home](/01-Home)
- [Ir a Descripción del Proyecto](/02-Descripción-del-Proyecto)
