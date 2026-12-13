/**
 * Words in the languages of the app for the icon search. Material Design
 * Icons are named in English only, so the picker would find nothing for
 * "Haus" or "poubelle". Two tables fill the gap:
 *
 * - `CATEGORIES`: the categories of the set, per line in English, German,
 *   French, Spanish, Italian, Dutch, Polish and Portuguese, separated by `|`.
 *   The picker shows them in the interface language and searches all of them.
 * - `WORDS`: common words, per line the English words of icon names and
 *   aliases they lead to, then the words of each language in the same order.
 *   A word of a query that starts one of these words searches the English
 *   ones too. Several words are separated by spaces.
 *
 * Add a line to `WORDS` when a common word finds nothing in some language.
 */

/** The languages after English, in the order of the columns. */
export const WORD_LANGUAGES = ['de', 'fr', 'es', 'it', 'nl', 'pl', 'pt']

export const CATEGORIES = `
Account / User|Konto / Benutzer|Compte / Utilisateur|Cuenta / Usuario|Account / Utente|Account / Gebruiker|Konto / Użytkownik|Conta / Utilizador
Agriculture|Landwirtschaft|Agriculture|Agricultura|Agricoltura|Landbouw|Rolnictwo|Agricultura
Alert / Error|Warnung / Fehler|Alerte / Erreur|Alerta / Error|Avviso / Errore|Waarschuwing / Fout|Ostrzeżenie / Błąd|Alerta / Erro
Alpha / Numeric|Buchstaben / Zahlen|Lettres / Chiffres|Letras / Números|Lettere / Numeri|Letters / Cijfers|Litery / Cyfry|Letras / Números
Animal|Tiere|Animaux|Animales|Animali|Dieren|Zwierzęta|Animais
Arrange|Anordnen|Disposer|Organizar|Disporre|Schikken|Rozmieszczenie|Organizar
Arrow|Pfeile|Flèches|Flechas|Frecce|Pijlen|Strzałki|Setas
Audio|Audio|Audio|Audio|Audio|Audio|Dźwięk|Áudio
Automotive|Fahrzeug|Automobile|Automóvil|Automobile|Auto|Motoryzacja|Automóvel
Banking|Bank|Banque|Banca|Banca|Bankieren|Bankowość|Banca
Battery|Batterie|Batterie|Batería|Batteria|Batterij|Bateria|Bateria
Brand / Logo|Marke / Logo|Marque / Logo|Marca / Logotipo|Marchio / Logo|Merk / Logo|Marka / Logo|Marca / Logótipo
Cellphone / Phone|Handy / Telefon|Portable / Téléphone|Móvil / Teléfono|Cellulare / Telefono|Mobiel / Telefoon|Komórka / Telefon|Telemóvel / Telefone
Clothing|Kleidung|Vêtements|Ropa|Abbigliamento|Kleding|Ubrania|Roupa
Cloud|Cloud|Nuage|Nube|Cloud|Cloud|Chmura|Nuvem
Color|Farbe|Couleur|Color|Colore|Kleur|Kolor|Cor
Currency|Währung|Monnaie|Moneda|Valuta|Valuta|Waluta|Moeda
Database|Datenbank|Base de données|Base de datos|Database|Database|Baza danych|Base de dados
Date / Time|Datum / Zeit|Date / Heure|Fecha / Hora|Data / Ora|Datum / Tijd|Data / Czas|Data / Hora
Developer / Languages|Entwicklung / Programmiersprachen|Développement / Langages|Desarrollo / Lenguajes|Sviluppo / Linguaggi|Ontwikkeling / Programmeertalen|Programowanie / Języki|Desenvolvimento / Linguagens
Device / Tech|Gerät / Technik|Appareil / Technologie|Dispositivo / Tecnología|Dispositivo / Tecnologia|Apparaat / Techniek|Urządzenie / Technika|Dispositivo / Tecnologia
Drawing / Art|Zeichnen / Kunst|Dessin / Art|Dibujo / Arte|Disegno / Arte|Tekenen / Kunst|Rysunek / Sztuka|Desenho / Arte
Edit / Modify|Bearbeiten / Ändern|Modifier / Éditer|Editar / Modificar|Modifica / Cambia|Bewerken / Wijzigen|Edycja / Zmiana|Editar / Modificar
Emoji|Emoji|Emoji|Emoji|Emoji|Emoji|Emoji|Emoji
Files / Folders|Dateien / Ordner|Fichiers / Dossiers|Archivos / Carpetas|File / Cartelle|Bestanden / Mappen|Pliki / Foldery|Ficheiros / Pastas
Food / Drink|Essen / Trinken|Nourriture / Boisson|Comida / Bebida|Cibo / Bevande|Eten / Drinken|Jedzenie / Napoje|Comida / Bebida
Form|Formular|Formulaire|Formulario|Modulo|Formulier|Formularz|Formulário
Gaming / RPG|Spiele / Rollenspiel|Jeux / JDR|Juegos / Rol|Giochi / GDR|Games / Rollenspel|Gry / RPG|Jogos / RPG
Geographic Information System|Geoinformation|Information géographique|Información geográfica|Informazione geografica|Geografische informatie|Informacja geograficzna|Informação geográfica
Hardware / Tools|Hardware / Werkzeug|Matériel / Outils|Hardware / Herramientas|Hardware / Strumenti|Hardware / Gereedschap|Sprzęt / Narzędzia|Hardware / Ferramentas
Health / Beauty|Gesundheit / Schönheit|Santé / Beauté|Salud / Belleza|Salute / Bellezza|Gezondheid / Schoonheid|Zdrowie / Uroda|Saúde / Beleza
Holiday|Feiertage|Fêtes|Fiestas|Festività|Feestdagen|Święta|Feriados
Home Automation|Smart Home|Domotique|Domótica|Domotica|Domotica|Inteligentny dom|Domótica
Lock|Schloss|Verrou|Candado|Lucchetto|Slot|Kłódka|Cadeado
Math|Mathematik|Mathématiques|Matemáticas|Matematica|Wiskunde|Matematyka|Matemática
Medical / Hospital|Medizin / Krankenhaus|Médecine / Hôpital|Medicina / Hospital|Medicina / Ospedale|Medisch / Ziekenhuis|Medycyna / Szpital|Medicina / Hospital
Music|Musik|Musique|Música|Musica|Muziek|Muzyka|Música
Nature|Natur|Nature|Naturaleza|Natura|Natuur|Przyroda|Natureza
Navigation|Navigation|Navigation|Navegación|Navigazione|Navigatie|Nawigacja|Navegação
Notification|Benachrichtigung|Notification|Notificación|Notifica|Melding|Powiadomienie|Notificação
People / Family|Menschen / Familie|Personnes / Famille|Personas / Familia|Persone / Famiglia|Mensen / Familie|Ludzie / Rodzina|Pessoas / Família
Photography|Fotografie|Photographie|Fotografía|Fotografia|Fotografie|Fotografia|Fotografia
Places|Orte|Lieux|Lugares|Luoghi|Plaatsen|Miejsca|Lugares
Printer|Drucker|Imprimante|Impresora|Stampante|Printer|Drukarka|Impressora
Religion|Religion|Religion|Religión|Religione|Religie|Religia|Religião
Science|Wissenschaft|Science|Ciencia|Scienza|Wetenschap|Nauka|Ciência
Settings|Einstellungen|Paramètres|Ajustes|Impostazioni|Instellingen|Ustawienia|Definições
Shape|Formen|Formes|Formas|Forme|Vormen|Kształty|Formas
Shopping|Einkaufen|Achats|Compras|Acquisti|Winkelen|Zakupy|Compras
Social Media|Soziale Medien|Réseaux sociaux|Redes sociales|Social media|Sociale media|Media społecznościowe|Redes sociais
Sport|Sport|Sport|Deporte|Sport|Sport|Sport|Desporto
Text / Content / Format|Text / Inhalt / Format|Texte / Contenu / Format|Texto / Contenido / Formato|Testo / Contenuto / Formato|Tekst / Inhoud / Opmaak|Tekst / Treść / Format|Texto / Conteúdo / Formato
Tooltip|Tooltip|Infobulle|Información emergente|Suggerimento|Tooltip|Podpowiedź|Dica
Transportation + Flying|Verkehr + Fliegen|Transport + Aviation|Transporte + Aéreo|Trasporti + Volo|Vervoer + Vliegen|Transport + Lotnictwo|Transporte + Aéreo
Transportation + Other|Verkehr + Sonstiges|Transport + Autres|Transporte + Otros|Trasporti + Altro|Vervoer + Overig|Transport + Inne|Transporte + Outros
Transportation + Road|Verkehr + Straße|Transport + Route|Transporte + Carretera|Trasporti + Strada|Vervoer + Weg|Transport + Drogowy|Transporte + Estrada
Transportation + Water|Verkehr + Wasser|Transport + Eau|Transporte + Agua|Trasporti + Acqua|Vervoer + Water|Transport + Wodny|Transporte + Água
Vector|Vektor|Vecteur|Vector|Vettore|Vector|Wektor|Vetor
Video / Movie|Video / Film|Vidéo / Film|Vídeo / Película|Video / Film|Video / Film|Wideo / Film|Vídeo / Filme
View|Ansicht|Affichage|Vista|Vista|Weergave|Widok|Vista
Weather|Wetter|Météo|Tiempo|Meteo|Weer|Pogoda|Meteorologia
`

export const WORDS = `
home house|haus zuhause heim startseite|maison accueil|casa hogar inicio|casa|huis thuis|dom|casa lar início
delete trash|löschen mülleimer müll papierkorb abfall entfernen|supprimer poubelle corbeille|borrar eliminar papelera basura|eliminare cancellare cestino spazzatura|verwijderen prullenbak afval|usuń usunąć kosz śmieci|apagar eliminar lixo lixeira
pencil pen edit|stift bleistift bearbeiten ändern|crayon stylo modifier éditer|lápiz bolígrafo editar|matita penna modificare|potlood pen bewerken|ołówek długopis edytuj edytować|lápis caneta editar
arrow|pfeil|flèche|flecha|freccia|pijl|strzałka|seta
heart|herz|cœur|corazón|cuore|hart|serce|coração
star|stern|étoile|estrella|stella|ster|gwiazda|estrela
account person human|person benutzer mensch nutzer konto|personne utilisateur compte humain|persona usuario cuenta|persona utente account|persoon gebruiker account mens|osoba użytkownik konto człowiek|pessoa utilizador conta
account-group|gruppe team leute|groupe équipe gens|grupo equipo gente|gruppo squadra gente|groep team mensen|grupa zespół ludzie|grupo equipa pessoas
lock|schloss sperren gesperrt|cadenas verrou verrouiller|candado bloquear cerradura|lucchetto bloccare|slot vergrendelen|kłódka zablokuj zamek|cadeado bloquear
key|schlüssel|clé|llave clave|chiave|sleutel|klucz|chave
settings cog|einstellungen zahnrad|paramètres réglages engrenage|ajustes configuración engranaje|impostazioni ingranaggio|instellingen tandwiel|ustawienia zębatka|definições configurações engrenagem
search magnify|suche suchen lupe|recherche chercher loupe|buscar búsqueda lupa|cerca cercare lente|zoeken vergrootglas|szukaj wyszukaj lupa|pesquisar procurar lupa
file document|datei dokument|fichier document|archivo documento|file documento|bestand document|plik dokument|ficheiro documento arquivo
folder|ordner|dossier|carpeta|cartella|map|folder katalog|pasta
calendar|kalender termin|calendrier|calendario|calendario|kalender agenda|kalendarz|calendário
clock time|uhr zeit|horloge heure temps|reloj hora tiempo|orologio ora tempo|klok tijd|zegar czas|relógio hora tempo
timer|timer stoppuhr|minuteur chronomètre|temporizador cronómetro|timer cronometro|timer stopwatch|minutnik stoper|temporizador cronómetro
alarm|wecker alarm|réveil alarme|alarma despertador|sveglia allarme|wekker alarm|budzik alarm|alarme despertador
bell notification|glocke benachrichtigung klingel|cloche notification|campana notificación|campana notifica|bel melding|dzwonek powiadomienie|sino notificação
email mail|e-mail email brief post|courriel mail lettre|correo email carta|posta email lettera|e-mail post brief|poczta e-mail list|correio email carta
message chat comment forum|nachricht chat kommentar|message discussion commentaire|mensaje chat comentario|messaggio chat commento|bericht chat opmerking reactie|wiadomość czat komentarz|mensagem chat comentário
phone cellphone|telefon handy smartphone|téléphone portable|teléfono móvil celular|telefono cellulare|telefoon mobiel|telefon komórka|telefone telemóvel
camera photo|kamera foto|appareil caméra photo|cámara foto|fotocamera foto|camera foto|aparat kamera zdjęcie|câmara fotografia foto
image picture|bild foto|image photo|imagen foto|immagine foto|afbeelding foto|obraz zdjęcie|imagem foto
video movie film|video film|vidéo film|vídeo película|video film|video film|wideo film|vídeo filme
music|musik|musique|música|musica|muziek|muzyka|música
microphone|mikrofon|microphone|micrófono|microfono|microfoon|mikrofon|microfone
volume speaker|lautsprecher lautstärke|haut-parleur volume|altavoz volumen|altoparlante volume|luidspreker volume|głośnik głośność|altifalante volume
play|abspielen wiedergabe|lecture jouer|reproducir|riproduci|afspelen|odtwórz|reproduzir
pause|pause|pause|pausa|pausa|pauze|pauza|pausa
stop|stopp anhalten|arrêt|detener parar|ferma|stoppen|zatrzymaj|parar
check|haken erledigt fertig|coche valider fait|marca hecho|spunta fatto|vinkje klaar|ptaszek zrobione|visto feito
close|schließen|fermer|cerrar|chiudi|sluiten|zamknij|fechar
plus add|hinzufügen plus|ajouter plus|añadir agregar más|aggiungi più|toevoegen plus|dodaj plus|adicionar mais
minus|minus|moins|menos|meno|min|minus|menos
cloud|wolke|nuage|nube|nuvola|wolk|chmura|nuvem
weather|wetter|météo temps|tiempo clima|meteo tempo|weer|pogoda|tempo meteorologia
sun sunny|sonne sonnig|soleil|sol|sole|zon|słońce|sol
moon|mond|lune|luna|luna|maan|księżyc|lua
rain rainy umbrella|regen regenschirm|pluie parapluie|lluvia paraguas|pioggia ombrello|regen paraplu|deszcz parasol|chuva guarda-chuva
snow snowflake|schnee schneeflocke|neige flocon|nieve copo|neve fiocco|sneeuw|śnieg|neve
fire|feuer flamme|feu flamme|fuego llama|fuoco fiamma|vuur vlam|ogień płomień|fogo chama
water|wasser|eau|agua|acqua|water|woda|água
tree|baum|arbre|árbol|albero|boom|drzewo|árvore
flower|blume|fleur|flor|fiore|bloem|kwiat|flor
leaf|blatt|feuille|hoja|foglia|blad|liść|folha
earth globe world|erde welt globus|terre monde globe|tierra mundo globo|terra mondo globo|aarde wereld|ziemia świat glob|terra mundo globo
map|karte landkarte|carte|mapa|mappa|kaart|mapa|mapa
marker pin|markierung stecknadel ort|repère épingle lieu|marcador ubicación|segnaposto luogo|markering locatie|znacznik pinezka|marcador localização
car|auto wagen|voiture|coche carro|auto macchina|auto|samochód auto|carro automóvel
bus|bus|bus|autobús|autobus|bus|autobus|autocarro
train|zug bahn|train|tren|treno|trein|pociąg|comboio
airplane plane|flugzeug|avion|avión|aereo|vliegtuig|samolot|avião
bike bicycle|fahrrad|vélo|bicicleta|bicicletta|fiets|rower|bicicleta
truck|lastwagen lkw|camion|camión|camion|vrachtwagen|ciężarówka|camião
ship boat|schiff boot|bateau navire|barco|nave barca|schip boot|statek łódź|barco navio
rocket|rakete|fusée|cohete|razzo|raket|rakieta|foguete
shopping cart basket|einkaufen einkaufswagen warenkorb|achats panier caddie|compras carrito cesta|spesa carrello|winkelen winkelwagen|zakupy koszyk|compras carrinho cesto
store shop|laden geschäft|magasin boutique|tienda|negozio|winkel|sklep|loja
cash money currency|geld bargeld währung|argent monnaie|dinero efectivo moneda|soldi denaro valuta|geld munt|pieniądze gotówka waluta|dinheiro moeda
credit-card|kreditkarte karte|carte bancaire|tarjeta|carta credito|creditcard pinpas|karta kredytowa|cartão
bank|bank|banque|banco|banca|bank|bank|banco
gift|geschenk|cadeau|regalo|regalo|cadeau|prezent|presente
food|essen|nourriture repas|comida|cibo|eten|jedzenie|comida
coffee|kaffee|café|café|caffè|koffie|kawa|café
cup glass|tasse glas|tasse verre|taza vaso|tazza bicchiere|kop glas|kubek szklanka|chávena copo
book|buch|livre|libro|libro|boek|książka|livro
school|schule|école|escuela|scuola|school|szkoła|escola
lightbulb idea|glühbirne idee lampe|ampoule idée|bombilla idea|lampadina idea|lamp idee|żarówka pomysł|lâmpada ideia
lamp|lampe|lampe|lámpara|lampada|lamp|lampa|candeeiro
light|licht|lumière|luz|luce|licht|światło|luz
flag|flagge fahne|drapeau|bandera|bandiera|vlag|flaga|bandeira
tag label|etikett schild|étiquette|etiqueta|etichetta|label|etykieta|etiqueta
bookmark|lesezeichen|marque-page signet|marcador|segnalibro|bladwijzer|zakładka|marcador
link|link verknüpfung|lien|enlace|collegamento|link koppeling|link łącze|ligação
share|teilen|partager|compartir|condividi|delen|udostępnij|partilhar
download|herunterladen|télécharger|descargar|scaricare|downloaden|pobierz|transferir descarregar
upload|hochladen|téléverser|subir|caricare|uploaden|prześlij|carregar
save content-save|speichern|enregistrer sauvegarder|guardar|salva|opslaan|zapisz|guardar
print printer|drucken drucker|imprimer imprimante|imprimir impresora|stampa stampante|printen printer|drukuj drukarka|imprimir impressora
copy|kopieren|copier|copiar|copia|kopiëren|kopiuj|copiar
undo|rückgängig|annuler|deshacer|annulla|ongedaan|cofnij|desfazer
redo|wiederholen|rétablir|rehacer|ripeti|opnieuw|ponów|refazer
refresh sync reload|aktualisieren neu laden|actualiser|actualizar|aggiorna|vernieuwen|odśwież|atualizar
eye view|auge ansicht sehen|œil voir|ojo ver|occhio vedere|oog bekijken|oko widok|olho ver
hand|hand|main|mano|mano|hand|ręka dłoń|mão
thumb-up|daumen gut like|pouce|pulgar|pollice|duim|kciuk|polegar
emoticon smile|smiley lächeln gesicht|sourire visage|sonrisa cara|sorriso faccia|glimlach gezicht|uśmiech buźka|sorriso cara
alert warning|warnung achtung|alerte avertissement|alerta aviso|avviso attenzione|waarschuwing|ostrzeżenie uwaga|alerta aviso
information|information info hinweis|information|información|informazione|informatie|informacja|informação
help question|hilfe frage|aide question|ayuda pregunta|aiuto domanda|hulp vraag|pomoc pytanie|ajuda pergunta
shield security|schild sicherheit schutz|bouclier sécurité|escudo seguridad|scudo sicurezza|schild beveiliging|tarcza bezpieczeństwo|escudo segurança
power|ein aus strom|alimentation|encendido|accensione|aan uit|zasilanie|ligar
battery|batterie akku|batterie|batería|batteria|batterij accu|bateria|bateria
wifi wireless|wlan funk|wifi|wifi|wifi|wifi|wifi|wifi
computer monitor laptop desktop|computer rechner bildschirm|ordinateur écran|ordenador computadora pantalla|computer schermo|computer beeldscherm|komputer ekran|computador ecrã
keyboard|tastatur|clavier|teclado|tastiera|toetsenbord|klawiatura|teclado
mouse|maus|souris|ratón|mouse|muis|mysz|rato
television|fernseher|télévision|televisión|televisione|televisie|telewizor|televisão
database|datenbank|base données|base datos|database|database|baza danych|base dados
server|server|serveur|servidor|server|server|serwer|servidor
chart graph|diagramm grafik statistik|graphique diagramme|gráfico|grafico|grafiek diagram|wykres|gráfico
table|tabelle|tableau|tabla|tabella|tabel|tabela|tabela
list|liste|liste|lista|elenco lista|lijst|lista|lista
clipboard|klemmbrett|presse-papiers|portapapeles|appunti|klembord|schowek|área transferência
note sticky|notiz zettel haftnotiz|note|nota|nota|notitie|notatka|nota
text|text|texte|texto|testo|tekst|tekst|texto
format|formatieren format|format mise en forme|formato|formato|opmaak|format|formatar
dog|hund|chien|perro|cane|hond|pies|cão
cat|katze|chat|gato|gatto|kat|kot|gato
bird|vogel|oiseau|pájaro|uccello|vogel|ptak|pássaro
fish|fisch|poisson|pez|pesce|vis|ryba|peixe
paw animal|tier pfote|animal patte|animal pata|animale zampa|dier poot|zwierzę łapa|animal pata
human-male man|mann|homme|hombre|uomo|man|mężczyzna|homem
human-female woman|frau|femme|mujer|donna|vrouw|kobieta|mulher
baby child|baby kind|bébé enfant|bebé niño|bambino|baby kind|dziecko|bebé criança
human-greeting|begrüßung hallo|salut bonjour|saludo hola|saluto ciao|groet hallo|cześć powitanie|olá saudação
handshake|handschlag|poignée|apretón|stretta|handdruk|uścisk|aperto
trophy|pokal trophäe|trophée coupe|trofeo copa|trofeo coppa|trofee beker|puchar trofeum|troféu taça
medal|medaille|médaille|medalla|medaglia|medaille|medal|medalha
crown|krone|couronne|corona|corona|kroon|korona|coroa
flash lightning|blitz|éclair|rayo|fulmine|bliksem|błyskawica|relâmpago
puzzle|puzzle|puzzle casse-tête|rompecabezas puzle|puzzle|puzzel|puzzle układanka|quebra-cabeças
dice|würfel|dé|dado|dado|dobbelsteen|kostka|dado
gamepad controller|spiel controller|manette jeu|mando juego|gioco controller|spel controller|gra pad|jogo comando
soccer football|fußball|football|fútbol|calcio|voetbal|piłka|futebol
basketball|basketball|basket|baloncesto|pallacanestro|basketbal|koszykówka|basquetebol
run walk|laufen rennen gehen|courir marcher|correr caminar|correre camminare|rennen lopen|bieg chodzić|correr andar
bed sleep|bett schlafen|lit dormir|cama dormir|letto dormire|bed slapen|łóżko spać|cama dormir
door|tür|porte|puerta|porta|deur|drzwi|porta
window|fenster|fenêtre|ventana|finestra|raam venster|okno|janela
office-building|gebäude büro|bâtiment bureau|edificio oficina|edificio ufficio|gebouw kantoor|budynek biuro|edifício escritório
briefcase|aktentasche koffer arbeit|mallette travail|maletín trabajo|valigetta lavoro|koffer werk|teczka praca|pasta trabalho
hospital medical|krankenhaus medizin arzt|hôpital médecin|hospital médico|ospedale medico|ziekenhuis dokter|szpital lekarz|hospital médico
pill medication|tablette medikament|pilule médicament|pastilla medicamento|pillola farmaco|pil medicijn|tabletka lek|comprimido medicamento
wrench tool hammer|werkzeug schraubenschlüssel hammer|outil clé marteau|herramienta llave martillo|strumento chiave martello|gereedschap sleutel hamer|narzędzie klucz młotek|ferramenta chave martelo
scissors cut|schere schneiden|ciseaux couper|tijeras cortar|forbici tagliare|schaar knippen|nożyczki wytnij|tesoura cortar
palette brush color|farbe pinsel palette|couleur pinceau palette|color pincel paleta|colore pennello tavolozza|kleur penseel palet|kolor pędzel paleta|cor pincel paleta
shape square circle triangle|form quadrat kreis dreieck|forme carré cercle triangle|forma cuadrado círculo triángulo|forma quadrato cerchio triangolo|vorm vierkant cirkel driehoek|kształt kwadrat koło trójkąt|forma quadrado círculo triângulo
grid|raster gitter|grille|cuadrícula|griglia|raster|siatka|grelha
filter|filter|filtre|filtro|filtro|filter|filtr|filtro
sort|sortieren|trier|ordenar|ordina|sorteren|sortuj|ordenar
menu|menü|menu|menú|menu|menu|menu|menu
dots more|mehr punkte|plus points|más puntos|altro punti|meer punten|więcej kropki|mais pontos
target|ziel zielscheibe|cible objectif|objetivo diana|obiettivo bersaglio|doel|cel|alvo objetivo
flag-checkered|ziel ziellinie|arrivée|meta|traguardo|finish|meta|meta
compass|kompass|boussole|brújula|bussola|kompas|kompas|bússola
thermometer|thermometer temperatur|thermomètre température|termómetro temperatura|termometro temperatura|thermometer temperatuur|termometr temperatura|termómetro temperatura
lightning-bolt|blitz energie|énergie|energía|energia|energie|energia|energia
recycle|recycling|recyclage|reciclaje|riciclo|recycling|recykling|reciclagem
umbrella|schirm|parapluie|paraguas|ombrello|paraplu|parasol|guarda-chuva
glasses|brille|lunettes|gafas|occhiali|bril|okulary|óculos
tshirt-crew clothes|kleidung hemd|vêtement chemise|ropa camisa|vestiti maglietta|kleding shirt|ubranie koszulka|roupa camisola
bag|tasche|sac|bolsa|borsa|tas|torba|saco
package box|paket kiste karton|colis boîte carton|paquete caja|pacco scatola|pakket doos|paczka pudełko|pacote caixa
cake birthday|kuchen geburtstag|gâteau anniversaire|pastel cumpleaños|torta compleanno|taart verjaardag|tort urodziny|bolo aniversário
party-popper celebration|party feier|fête|fiesta|festa|feest|impreza|festa
pizza|pizza|pizza|pizza|pizza|pizza|pizza|piza
fruit apple|obst apfel|fruit pomme|fruta manzana|frutta mela|fruit appel|owoc jabłko|fruta maçã
beer|bier|bière|cerveza|birra|bier|piwo|cerveja
wine|wein|vin|vino|vino|wijn|wino|vinho
silverware cutlery|besteck|couverts|cubiertos|posate|bestek|sztućce|talheres
rocket-launch start|start|départ lancement|lanzamiento|lancio|lancering|start|lançamento
robot|roboter|robot|robot|robot|robot|robot|robô
bug|käfer fehler|bogue insecte|error insecto|bug insetto|insect|błąd robak|erro inseto
code|code programmieren|code programmer|código programar|codice programmare|code programmeren|kod programować|código programar
console terminal|konsole|console|consola|console|console|konsola|consola
web|web internet|web internet|web internet|web internet|web internet|sieć internet|web internet
github|github|github|github|github|github|github|github
history|verlauf|historique|historial|cronologia|geschiedenis|historia|histórico
lock-open|entsperren offen|déverrouiller|desbloquear|sbloccare|ontgrendelen|odblokuj|desbloquear
rotate|drehen|pivoter tourner|girar rotar|ruotare|draaien|obróć|rodar
fullscreen|vollbild|plein écran|pantalla completa|schermo intero|volledig scherm|pełny ekran|ecrã inteiro
crop|zuschneiden|recadrer|recortar|ritagliare|bijsnijden|przytnij|recortar
attachment paperclip|anhang büroklammer|pièce jointe trombone|adjunto clip|allegato graffetta|bijlage paperclip|załącznik spinacz|anexo clipe
pin|anheften pinnen|épingler|fijar|fissare|vastzetten|przypnij|fixar
cursor pointer|zeiger mauszeiger|curseur pointeur|cursor puntero|cursore puntatore|cursor aanwijzer|kursor wskaźnik|cursor ponteiro
gesture-tap touch|tippen berühren|toucher|tocar|toccare|tikken aanraken|dotknij|tocar
fingerprint|fingerabdruck|empreinte|huella|impronta|vingerafdruk|odcisk|impressão digital
qrcode|qr-code|code qr|código qr|codice qr|qr-code|kod qr|código qr
barcode|strichcode barcode|code-barres|código barras|codice barre|streepjescode|kod kreskowy|código barras
ticket|ticket eintrittskarte|billet|entrada billete|biglietto|kaartje ticket|bilet|bilhete
cards playing|spielkarten karten|cartes|cartas|carte|kaarten|karty|cartas
chess|schach|échecs|ajedrez|scacchi|schaak|szachy|xadrez
car-wash clean broom|putzen besen sauber|nettoyer balai|limpiar escoba|pulire scopa|schoonmaken bezem|sprzątać miotła|limpar vassoura
thumb-down|daumen runter schlecht|pouce bas|pulgar abajo|pollice giù|duim omlaag|kciuk w dół|polegar baixo
vote ballot|wahl abstimmung|vote|voto votación|voto|stemmen|głosowanie|voto votação
church|kirche|église|iglesia|chiesa|kerk|kościół|igreja
castle|burg schloss|château|castillo|castello|kasteel|zamek|castelo
mountain hiking|berg wandern|montagne randonnée|montaña senderismo|montagna escursione|berg wandelen|góra wędrówka|montanha caminhada
beach island|strand insel|plage île|playa isla|spiaggia isola|strand eiland|plaża wyspa|praia ilha
city|stadt|ville|ciudad|città|stad|miasto|cidade
road|straße|route rue|carretera calle|strada|weg straat|droga ulica|estrada rua
parking|parken parkplatz|parking stationnement|aparcamiento|parcheggio|parkeren|parking|estacionamento
gas-station fuel|tankstelle benzin|essence carburant|gasolina|benzina|tankstation benzine|paliwo stacja|gasolina combustível
lightbulb-on|einfall|astuce|bombilla encendida|intuizione|inval|olśnienie|lâmpada acesa
`

function rows(table) {
  return table
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => line.split('|').map((cell) => cell.trim()))
}

/**
 * What the icon index holds per language: the names of the categories in the
 * order of `categories`, English where a category has no line, and the words
 * with the English words they lead to.
 */
export function iconTranslations(categories) {
  const names = new Map(rows(CATEGORIES).map(([en, ...rest]) => [en, rest]))
  const words = rows(WORDS)
  return Object.fromEntries(
    WORD_LANGUAGES.map((language, column) => [
      language,
      {
        categories: categories.map(
          (category) => names.get(category)?.[column] || category,
        ),
        words: words.flatMap(([english, ...rest]) =>
          (rest[column] ?? '')
            .split(' ')
            .filter(Boolean)
            .map((word) => [word, english.split(' ')]),
        ),
      },
    ]),
  )
}

/** The categories that have no line in `CATEGORIES`, or a line without every language. */
export function untranslatedCategories(categories) {
  const names = new Map(rows(CATEGORIES).map(([en, ...rest]) => [en, rest]))
  return categories.filter((category) => {
    const line = names.get(category)
    return (
      line === undefined || WORD_LANGUAGES.some((_, column) => !line[column])
    )
  })
}
