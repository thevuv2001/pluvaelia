# Changelog

What people who use Pluvaelia will notice, newest first. The form follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## Unreleased

- Studio can keep every diagram in an account. Sign in with Google, and the list on the left opens
  each of them again, on any device, with earlier versions. Without an account Studio works as before.
- Studio can draw from plain words. The new Chat tab, beside Code, asks an AI to draw a diagram or to
  change it, and marks what is new. Click an item to change only that one, and go back to any version.
  It needs an account, and works once the site has a key for the AI. Below the drawing you keep or undo
  what the AI did, and can hide its marks. On an earlier version Studio says so, and
  leads back to the latest one.
- Studio opens and downloads `.pluv` files from the list on the left too, and has a Settings window.

## 0.1.2 - 2026-12-30

- In a sequence diagram the lines of a frame go across the bars unbroken, and its name and conditions
  no longer cover them.
- In a sequence diagram `activate User` and `deactivate User` draw a bar for whoever begins, whom nobody
  calls. The other bars still come by themselves, from a call to its reply.

## 0.1.1 - 2026-12-25

- Large diagrams are drawn much faster. 1,500 classes take about 2 seconds instead of 15, and a Gantt
  chart of 1,500 tasks less than 1 instead of 24. In diagrams of several hundred things some lines
  take another way than before; smaller ones look the same.

## 0.1.0 - 2026-12-25

The first public version.

- **Pluvaelia engine**: one syntax for every type of diagram, among them UML, BPMN, C4, ER, Gantt, WBS,
  charts and planning boards.
- **Package for npm**: `pluvaelia` draws in Node.js, on a page with one `<script>` tag, and in the
  terminal.
- **Pluvaelia Studio**: an editor in the browser, with a guide for every type.
- **Image API**: takes text, returns SVG, PNG, JPEG or WebP.
- **AI skill**: teaches an AI assistant to write diagrams that Pluvaelia can draw.
