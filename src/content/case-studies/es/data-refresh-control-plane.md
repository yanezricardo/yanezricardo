---
title: Cómo separé la actualización de datos de la API
description: Pasé de ejecutar una aplicación de consola a un pipeline asíncrono y auditable con outbox transaccional, workers en contenedores y recuperación ante fallas.
outcome: Lideré el diseño que permitió a usuarios autorizados iniciar una actualización de datos y seguir su avance sin pedir ayuda a ingeniería. La API recibía la solicitud y un worker separado ejecutaba el trabajo.
status: published
tags:
  - Arquitectura en la nube
  - DevOps
  - Sistemas distribuidos
  - Infraestructura como código
featured: true
---

> Este caso describe un proyecto que llegó a producción. Se reservaron los nombres de la empresa, el producto, el proveedor de nube, los datasets y los detalles operativos sensibles.

## Contexto

Una plataforma de analítica empresarial dependía de una aplicación de consola para actualizar los datos de sus informes. El proceso funcionaba, pero era manual. Un ingeniero elegía los argumentos, preparaba la configuración local, ejecutaba la aplicación y después buscaba el resultado en registros de auditoría separados.

Eso bastaba mientras el producto estaba en desarrollo. En producción, un usuario autorizado necesitaba iniciar la actualización y ver su progreso sin depender de un ingeniero.

Lideré el diseño e implementación de esa capa de control sobre la aplicación existente. El objetivo era que el negocio pudiera ejecutar la operación aprobada desde el producto, seguir su estado y repetirla con seguridad.

## El problema

El botón era la parte fácil. Había que resolver qué pasaba en estos escenarios.

- La API aceptaba la solicitud y se caía antes de enviar el trabajo a la cola.
- Un mensaje duplicado levantaba dos workers para la misma solicitud.
- Un worker se caía antes de registrar el resultado.
- Un cambio de configuración afectaba un trabajo que ya estaba en cola.
- La API terminaba usando recursos y permisos de nube que solo necesitaba el worker.
- Un reintento volvía a iniciar un trabajo que seguía a cargo de otro worker.
- Una falla exponía en el navegador detalles de infraestructura o de los sistemas de origen.

Los upserts ya eran idempotentes. Aun así, dos workers podían gastar recursos haciendo el mismo trabajo al mismo tiempo. Había que coordinar quién podía ejecutarlo.

## Opciones que evalué

### Correr la aplicación de consola dentro de la API

Montarla como servicio en segundo plano habría sido rápido, pero habría atado un proceso pesado y de larga duración al ciclo de vida de la API. Un despliegue, un cambio de escala o una caída de la API podía interrumpir la actualización. Además, la API tendría que usar las credenciales de las fuentes de datos y hacerse cargo de la ejecución.

### Arrancar un contenedor desde la API

La ejecución quedaba separada, pero la API necesitaba permisos de infraestructura para iniciar el contenedor. También podía caerse entre aceptar la solicitud y arrancar la tarea. Para recuperar ese trabajo habría que persistir de todos modos la intención de ejecutarlo.

### Separar la coordinación de la ejecución

Guardé en la misma transacción la solicitud y el registro que permitía enviarla a la cola. La integración de la cola con el servicio de contenedores levantaba un worker para ejecutar el trabajo. La API coordinaba la operación y el worker actualizaba los datos.

El diseño sumó componentes, pero cada uno tenía una tarea concreta y sus fallas se podían observar y probar por separado.

## Cómo quedó el flujo

```text
Usuario autorizado
  → API
  → transacción en base de datos (solicitud y outbox)
  → cola
  → worker en un contenedor temporal
  → adquisición atómica del lease
  → contratos de datos aprobados
  → modelo de reporting y registro de auditoría
```

El usuario puede solicitar únicamente la operación que el servidor aprobó. Los datasets, las cadenas de conexión, los nombres de tablas, los argumentos de consola y los parámetros de infraestructura se definen del lado del servidor.

La API responde en cuanto se confirman la solicitud y el registro de outbox. El componente que publica en la cola envía únicamente un identificador opaco. El worker carga el manifiesto versionado y la configuración del servidor, adquiere un lease de forma atómica para quedarse a cargo de la solicitud y lo renueva mientras trabaja.

Solo puede haber una solicitud activa por entorno. Si la cola entrega el mensaje más de una vez, solo un worker puede obtener el lease. Antes de escribir un cambio de estado, el sistema verifica la solicitud, qué worker la tiene a cargo y su estado actual.

## Implementación

1. Implementé el ciclo de vida de la solicitud, las restricciones de base de datos, el lease, el heartbeat, los plazos de ejecución y la auditoría por contrato. Validé ese comportamiento con pruebas de integración contra una base de datos real.
2. Guardé la solicitud y el mensaje de outbox en una única transacción. Aceptar el trabajo dejaba registrado que la solicitud todavía debía enviarse a la cola.
3. Definí que el worker recibiera solo el identificador de solicitud y cargara el manifiesto versionado y la configuración desde el servidor. Si perdía el lease, se detenía en el siguiente punto seguro.
4. Usé infraestructura como código para definir la tarea, las colas (incluida la DLQ), los logs, los roles, las alarmas, los reintentos y las alertas de timeout. Las imágenes eran inmutables. Para activar la función, debíamos tener identificada una imagen a la que pudiéramos volver.
5. Agregué una vista administrativa para consultar el estado, cuándo se habían actualizado los datos, el resultado de cada contrato y el historial. Los identificadores de tareas, los detalles del lease y la configuración de infraestructura quedaron fuera del navegador.

La función se desplegó desactivada. Revisé por separado el código, la infraestructura, las credenciales, el despliegue, la activación y la primera ejecución en producción. Cada paso requería su propia validación.

## Resultado

En una activación controlada, el worker procesó correctamente los contratos de datos aprobados y dejó los registros operativos esperados. La interfaz mostró el avance desde que se aceptó la solicitud hasta su resultado final y conservó el historial para auditoría.

La API siguió atendiendo solicitudes normales mientras el worker se ejecutaba en un contenedor aislado y con permisos acotados. Una entrega duplicada ya no podía iniciar dos ejecuciones válidas. Un worker que perdía el lease dejaba de poder escribir cambios como dueño de la solicitud.

La entrega duplicada, el paso a la DLQ, la interrupción del worker y el vencimiento del lease se probaron por separado. Cada prueba validó un escenario distinto.

## Lo que aprendí

La idempotencia hace seguras las escrituras repetidas. La exclusión mutua evita que dos workers gasten recursos haciendo el mismo trabajo al mismo tiempo.

El outbox conserva la intención de publicar cuando se confirma la transacción. Como la cola puede entregar un mensaje más de una vez, usamos el identificador de la solicitud y la adquisición atómica del lease para manejar los duplicados.

Un trabajo largo necesita un responsable, un lease, un plazo y un estado final. Si el worker desaparece, ese estado permite entender qué ocurrió y decidir cómo recuperar la operación.

Separar el despliegue del código, la configuración de la infraestructura, la activación, las pruebas básicas y las pruebas controladas de fallas nos permitió avanzar con evidencia y volver atrás si algo salía mal.
