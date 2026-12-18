# Live-Übersicht „Serverausfall an der St. Landolin“: Beschreibung für Schulleitung und Datenschutz

*Entwurf zur Abstimmung. Bitte vor dem Einsatz mit der Schulleitung bzw. dem/der Datenschutzbeauftragten klären.*

## Zweck

„Serverausfall an der St. Landolin“ ist eine browserbasierte Lernkampagne für IMP Klasse 8 (Algorithmen mit Scratch).
Die Live-Übersicht zeigt der Lehrkraft, wie weit die Schülerinnen und Schüler sind und wo jemand länger an einem Schritt
hängt, auch wenn zu Hause gespielt wird. Sie dient nur der Unterstützung im Unterricht, **nicht der Leistungsbewertung**.

## Freiwilligkeit und Alternative

Die Teilnahme ist freiwillig. Im Spiel gibt es den Knopf „Ohne Klasse spielen“. Dann wird nichts übertragen, die
Kampagne funktioniert vollständig. Den Fortschritt kann man dann wie bisher über den Spielstand-Code zeigen.
Wird die Kampagne als Datei ohne Internet geöffnet, wird ebenfalls nichts übertragen.

## Welche Daten werden gespeichert?

| Angabe | Beispiel |
|---|---|
| Klassencode (von der Lehrkraft vergeben) | `K7Q-2MX` |
| Deckname (kein echter Name, siehe unten) | `Falke 27` |
| System und Schritt, in dem man gerade ist, mit dem Namen des Schritts | `System 3 · Schritt 5 · Mission 2` |
| erledigte Pflichtschritte und Kann-Aufgaben, Finale geschafft ja/nein | `0-0, 0-1, …` |
| Sterne je System (1–3, hängen von den genutzten Tipps ab), damit die Lehrkraft einen verlorenen Spielstand-Code nachschauen kann | `33213333` |
| Zeitpunkte: erste Meldung, letzter Fortschritt, letztes Lebenszeichen | |
| **nur im Abschlussprojekt:** welche Bausteine das eigene Scratch-Spiel enthält | `11010010000` |
| **nur im Abschlussprojekt:** selbst geschriebene Texte: Storyboard, Projekttagebuch, Testprotokoll | „Mein Ziel heute: Punkte zählen“ |

**Nicht** gespeichert werden: echte Namen, E-Mail-Adressen, IP-Adressen, Logbuch-Texte, Notizen in den übrigen
Arbeitsblättern, Antworten, Scratch-Projekte, Gerätedaten, **Punkte und Noten**. Es gibt kein Konto und kein Passwort für Schülerinnen und Schüler.

## Abschlussprojekt: Texte und Bewertung

Das Abschlussprojekt ersetzt eine Klassenarbeit. Damit die Lehrkraft den Arbeitsprozess bewerten kann, werden Storyboard,
Projekttagebuch und Testprotokoll unter dem Decknamen gespeichert. Das sind **frei geschriebene Texte von Minderjährigen**.
Sie können trotz Hinweis Persönliches enthalten. Deshalb gilt:

- Im Arbeitsblatt steht direkt über den Feldern, dass die Lehrkraft mitliest und keine echten Namen hineingehören.
- Wer ohne Klasse spielt, überträgt auch hier nichts und zeigt die Texte der Lehrkraft direkt am Gerät.
- Punkte, Anmerkungen und Note trägt die Lehrkraft auf der Lehrerseite ein. Sie bleiben **nur im Browser der Lehrkraft**
  und werden nie übertragen. Die automatische Prüfung schlägt nur Punkte vor, die Note legt die Lehrkraft fest.
- **Vor dem Einsatz** bitte mit Schulleitung und Datenschutzbeauftragten klären: Rechtsgrundlage für Leistungsdaten,
  Vertrag zur Auftragsverarbeitung mit Cloudflare, Information der Eltern und Aufbewahrung bewerteter Arbeiten.
  Die automatische Löschung nach 120 Tagen kann kürzer sein als die schulische Aufbewahrungsfrist.

## Decknamen (Pseudonymisierung)

Jede Schülerin und jeder Schüler spielt mit einem **Decknamen**, z. B. von der Lehrkraft verteilt oder im Spiel gewürfelt
(„Falke 27“). Der Deckname ist zugleich der Name im Spiel und im Spielstand-Code. Das Spiel weist ausdrücklich darauf hin,
keinen echten Namen, kein Geburtsdatum und keinen Social-Media-Namen zu verwenden. Die Zuordnung Deckname → echter Name
kennt nur die Lehrkraft. Auf der Lehrerseite kann sie optional eingetragen werden. Diese Liste wird **nur lokal im
Browser der Lehrkraft** gespeichert und nie an den Server übertragen.

Hinweis: Weil die Lehrkraft die Decknamen zuordnen kann, sind die Daten pseudonym, nicht anonym. Nach DSGVO
bleiben es personenbezogene Daten, allerdings mit geringem Risiko.

## Wo liegen die Daten?

- Dienst: Cloudflare Workers mit D1-Datenbank, Datenbank mit **Speicherort EU** (`--jurisdiction eu`).
- Anbieter: Cloudflare, Inc. (USA) bzw. Cloudflare-Gesellschaften in der EU. Cloudflare bietet einen
  Auftragsverarbeitungsvertrag (Data Processing Addendum) an. Ob dieser für die Schule genügt, bitte prüfen.
- Technisch sieht Cloudflare beim Abruf, wie jede Webseite, die IP-Adresse des Geräts. Der Server speichert sie
  nicht. Die Aufrufprotokollierung des Workers ist ausgeschaltet (`observability = false`). Cloudflare kann eigene,
  kurzzeitige Sicherheits- und Betriebsprotokolle führen.
- Die Kampagne selbst liegt weiter auf GitHub Pages und lädt keine fremden Skripte.

## Zugriff

- Schülerinnen und Schüler können nur ihren eigenen Stand melden. Sie sehen keine Daten anderer.
- Die Übersicht ist nur mit dem **Lehrerschlüssel** abrufbar, den die Lehrkraft selbst festlegt.
  Er ist auf dem Server als Geheimnis hinterlegt und steht nicht im Quelltext.
- Nur die Kampagne und die Lehrerseite auf der eigenen Adresse dürfen den Server benutzen.

## Löschung

- Einzelne Einträge und ganze Klassen kann die Lehrkraft jederzeit auf der Lehrerseite löschen.
- Am Ende des Schuljahres wird die Klasse gelöscht.
- Automatisch: Einträge ohne Lebenszeichen werden nach **120 Tagen** gelöscht (täglicher Lauf).
- Die Spielstände auf den Geräten der Schülerinnen und Schüler sind davon unabhängig. Sie liegen nur lokal im Browser
  und lassen sich in der Kampagne über „Alles zurücksetzen“ löschen.

## Information an die Klasse (Vorschlag)

> In „Serverausfall“ könnt ihr einen Klassencode eingeben. Dann sehe ich in einer Übersicht, in welchem System ihr seid
> und wo ihr gerade hängt, damit ich gezielt helfen kann. Ihr spielt mit einem Decknamen, nicht mit eurem echten Namen.
> Gespeichert werden nur Deckname, System, Schritt, erledigte Aufgaben und die Uhrzeit, nicht euer Logbuch, eure Notizen
> und eure Scratch-Projekte. Das fließt nicht in die Note ein.
> Ausnahme ist das Abschlussprojekt: Dort lese ich euer Storyboard, Tagebuch und Testprotokoll mit und sehe, welche
> Bausteine euer Spiel enthält. Das zählt zur Projektnote. Schreibt dort keine echten Namen und nichts Privates hinein. Wer nicht mitmachen möchte, klickt auf „Ohne Klasse spielen“.
> Am Schuljahresende lösche ich alles.
