# Pelckmans Portaal++

Een Chrome-extensie voor [Pelckmans Portaal](https://www.pelckmansportaal.be/).
Pas de volgorde van je lesmethodes aan en kies hoe ze op het startscherm worden
weergegeven. De instellingen worden lokaal in Chrome opgeslagen en wijzigen
geen gegevens in je Pelckmans-account.

## Functies

- Kies op de portaalpagina tussen **Groot raster** (de oorspronkelijke
  standaardindeling), **Klein raster** en **Lijst**.
- Schakel **Volgorde aanpassen** in bij **Gepinde lesmethodes** of
  **Actieve lesmethodes** en verplaats kaarten met de pijltjes.
- Open een digiboek in een nieuw tabblad via de boekkaart op de methodepagina;
  de knop **Inhoudstafelachtig dingen openen** opent daar de inhoudstafel.
- Open **Instellingen** naast **Profiel** in de bovenste navigatiebalk voor
  alle weergave- en themaopties.
- Kies daar **Default** om de oorspronkelijke Pelckmans-weergave te herstellen,
  of selecteer een van de 70 Smartschool++-thema's. De thema's passen de
  accent-, achtergrond-, oppervlakte-, rand- en tekstkleuren aan; de indeling
  van het portaal blijft intact.
  De ingebouwde kleurpaletten zijn afkomstig uit de
  [Smartschool++-themadefinitie](https://raw.githubusercontent.com/Jas101013/my-smpp/main/extension/background-scripts/data/themes.json).
- Stel optioneel een eigen accentkleur in en kies de contrastkleur voor de
  digiboekzijbalk.
- Kies voor de tekst en pictogrammen op de digiboekzijbalk automatisch de
  contrasterende kleur, of stel handmatig zwart of wit in. Een handmatige keuze
  wordt alleen aangepast als die wegvalt tegen de achtergrond.
- In witte tekenmenu's gebruiken gewone pictogrammen de accentkleur; bij
  selectie en hover wordt de gekozen contrastkleur op de accentachtergrond
  gebruikt.
- Importeer of exporteer thema's en uiterlijkinstellingen als JSON om ze
  handmatig tussen Pelckmans Portaal++ en Smartschool++ over te zetten. De
  bundel bevat thema-ID's, namen, CSS-kleuren en de actieve themakeuze,
  aangepaste accentkleur en contrastkeuze. Startschermindeling en kaartvolgorde
  blijven lokaal en worden niet meegenomen. Automatische live-synchronisatie
  is niet beschikbaar, omdat Chrome-extensies elkaars lokale opslag niet delen.

De JSON-uitwisseling gebruikt formaat `education-portal-theme-settings`,
versie `1`. Een geldig bestand bevat `format`, `version`, `themes` (met
`id`, `displayName` en `cssProperties`) en `settings` (`activeThemeId`,
`accentColor`, `contrastColor`). Importeren voegt thema's samen op basis van
hun ID en wijzigt alleen deze thema- en uiterlijkinstellingen. Bestanden zijn
beperkt tot 256 KB en 200 thema's.

## Installeren in Chrome

1. Open `chrome://extensions`.
2. Schakel **Ontwikkelaarsmodus** in.
3. Kies **Uitgepakte extensie laden** en selecteer deze projectmap.
4. Open of vernieuw Pelckmans Portaal.

## Bijwerken via GitHub

Updates via GitHub zijn handmatig: Chrome haalt GitHub-releases niet automatisch
op. Download bij **Releases** de nieuwste ZIP, pak die uit over de map die in
Chrome als uitgepakte extensie is geladen en klik daarna op **Opnieuw laden**
bij `chrome://extensions`. Als je de extensie rechtstreeks vanuit een Git-map
laadt, haal dan de nieuwste wijzigingen op in die map en klik op **Opnieuw laden**.

## Een release publiceren

1. Verhoog `version` in `manifest.json` en voeg de wijziging samen naar `main`.
2. Kies in GitHub **Releases** > **Draft a new release**.
3. Maak een tag `v<version>` aan, bijvoorbeeld `v1.0.1`, met `main` als doel en
   publiceer de release.

De GitHub Action maakt dan `Pelckmans-Portaal-Plus-Plus-<version>.zip` en voegt
die toe aan de release. De tag moet overeenkomen met de versie in `manifest.json`.

## Eigen logo

Plaats je PNG-logo's in de map `icons` als `icon16.png`, `icon48.png` en
`icon128.png` (respectievelijk 16, 48 en 128 pixels). Deze paden zijn al
gekoppeld in `manifest.json`. Herlaad daarna de extensie via
`chrome://extensions`. Het 512×512-bestand `icon_full.png` wordt ook gebruikt
als logo linksboven op het startscherm van Pelckmans Portaal.
