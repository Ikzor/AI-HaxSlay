# Spelregels

## Werkt (versie 0.3, klassieke regels)
- 6 spelers op een willekeurig eiland; ieder krijgt evenveel hexen (op 1 na).
- Aangrenzende hexen met dezelfde kleur vormen een gebied.
- Een gebied van 2 of meer hexen heeft een hoofdstad met een eigen kas.
- Begin van je beurt: eerst inkomen (1 goud per hex zonder boom), daarna onderhoud.
- Kopen: boer 10 goud, kasteel 15 goud. Klik de eenheidsknop vaker voor een sterkere eenheid (speerman 20, ridder 30, baron 40).
- Eenheden: boer (1), speerman (2), ridder (3), baron (4). Samenvoegen telt de sterktes op, maximaal 4.
- Onderhoud per beurt: 2 / 6 / 18 / 54. Kasteel en hoofdstad kosten niets.
- Kan een gebied het onderhoud niet betalen, dan sterven al zijn eenheden en komen er graven.
- Een graf wordt aan het begin van je volgende eigen beurt een boom.
- Bomen verspreiden zich elke ronde: dennen naast 2 dennen, palmen (aan de kust) naast 1 palm.
- Een eenheid beweegt vrij in eigen gebied, en doet per beurt 1 aanval of kapt 1 boom.
- Aanvallen kan ook in ronde 1, en alleen op een aangrenzende hex waar je sterker bent dan de verdediging.
- Verdediging: de hoogste waarde op de hex en eigen buurhexen (eenheid = sterkte, kasteel 2, hoofdstad 1).
- Gebieden samenvoegen: goud optellen. Splitsen: het deel met de hoofdstad houdt het goud.
- Veroverde hoofdstad of gebied van 1 hex: het goud is weg.
- Winnen: het hele eiland bezitten.

## Regelset
In `src/config/gameConfig.ts` staat `rules` met schakelaars: `attackInFirstRound`, `upkeep`,
`graves`, `treeGrowth`. `classicRules` is de standaard. Het new game menu (stap 4) gebruikt dit.

## Nog te bouwen
- Startscherm en new game menu.
- Computerspelers.

## Aannames, nog vergelijken met het origineel
- Een sterkere eenheid kopen kost niveau × 10 goud (de prijs van de echte Slay-menu's is niet bekend).
- Kan een gebied niet betalen: het goud blijft staan (er wordt niets betaald).
- Een gebied zonder hoofdstad (1 hex) kan niets betalen: eenheden daar sterven.
- Een graf telt als gewone grond: je mag er overheen lopen, het geeft inkomen, geen kasteel erop.
- Boomgroei: 20% kans per geschikte hex per ronde (`treeGrowthChance`). Hexen met een eenheid,
  kasteel, hoofdstad of graf krijgen geen boom.
- Palm = boom op een kusthex (een buur is zee), den = alle andere bomen.
- Samenvoegen met een eenheid die al gehandeld heeft: het resultaat heeft ook gehandeld.
- Een nieuwe boer mag meteen aanvallen of kappen.
- Nieuwe hoofdstad: op een lege hex; anders verdwijnt wat daar staat.
- 6% van de hexen start met een boom.

## Eigen regels
- Startgoud: 4 per hex van een gebied; bomen tellen hierbij mee.
