# Spelregels

## Werkt (versie 0.2)
- 6 spelers op een willekeurig eiland; ieder krijgt evenveel hexen (op 1 na).
- Aangrenzende hexen met dezelfde kleur vormen een gebied.
- Een gebied van 2 of meer hexen heeft een hoofdstad met een eigen kas.
- Inkomen: 1 goud per hex zonder boom, aan het begin van elke eigen beurt (ook de eerste).
- Kopen: boer 10 goud, kasteel 15 goud.
- Eenheden: boer (1), speerman (2), ridder (3), baron (4). Samenvoegen telt de sterktes op, maximaal 4.
- Een eenheid beweegt vrij in eigen gebied, en doet per beurt 1 aanval of kapt 1 boom.
- Aanvallen: alleen een aangrenzende hex, en je moet sterker zijn dan de verdediging.
- Verdediging: de hoogste waarde op de hex en eigen buurhexen (eenheid = sterkte, kasteel 2, hoofdstad 1).
- Gebieden samenvoegen: goud optellen. Splitsen: het deel met de hoofdstad houdt het goud.
- Veroverde hoofdstad of gebied van 1 hex: het goud is weg.
- Winnen: het hele eiland bezitten.

## Nog te bouwen
- Onderhoud: 2 / 6 / 18 / 54; niet kunnen betalen = eenheden sterven, graven.
- Boomgroei (dennen en palmen).
- Computerspelers.

## Aannames, nog vergelijken met het origineel
- In ronde 1 kan niemand aanvallen (`attackInFirstRound` in de config).
- Samenvoegen met een eenheid die al gehandeld heeft: het resultaat heeft ook gehandeld.
- Een nieuwe boer mag meteen aanvallen of kappen.
- Een eenheid op een los stukje land blijft voorlopig leven (verandert met onderhoud).
- Nieuwe hoofdstad: op een lege hex; anders verdwijnt wat daar staat.
- 6% van de hexen start met een boom.

## Eigen regels
- Startgoud: 4 per hex van een gebied; bomen tellen hierbij mee.
