---
title: Identidad compartida para varias intranets
description: Cómo diseñé un inicio de sesión común con OpenID Connect y dejé la autorización de cada operación en la API que la ejecuta.
outcome: Diseñé un inicio de sesión común para varias intranets. Cada API quedó a cargo de comprobar los permisos de sus propias operaciones.
status: published
tags:
  - OpenID Connect
  - Autorización
  - BFF
  - Arquitectura de software
---

> El caso describe el diseño de identidad y acceso. Se reservaron los nombres de las aplicaciones y los detalles operativos.

## El punto de partida

Varias intranets debían compartir la identidad de las personas que las usaban. Cada una atendía procesos distintos y una misma persona podía necesitar accesos diferentes según la aplicación. La decisión que más me importaba era dónde comprobar el permiso para cada operación.

## La decisión de arquitectura

Diseñé un servicio de identidad común con OpenID Connect. Cada intranet se integra como cliente y mantiene su propia sesión. Usé un Backend for Frontend (BFF) para que las credenciales de acceso a las APIs quedaran del lado del servidor. El navegador usa la cookie de sesión de la intranet.

Para proteger una operación, la API valida el token y comprueba el permiso que corresponde a esa acción. La interfaz también puede usar los permisos para decidir qué opciones mostrar. La comprobación que protege el dato o el cambio de estado ocurre en la API.

## Roles y permisos

Los roles sirven para agrupar permisos y facilitar su administración. La API comprueba el permiso para la operación concreta. Así, una reasignación de roles puede resolverse en la administración de accesos y cada servicio mantiene explícito qué permiso exige su código.

Dejar una autorización explícita por operación requiere mantener el catálogo de permisos y coordinar cambios entre aplicaciones. La ventaja es que una revisión de código puede responder dos preguntas. ¿Qué permiso habilita esta acción y dónde se comprueba?

## Lo que quedó resuelto

- Las intranets pueden incorporar un inicio de sesión común y conservar sus propias sesiones.
- Cada API tiene un límite claro para validar el acceso y tomar decisiones de autorización.
- La administración puede agrupar permisos en roles y las políticas de las APIs siguen expresadas en permisos de negocio.

## Lo que aprendí

Centralizar la identidad hace más importante acordar el contrato que cada aplicación consume. Me resultó más útil partir por las operaciones que había que proteger y decidir para cada una qué identidad podía ejecutarla, con qué permiso y en qué servicio se debía comprobar.
