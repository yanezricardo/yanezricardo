---
title: Cómo desacoplé una integración de IA del proveedor
description: Incorporé Structured Outputs a una plataforma de analítica empresarial y dejé las reglas de negocio en la aplicación. Así podía cambiar de proveedor sin modificar el flujo de consultas.
outcome: Incorporé Structured Outputs y aislé los SDK en adaptadores. El producto pudo cambiar entre perfiles de IA aprobados manteniendo las reglas de consulta y validación en la aplicación.
status: published
tags:
  - IA aplicada
  - Arquitectura de software
  - Structured Outputs
  - Observabilidad
featured: true
---

> Este caso describe un proyecto real. Los nombres de la empresa, el producto, los proveedores y los modelos se reservaron junto con los detalles operativos sensibles.

## El punto de partida

Trabajaba en una plataforma de analítica empresarial que recibía preguntas en lenguaje natural y las convertía en planes de consulta sujetos a controles del producto. Muchas preguntas podían resolverse con reglas deterministas. Para otras, la aplicación necesitaba interpretar primero qué quería saber el usuario.

La primera integración funcionaba, pero la configuración y el código de operación ya dependían del proveedor y de cómo nos conectábamos con él. Cada vez que queríamos evaluar otra integración, también había que cambiar el producto.

## Los controles que quería mantener

La aplicación debía seguir aplicando las reglas de negocio y validando las consultas. Cada conversación debía conservar su propio estado, y el plan sugerido por el modelo solo podía usar las consultas de informes aprobadas, todas de solo lectura. Los endpoints con y sin streaming tenían que comportarse de forma coherente. La telemetría debía registrar datos técnicos sin guardar prompts, respuestas, datos de negocio ni datos personales.

Mantener esos controles era más importante que admitir otro SDK.

## La decisión de diseño

Una opción rápida era integrar el SDK de cada proveedor dentro de la aplicación. Eso implicaba repetir la autenticación, los timeouts, el tratamiento de errores, el manejo de Structured Outputs y la telemetría.

También consideré un AI Gateway central. Las mediciones disponibles no justificaban agregar otro servicio ni un salto de red, y el contrato todavía estaba evolucionando. Generalizarlo para productos distintos habría sido prematuro.

Opté por definir un contrato tipado con las capacidades que necesitaba el producto y usar un adaptador para cada proveedor. La aplicación elige un perfil versionado. El runtime de IA se encarga de resolver qué proveedor, transporte y modelo usar, y qué capacidades ofrece esa combinación.

> El modelo propone y la aplicación decide.

El runtime maneja la autenticación, los timeouts, el formato de respuesta, los reintentos, las fallas del proveedor y los metadatos técnicos. La aplicación se queda con el prompt, el vocabulario de negocio, el historial de la conversación y las reglas que determinan qué consultas se pueden ejecutar y qué efectos pueden tener.

## Cómo lo implementé

### Primero el contrato, después los adaptadores

Empecé con un tipo de respuesta sencillo y un conjunto acotado de capacidades. Escribí las pruebas del contrato antes de implementar los adaptadores, para que la interfaz de la aplicación quedara definida por lo que necesitaba el producto.

### Validación de respuestas

Antes de usar una respuesta, el planificador comprobaba su estructura y que cumpliera las reglas de negocio. Si fallaba alguna validación, la aplicación devolvía un error específico. Las preguntas que ya tenían un flujo determinista siguieron usando ese camino.

### Evaluaciones comparables

Probé los proveedores con el mismo caso de uso, prompt, esquema, planificador y validadores. En la telemetría registré el perfil, las versiones de los componentes, los intentos, la latencia, el consumo de tokens y el resultado. Eso permitió entender de dónde venían las diferencias sin almacenar el contenido de las conversaciones.

Antes de desplegar, cada proveedor también tenía que cumplir nuestros requisitos de credenciales, tratamiento de datos, calidad, latencia y costo.

## Resultado

- La plataforma podía cambiar entre perfiles aprobados sin modificar la lógica de aplicación ni las reglas de negocio.
- Los tipos de cada SDK quedaron encapsulados en su adaptador.
- El formato de respuesta, los timeouts, los errores y la telemetría técnica se manejaban de forma coherente con todos los proveedores.
- Los flujos deterministas y los asistidos por IA siguieron coexistiendo. El modelo intervenía cuando aportaba valor.

Probé el diseño dentro del producto, con sus reglas de negocio y sus flujos reales. Ahí fue donde pude comprobar que el contrato servía.

## Lo que aprendí

Una integración es portable cuando puedes cambiar de proveedor y conservar el significado de la consulta, las validaciones y el flujo de trabajo. Encapsular el SDK es solo una parte.

Structured Outputs facilita la validación. La decisión de qué hacer con una respuesta sigue en la aplicación.

También reviso con el equipo de producto cuántos reintentos tienen sentido. Cada intento consume tiempo y dinero, y puede devolver una respuesta distinta. Por eso defino límites y registro cada intento como parte del comportamiento del producto.
