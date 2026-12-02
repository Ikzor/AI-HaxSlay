# Projectnotities (werknaam: Hexland)

Doel: spel op basis van Slay (1995), zelf uit te breiden. Eigen naam en graphics.

## Opzet
- `src/config` getallen, spelers en de regelset (klassiek / uitgebreid)
- `src/rules` spellogica, zonder scherm-code
- `src/ui` tekenen (SVG) en stijl
- `src/ai` computerspelers (later)
- `tests` controle van de regels

## Status
Versie 0.3: klassieke regels compleet: onderhoud, bankroet met graven, boomgroei.
Versie 0.3.1: scherm: beurtbanner, knipperende ringen, gebiedsrand, zijpaneel met overzicht, sterkere eenheid kopen.

## Plan
4. Startscherm en new game menu (spelers, klassiek of uitgebreid, losse regels)
5. Computerspelers
6. Statistieken en ranks voor eenheden, gebouwen en hoofdstad (exp telt op bij samenvoegen)
7. Crates, gebouwen en tech tree (uitgebreide regels)
Later, alleen als de basis goed voelt: skill trees, items, hero's.

Uitgangspunt: simpel en overzichtelijk. Elke nieuwe regel is een schakelaar.
