# 0057 — Default form icons by creature group

- **Status:** Accepted
- **Date:** 2026-12-15
- **Plan:** [wild-forms-addon](../plans/wild-forms-addon.md)

## Context

R3: a form without a player's picture shows a default icon by creature
group, not one per beast. Demo 2's first set was hand-drawn and looked it;
the developer asked for icons with the same polish as the app's own.

## Options

- **A: Draw our own** to lucide's grid: consistent palette, but visibly
  less polished than the library around them.
- **B: lucide plus Lucide Lab**, lucide's companion set (ISC, same grid and
  rules): every icon drawn by the same hands as the rest of the app.

## Decision

B. Eleven groups, each with an icon and an accent hue:

| Group   | Icon            | Hue | Beasts (by key)                                                       |
| ------- | --------------- | --- | --------------------------------------------------------------------- |
| Spider  | lab `spider`    | 300 | spider, scorpion (`giant-wolf-spider` too: checked before canine)     |
| Insect  | `bug`           | 330 | centipede, wasp, beetle, swarm of insects                             |
| Bear    | lab `bear-face` | 50  | any `bear`                                                            |
| Feline  | `cat`           | 85  | cat, lion, panther, tiger, saber-toothed tiger                        |
| Canine  | `dog`           | 155 | wolf, jackal, hyena, mastiff                                          |
| Bird    | `bird`          | 230 | hawk, eagle, owl, raven, vulture, pteranodon                          |
| Rodent  | `rat`           | 20  | rat, badger, weasel                                                   |
| Hoofed  | lab `elk`       | 120 | deer, elk, goat, horse, pony, mule, camel, boar, rhinoceros, hippo    |
| Reptile | `turtle`        | 180 | lizard, crocodile, snake, frog, toad, archelon, dinosaurs, plesiosaur |
| Sea     | `fish`          | 210 | shark, piranha, seahorse, octopus, crab, killer whale                 |
| Other   | `paw-print`     | 260 | anything unmatched (ape, baboon, elephant, mammoth, bat)              |

Rules are keyword tests on the form's key, in the table's order; the first
match wins. Custom forms (3c) can name their group. Lab icons are copied as
data into the add-on folder with Lucide Lab's licence beside them, not
added as a dependency.

## Consequences

Every SRD Beast gets a sensible icon without per-beast art. "Rodent" also
holds badgers and weasels, which the label glosses over.
