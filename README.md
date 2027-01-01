# Titan Studio

Planul apartamentului în 2D, 3D și tur virtual, cu editor de mobilier și amenajări pe camere.

```sh
npm ci
npm run dev        # dezvoltare
npm run build      # dist/, site static
npm run preview    # versiunea construită, mai rapidă decât dev
npm test           # geometrie, așezare, partajare
npm run test:e2e   # aplicația reală în Edge; cere „npm run preview -- --port 4179” pornit
node e2e/gpu.mjs   # cadre pe secundă pe placa video; --soft fără ea
node e2e/load.mjs  # timpi de încărcare
npm run thumbs     # reface imaginile din catalog după schimbarea produselor sau modelelor
```

Folosește Node.js 24. Pe un calculator nou, clonează proiectul cu `git clone https://github.com/aethere92/titan-studio.git` și intră în folderul `titan-studio` înainte de comenzile de mai sus.

## Biblioteca de obiecte și șabloane

În **Obiecte → Catalog**, apasă pe imagine pentru previzualizarea 3D și pe **+** pentru a adăuga. Pe calculator poți trage imaginea direct în scenă. Pentru serii de piese, activează **Adaugă mai multe**. Favoritele și ultimele 30 de produse folosite rămân în browser.

Caută după nume, brand, o dimensiune exactă precum `80 cm` sau dimensiuni în ordinea lățime × adâncime × înălțime, de exemplu `80x28`. În **Filtre** poți combina sursa cu categoria, brandul și dimensiunile maxime. Pe telefon glisează bara de sus pentru a regla înălțimea panoului.

În **Obiecte → Import**, selectează un model static GLB 2.0 cu texturi incluse, simplu sau comprimat cu Meshopt. Limita este de 8 MiB și 300.000 de triunghiuri. Rotește modelul pentru a-l verifica și a alege miniatura, apoi reglează scara. Baza trebuie să aibă între 1 și 800 cm pe fiecare latură, iar înălțimea cel mult 500 cm. Verificarea vizuală este o etapă din interfață, fără aprobare umană separată pe server.

**Salvează local și adaugă** plasează obiectul într-un proiect local. Importurile private rămân în IndexedDB în browserul respectiv, inclusiv după deconectare. Într-un proiect cloud le poți salva pe dispozitiv, dar pentru plasare trebuie întâi publicate. Le poți redeschide din **Import** sau din meniul ⋯ al modelului local. Publicarea cere o nouă verificare 3D. Modelele deja publicate rămân copii fixe. Linkurile și proiectele păstrează referința, nu includ fișierul. Când modelul lipsește, apare volumul simplificat.

**Publică pentru toți** adaugă modelul și miniatura în catalog. În **Amenajări → Inspirație → Publică**, șablonul include obiectele camerei active, inclusiv cele ascunse, finisajele și cotele planului pentru adaptarea la alte dimensiuni. Șabloanele apar automat ca opțiuni pentru toate conturile, fără a înlocui camerele proiectelor. Publicările sunt copii fixe. Nu există încă retragere din interfață.

Aplică migrarea `20270101000200_shared_library.sql` după migrările anterioare. Conturile din `titan.creators` pot publica, iar toate conturile autentificate pot citi biblioteca. Lista se actualizează la conectare, la revenirea în fereastră, la reconectare și o dată pe minut cât timp fila e vizibilă. Fișierele GLB se descarcă la cerere. Testele `npm run test:library` folosesc date simulate, iar `supabase/tests/access.sql` verifică separat permisiunile.

## Proiecte comune în Supabase

Integrarea este opțională. Pentru o instalare nouă, aplică în ordine fișierele din `supabase/migrations/` într-un proiect Supabase dedicat. Creează conturile confirmate din Authentication. Pentru fiecare persoană care poate crea proiecte, rulează în SQL Editor, înlocuind UUID-ul cu cel din Authentication.

```sql
insert into titan.creators (user_id) values ('<UUID>') on conflict do nothing;
```

În `.env.local` setează cele două valori publice din Connect și repornește Vite.

```dotenv
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Pentru Pages, adaugă aceleași valori în GitHub Actions → Variables la nivelul repository-ului. Nu include tokenuri personale, parole sau chei de administrare în variabilele Vite. Fără cele două valori, aplicația funcționează local. Versiunea Pages solicită ambele variabile la compilare. Folosește conturi Supabase individuale, cu înregistrarea publică dezactivată.

1. Autentifică-te din pagina de intrare sau alege **Continuă local** pentru proiectele din browser. La deschiderea într-o filă nouă, utilizatorii conectați văd pagina **Proiecte**. La reîncărcare se reia proiectul deschis. În editor, butonul cu dosar revine la proiecte.
2. **Proiect nou** pornește de la apartamentul gol, schiță sau exemplul mobilat. Un proiect nou se salvează implicit în cloud, privat. Poți alege explicit stocarea locală. În **Pe dispozitiv** găsești configurațiile existente din acest browser. **Copiază în cloud** transferă o copie a tuturor amenajărilor și punctelor de revenire numite.
3. Deschide numele proiectului → **Gestionează accesul** și adaugă adresa unui cont confirmat. Colaboratorul îl găsește în **Partajate cu mine**. Proprietarul poate retrage accesul. Copiile deja descărcate rămân pe dispozitive.
4. Editările se salvează după terminarea gestului. Realtime anunță versiunile noi. Fiecare dispozitiv își păstrează camera și instrumentele. Schimbarea amenajării active se vede la toți membrii. Primirea modificărilor altcuiva resetează Anulează/Refă ca să nu rescrie aceste modificări.
5. Cât timp aplicația este încărcată și sesiunea este activă, poți continua fără rețea folosind copiile proiectelor deschise anterior. Browserul păstrează ultima versiune sincronizată în IndexedDB și editările în așteptare în localStorage, în clar, separat pe cont. Evită dispozitivele comune. Proiectul deschis se sincronizează la reconectare. Dacă ai ieșit din editor, redeschide proiectul marcat cu **Editări nesincronizate**. Proiectele create offline rămân locale până când alegi să le copiezi.
6. La conflict, salvează o copie locală și redeschide proiectul comun. Din **Istoric comun** poți recupera separat oricare dintre ultimele 100 de versiuni. **Vezi** afișează planul. **Deschide ca proiect local** închide editorul cloud și păstrează o copie separată în **Pe dispozitiv**.
7. Proprietarii și editorii pot redenumi proiectul din lista de proiecte. Doar proprietarul îl poate muta în **Coș**, restaura sau șterge definitiv. Restaurarea păstrează colaboratorii și istoricul. Pentru o instalare existentă, aplică migrarea `20270101000100_project_trash.sql` înainte de a publica interfața.

Pe touchpad, glisează cu două degete pentru a deplasa planul, a roti vederea 3D sau a privi în jur în tur. În 3D, ține Alt în timp ce glisezi pentru a deplasa camera fără rotire. Apropie sau depărtează degetele pentru zoom.

`npm run test:projects` verifică fluxurile din Edge și WebKit cu răspunsuri Supabase simulate, fără conturi reale. Necesită Edge și `npx playwright-core install webkit`.

Rulează `supabase/tests/access.sql` într-o bază de test cu schema instalată. Testele folosesc conturi fictive într-o tranzacție anulată la final.

## Publicare pe GitHub Pages

[Aplicația](https://aethere92.github.io/titan-studio/) se publică la fiecare push pe `main`. [GitHub Actions](https://github.com/aethere92/titan-studio/actions/workflows/pages.yml) rulează testele, verifică TypeScript și generează pachetul cu `npm run build:pages`. Se publică pachetul static din `private/pages-build/`. Autentificarea în Supabase controlează accesul la proiectele din cloud. Editorul local, planul și resursele sunt publice. Datele din browser, exporturile JSON și copiile noi trimise prin link sunt necriptate. Pentru proiecte private folosește **Gestionează accesul**. La deschiderea unui link vechi v2, introdu vechea parolă comună pentru decriptare locală.

Din avatar → **Schimbă parola**, fiecare utilizator își poate modifica propria parolă. Pentru **Ai uitat parola?**, configurează URL-ul Pages și originile locale exacte în Authentication → URL Configuration. Livrarea prin serviciul implicit Supabase este limitată la membrii echipei Supabase. Pentru alte adrese este necesar un serviciu SMTP sau o resetare administrativă.

Pentru testare locală rulează `npm run build:pages`, apoi `npm run test:pages`. Cu Edge și WebKit instalate, `npm run test:viewport` verifică zona vizibilă pe mobil, iar `npm run test:layouts` verifică amenajările și partajarea.

## Structură

- `src/model`: casa și regulile, fără interfață. `sketch.ts` este singurul loc cu cotele din schiță, în milimetri. Pereții, etichetele, 3D-ul și coliziunile se calculează din el.
- `src/catalog`: produse, dimensiuni și forme pentru plan. Modelele 3D din `src/scene/detail` sunt folosite și la generarea miniaturilor.
- `src/cloud` — conturi, sincronizare și reconcilierea modificărilor.
- `src/state`: variante, undo, salvare locală, linkuri.
- `public/models`: modele detaliate, comprimate cu `node scripts/models.mjs <folder>`. Se încarcă doar când apar în variantă; până atunci se vede forma simplă.
- `src/scene/Renderer.tsx`: în mișcare desenează o imagine rapidă, în repaus adună câteva cadre pentru umbre moi și margini netede, apoi se oprește.
- `src/state/setups.ts`: amenajările pe camere (poziții în mm). Testele verifică pentru fiecare că încape, nu blochează uși și se poate circula.
- `src/plan` (SVG), `src/scene` (Three.js), `src/ui` (React și Radix).

## Configurații și amenajări

În meniul din stânga sus, fiecare configurație reprezintă un apartament complet. „Copiază apartamentul actual” creează o configurație independentă din camerele active. Cotele apartamentului rămân comune.

În **Amenajări**, alege camera. „Amenajare nouă” pornește de la camera activă, de la o cameră goală sau de la camera unei alte configurații. Obiectele și finisajele se salvează în amenajarea activă a camerei. Baia include degajamentul. Poziția centrului piesei stabilește camera de care aparține.

- **Inspirație** deschide o previzualizare temporară. „Revino” sau Esc o închide. „Salvează ca nouă” păstrează o copie editabilă.
- În **Opțiuni obiect** (⋯), bifează „Dețin piesa” pentru a putea păstra obiectul la previzualizare. „Blochează poziția” împiedică mutarea, rotirea, redimensionarea și ștergerea. Șabloanele păstrează piesele blocate.
- Meniul fiecărei amenajări permite duplicarea, redenumirea, marcarea ca favorită, partajarea, ștergerea și accesul la istoric. Se păstrează până la 12 versiuni automate anterioare pe amenajare, grupate la intervale de un minut. Punctele de revenire denumite se păstrează separat.
- „Trimite camera” include doar obiectele și finisajele camerei selectate, împreună cu planul. „Trimite” și „Descarcă fișier” includ configurația activă a întregului apartament. Istoricul și amenajările inactive rămân în browser. Linkurile locale sunt necriptate.

Datele sunt locale fiecărui browser și fiecărei origini. Aplicația citește variantele Opus din `titan-studio.v2` la prima pornire și scrie separat în `titan-studio.v3`. Cheia veche rămâne intactă. Pentru transfer între GitHub Pages și localhost, folosește „Descarcă fișier”, apoi „Deschide fișier” și „Salvează la mine”.

Aplicația de pe [design-vechi](https://github.com/aethere92/titan-studio/tree/design-vechi) folosește un alt format de date. Versiunea Opus păstrează salvările vechi în browser fără a le importa. Linkurile vechi de forma `#proiect=` și exporturile vechi se deschid cu aplicația de pe acea ramură.

## Tur pe ecran complet

În **Tur** sau în **Split** cu turul activ, apasă pictograma cu patru colțuri de lângă „Trimite”. Mergi cu joystickul, tastele sau apăsând pe podea. Butonul din dreapta sus sau Esc readuce panourile și selecția. Modul extins se activează manual după reîncărcarea paginii.

Pe iPhone, turul umple zona vizibilă a filei. Pentru a elimina barele Safari, folosește **Partajați → Adăugați la ecranul principal**, activează **Deschideți ca aplicație web** și pornește Titan Studio din pictogramă. [Instrucțiunile Apple](https://support.apple.com/ro-ro/guide/iphone/iphea86e5236/ios) descriu și cum poți adăuga opțiunea în meniul de partajare. Dacă amenajările din Safari lipsesc în aplicația de pe ecranul principal, transferă-le prin „Descarcă fișier” și „Deschide fișier”.

Pentru verificarea în Edge și WebKit touch, rulează `npm run build:pages` și apoi `npm run test:fullscreen`. Testul simulează lipsa accesului la ecran complet nativ, redimensionarea zonei vizibile și deschiderea de pe ecranul principal.

## Editare și vizualizare

- **Opțiuni obiect → Selectare multiplă** apare după selectarea unei piese. Atinge piesele pe care vrei să le adaugi sau să le scoți din selecție. Pe calculator poți folosi și Shift + clic. În Tur activează mai întâi „Selectează obiecte cu click”. Trage orice piesă selectată sau folosește săgețile pentru a deplasa grupul. O piesă blocată împiedică mutarea întregului grup.
- **Înlocuiește** deschide catalogul pentru o singură piesă. Se păstrează centrul, distanța de la podea și unghiul. Noua piesă vine cu dimensiunile și aspectul ei. Verifică eventualele suprapuneri în inspector.
- **Ora zilei** se schimbă în 3D, Tur și Split, din butonul cu soare sau lună. Lumina este simulată, fără calibrare după orientarea geografică și dată.
- **Finisaje** oferă 18 opțiuni pentru gresie și 27 pentru faianță. Dimensiunile de pe mostre sunt lățimea și înălțimea sau adâncimea plăcii. Planul desenează rosturile pardoselii la scară. Texturile sunt ilustrative.
- **Balconul** are patru panouri vitrate. În Dimensiuni poți corecta înălțimea parapetului estimată la 100 cm. Cheia veche `railH` se păstrează.
- La reîncărcare, fila recuperează vederea, camera virtuală, ora, instrumentele, selecția și, în limita spațiului disponibil, istoricul Undo/Redo. Această stare folosește `sessionStorage`. Nu intră în linkul partajat și nu salvează parola. Gesturile neterminate și traseul de mers se opresc la reîncărcare.

## Editare și verificarea spațiului

- Pe telefon, atinge sau glisează bara de sus a panoului pentru a schimba înălțimea. Triunghiul deschide lista de avertismente. Secțiunile deschise se păstrează în browser.
- În **Transformare**, trage orizontal de unghi cu mouse-ul sau introdu o valoare. Rotița ajustează doar câmpul activ. Pentru modelele GLB importate, dimensiunile sunt legate implicit. Folosește butonul cu lanț pentru reglaje independente.
- În **Poziție și distanțe**, selectează o valoare pentru a evidenția obstacolul în plan sau în 3D. În Tur și 3D, direcțiile urmează privirea și se raportează la cea mai apropiată axă a planului. În Plan și Split, direcțiile rămân cele din plan. În **Aliniere**, alege suportul sau camera ca reper. Pentru mai multe piese poți alege una dintre ele ca reper.

- În **Obiecte → În proiect** poți selecta mai multe piese, filtra după stare și localiza o piesă în scenă. Din meniul ⋯ poți redenumi, bloca sau șterge piese și grupuri. Numele se păstrează în proiect și în linkurile partajate. O piesă ascunsă rămâne salvată și partajată, dar nu ocupă loc în simulare.
- În Plan și 3D folosește **Selectează prin dreptunghi** pentru piesele încadrate complet. În plan merge și Shift + tragere dintr-un loc liber. **Grupează** (Ctrl/Cmd+G) leagă selecția. **Degrupează** (Ctrl/Cmd+Shift+G) o desface. **Șterge grupul** sau Delete șterge toate piesele grupului, inclusiv cele ascunse. Undo le restaurează împreună. **De la podea** indică distanța până la baza celei mai joase piese. Poți ridica întregul grup și cu mânerul Z din **Axe 3D**. Alinierea folosește axele planului și marginile exterioare ale grupurilor. Spațierea egală păstrează capetele fixe.
- **Duplică** adaugă imediat o copie. **Copiază** (Ctrl/Cmd+C) păstrează selecția în fila curentă cât timp schimbi amenajarea. Folosește **Obiecte → Lipește** sau Ctrl/Cmd+V pentru inserare.
- Trage aparatele pe un blat compatibil. Piesele sprijinite pe el îl urmează când îl muți, rotești sau îi schimbi înălțimea. Alt suspendă fixarea automată. În **Axe 3D**, X și Y se fixează pe pereți și muchii, iar Z pe podea și suprafețele pieselor suprapuse în plan. Doar axa trasă se modifică. Pasul este de 1 cm sau de 1 mm cu Alt, fără fixare automată.
- **Verifică → Utilizare** arată curse estimate. Deschiderile ușilor sunt simulate până la 90°. Pentru birou se presupune o înălțime finală de 125 cm. Volumele folosesc amprente simplificate și pot semnala inclusiv interferențe între două piese folosite simultan.
- **Verifică → Circulație** estimează pe o grilă de 5 cm unde poate ajunge din hol un disc cu diametrul de 50 cm. Verde indică minimum 80 cm disponibili local. Rezultatul se recalculează la finalul tragerii. Aceste praguri sunt orientative.
- **Opțiuni obiect → Privește** intră în Tur la nivelul ochilor. În **Verifică** poți regla înălțimea pentru statul în picioare. Folosește **Ridică-te** sau începe să mergi pentru a ieși din poziția așezată.

După `npm run build:pages`, `npm run test:editor` verifică fluxurile editorului în Edge și WebKit tactil.

## Repere pentru obiectele din catalog

Modele 3D orientative, cu dimensiuni editabile în Transformare. Valorile sunt în cm, în ordinea lățime × adâncime × înălțime. Verifică modelul exact, cablurile, accesul și spațiul de funcționare înainte de a comanda mobilier.

| Reper | Dimensiuni în scenă | Observații |
| --- | --- | --- |
| [Sky-Watcher Classic 200P](https://www.bhphotovideo.com/c/product/1675299-REG/sky_watcher_s11610_classic_200p_dobsonian.html/specs) | 52 × 52 × 125 | Tub de 109,2 × Ø 23,9 cm. Suportul și înălțimea totală sunt estimate în poziție verticală. |
| Leagăn suspendat | 105 × 105 × 200 | Estimare după fotografie, fără balans. |
| Stativ cu patru chitare | 90 × 51 × 112 | Estimare cu trei chitare acustice și una electrică. |
| [Audio-Technica AT-LP120-USB](https://docs.audio-technica.com/us/p52120_01_at_lp120_usb_om.pdf#page=10) | 45 × 35,2 × 15,7 | Capac închis. |
| [Sony CDP-XE370](https://www.opweb.de/pdf/sony--cdp-xe370--service--ID11621.pdf#page=1) | 43 × 29 × 9,5 | Exemplu de CD player. |
| [PlayStation 5](https://blog.playstation.com/2020/11/09/ps5-the-ultimate-faq/) | 10,4 × 26 × 39 | Model original cu disc, vertical, fără soclu. |
| [DF64 Gen 2](https://df64coffee.com/products/df64-gen-2-single-dose-coffee-grinder) | 13 × 22,5 × 30 | Varianta cu burduf. |
| [Lelit Anna PL41TEM](https://www.lelit.com/product/anna-pl41tem/) | 23 × 38 × 34 | Portafiltru orientat în față. |
| [Samsung MS23K3513AK/OL](https://www.samsung.com/ro/microwave-ovens/solo/mwo-ms23k3513akol/) | 48,9 × 37,4 × 27,5 | Exemplu de cuptor de 23 L. |
| [MasterPRO Dual](https://manuals.plus/asin/B09TB2L4HP.pdf#page=9) | 38,4 × 37,4 × 30,8 | Gabarit aproximativ pentru modelul din fotografie. |
| [Bambu Lab A1](https://cdn1.bambulab.com/documentation/quick-start-f507128172bdf/Quick%20start%20guide%20-%20A1%20combo-EN.pdf#page=30) | 38,5 × 41 × 43 | Fără AMS Lite, bobină, cursa patului și degajarea cablului. |

Pentru a regenera doar unele miniaturi rulează, de exemplu, `npm run thumbs -- bambu-a1 masterpro-dual`. Pentru testele de reîncărcare, selecție, înlocuire, finisaje și adăugare din catalog rulează `npm run test:workspace` după `npm run build:pages`.
