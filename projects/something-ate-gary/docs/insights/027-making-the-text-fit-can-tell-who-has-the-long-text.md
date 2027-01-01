---
title: "Smaller letters for a long sentence would have marked the Monster side"
date: 2027-01-01
modules: [src/client/words.ts, src/client/phone.tsx, src/client/phone.css, test/photos.mjs]
tags: [leaks, hidden-information, layout, font-size, fit, long-names, cut-off]
---

## Problem

The night's question began to name other players, and three long names didn't fit its box. The plan said: a sentence longer than the longest old one gets smaller letters. The box kept its size, every word was allowed on that phone, and no test would have failed.

## Root Cause

Only the Monster, the Superfan and the Clone are told names, so only their sentences could ever be that long. Small letters meant "on the Monster side, or a Clone". Dealt with the real code, it would have shown in up to 12 rounds of 100 at a table with long names, to a neighbor who can't read a word. A cold reader who was told to cheat found it in the plan, before anything was built.

## Fix

`questionSize` decides from what everybody can see: the public card list says how many names a card can be told, and the widest names at the table say how much room they take. Every phone gets the same size, also the one that says "You sleep tonight". `test/photos.mjs` compares the letters of all cards at each size of phone, as it already did for the height of the box.

Two traps on the way. A box holds whole lines, so letters that shrink smoothly fell between four lines and five: three fixed sizes work. And the limit was first tried with three short names only. Two middling ones make a longer sentence and still overflowed.

## Key Insight

**Whatever adapts to a secret tells it: size, height, number of lines, time.** Fitting looks like a matter of looks, so nobody checks it for leaks. Let public facts choose the worst case, and give it to everybody.

## Also Applies To

The note in the talk, which shows a second face only to a real Night Guard (in the TODO). Anything that scrolls, wraps, loads or waits longer for one card than for another.
