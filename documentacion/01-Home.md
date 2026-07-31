# El Juez Seguro

[[_TOC_]]

## Contexto

El Juez Seguro es un sistema judicial pensado para proteger la identidad de los jueces cuando emiten fallos, sentencias y resoluciones. La idea de fondo es sencilla de enunciar y difícil de lograr. Un juez legalmente autorizado firma un documento judicial de forma anónima, y aun así cualquiera puede comprobar que ese documento proviene de una autoridad legítima del tribunal. El fallo conserva toda su validez legal y nadie logra vincularlo con la persona que lo firmó. Ni el público, ni las partes del proceso, ni quienes administran la infraestructura.

Esta wiki reúne toda la documentación del proyecto. Aquí está la descripción general, el detalle técnico, la arquitectura, el modelo de amenazas y las guías de uso. Los requisitos y la planificación por sprints se llevan en Azure Boards, y desde aquí tienes los accesos directos.

## Índice de contenido

Si es tu primera vez, empieza por la Descripción del Proyecto y ten el Glosario a mano.

### Para empezar

| Página | De qué trata |
|---|---|
| [Descripción del Proyecto](/02-Descripción-del-Proyecto) | Qué problema resuelve el sistema y cuál es su alcance |
| [Glosario](/03-Glosario) | Términos y conceptos que se usan en el resto de las páginas |

### Documentación técnica

| Página | De qué trata |
|---|---|
| [Documento Técnico](/04-Documento-Técnico) | Objetivos de seguridad, flujo de un fallo de extremo a extremo, componentes y stack |
| [Arquitectura Modelo C4](/05-Arquitectura-C4) | Vista de contexto, contenedores y componentes del sistema |
| [Estructura del Proyecto](/06-Estructura-del-Proyecto) | Mapa del repositorio carpeta por carpeta y archivo por archivo |
| [Referencia de API](/07-Referencia-de-API) | Endpoints HTTP de cada microservicio, con su autenticación y respuestas |

### Seguridad

| Página | De qué trata |
|---|---|
| [Componentes de Seguridad](/08-Componentes-de-Seguridad) | Inventario de controles de seguridad y el requisito que cubre cada uno |
| [Trazabilidad de requisitos SEC](/09-Trazabilidad-SEC-Common-Criteria) | Correspondencia entre los 30 requisitos SEC y Common Criteria |
| [Modelo de Amenazas STRIDE](/10-Modelo-de-Amenazas-STRIDE) | Amenazas por componente y fronteras de confianza |

### Diseño y procesos

| Página | De qué trata |
|---|---|
| [Procesos de Negocio](/11-Procesos-de-Negocio) | Procesos del sistema con su actor, flujo y controles |
| [Comparativo Monolito vs Microservicios](/12-Comparativo-Monolito-vs-Microservicios) | Por qué se eligió una arquitectura de microservicios |

### Uso del sistema

| Página | De qué trata |
|---|---|
| [Guía de Usuario](/13-Guía-de-Usuario) | Cómo usar el sistema según tu rol, paso a paso |

## Información general

| Campo | Detalle |
|---|---|
| Institución | Escuela Politécnica Nacional |
| Facultad | Facultad de Ingeniería de Sistemas |
| Carrera | Ingeniería en Software |
| Asignatura | Desarrollo de Software Seguro |
| Proyecto | El Juez Seguro |

## Integrantes del grupo

| Nº | Integrante |
|---:|---|
| 1 | Jonathan Luzuriaga |
| 2 | Emilio Quinga |
| 3 | Carlos Villarreal |
| 4 | Joel Ximenez |

## Resumen del proyecto

El Juez Seguro es un sistema judicial de alta seguridad. Su objetivo es proteger la identidad de los magistrados mientras emiten fallos, sentencias y resoluciones.

El sistema permite que jueces legalmente autorizados emitan documentos judiciales de forma anónima desde el punto de vista criptográfico. El documento mantiene su validez legal y nadie puede vincularlo con la persona que lo firmó. Esa garantía se sostiene incluso frente al público, frente a las partes del proceso y frente a los propios administradores del sistema.

## Requisitos y planificación

El detalle de requisitos y el seguimiento por sprints se llevan en Azure Boards.

- [Ver los requisitos en Backlogs](https://dev.azure.com/LynxCore/Juez%20Seguro/_backlogs/backlog/Juez%20Seguro%20Team/Stories)
- [Ver la planificación en Sprints](https://dev.azure.com/LynxCore/Juez%20Seguro/_sprints/backlog/Juez%20Seguro%20Team/Juez%20Seguro/Iteration%201)

## Dónde está cada cosa

| Elemento | Ubicación |
|---|---|
| Información general del proyecto | Esta wiki |
| Conceptos técnicos | Glosario de la wiki |
| Requisitos funcionales y no funcionales | Azure Boards, sección Backlogs |
| Seguimiento del avance por sprints | Azure Boards, sección Sprints |
