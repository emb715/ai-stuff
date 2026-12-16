---
title: "skeleton-shell framework references"
status: draft
confidence: medium
last_tested: 2026-04-20
scope: personal
tooling: ["agnostic/any-LLM", "react", "typescript"]
tags: [skill, skeleton-shell, references, loading-state]
owner: "@emb715"
---

# Context / Problem

`SKILL.md` holds the framework-free steps. Code, data-library loading flags and framework traps differ per UI framework, so they live here, one file per framework.

## Scope

One reference: React. Other frameworks use `SKILL.md` alone until the skill has been used in them.

## Procedure / Steps

- [React](react.md): the pattern in TSX, loading flags for Convex, TanStack Query, SWR, tRPC and `fetch`, a Tailwind `Shimmer` with reduced motion, TypeScript narrowing, effects under StrictMode, React-specific mistakes.

Load a reference only when the screen being changed is in that framework, as routed by the table in `SKILL.md`.

## Evidence / Results

The React content comes from the original single-file skill; see the skill's README for status. No run is recorded in this repo yet.

## Failure Modes / Boundaries

- Library APIs drift (TanStack Query v4 `isLoading` vs v5 `isPending`). Check the table against installed versions.
- A new framework reference needs a documented run in that framework first, so it is not invented content.
