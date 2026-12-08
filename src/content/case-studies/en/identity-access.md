---
title: Shared Identity for Multiple Intranets
description: How I designed a shared OpenID Connect sign-in and kept authorization decisions in the API responsible for each operation.
outcome: I designed a shared sign-in for multiple intranets. Each API remained responsible for checking permissions on its own operations.
status: published
tags:
  - OpenID Connect
  - Authorization
  - BFF
  - Software Architecture
---

> This case study describes the identity and access design. Application names and operational details have been omitted.

## The starting point

Several intranets needed to share the identities of the people using them. Each supported different business processes, and one person could need different access in each application. My main design question was where to check the permission for each operation.

## The architecture decision

I designed a shared identity service with OpenID Connect. Each intranet integrates as a client and keeps its own session. I used a Backend for Frontend (BFF) to keep API access credentials on the server. The browser uses the intranet's session cookie.

To protect an operation, the API validates the token and checks the permission for that action. The UI can also use permissions to decide what to show. The check that protects data or a state change takes place in the API.

## Roles and permissions

Roles group permissions for administration. API policies check the permission for the individual operation. That lets administrators change role assignments while keeping the permissions that each service requires explicit in its code.

Defining permissions at the operation level adds a catalog to maintain and requires coordination across applications. It also makes a code review more concrete. A reviewer can see which permission enables an action and where it is checked.

## What the design enabled

- The intranets can use a shared sign-in and keep separate sessions.
- Each API has a clear boundary for validating access and making authorization decisions.
- Administrators can organize permissions into roles, and API policies remain expressed in terms of business permissions.

## What I learned

Centralizing identity makes the contract each application relies on more important. I found it useful to start with the operations that needed protection. For each one, I could then specify which identity could run it, which permission was required, and which service should check it.
