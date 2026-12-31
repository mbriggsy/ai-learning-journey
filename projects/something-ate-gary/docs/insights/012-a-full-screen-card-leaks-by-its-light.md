---
title: "A card that fills the phone lights up its holder's face in the card's own color"
date: 2026-12-31
modules: [src/client/phone.tsx, src/client/phone.css, public/art/card]
tags: [leaks, pictures, light, color, hidden-information]
---

## Problem

The first painted cards each had a background of their own: a green room, a pink room. No word leaked and nothing was sent wrong, but in a dim living room the person holding the phone would have glowed in their card's color.

## Root Cause

A phone at arm's length is a lamp. We checked what the couch can read, and never what it can see from the side.

## Fix

Every portrait is on a clear background, framed alike, and one painted room sits behind all of them. The finished cards were compared by average color.

## Key Insight

**A secret screen has a color and a brightness, and they must not depend on the secret.** Compare the average color of whole screens, not only their words.

## Also Applies To

The note, the question screen, and anything new that shows only to one player. It is the same family as a sound, a pause or a second question that only some phones get.
