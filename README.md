# Titan Studio

Editor de apartament pentru desktop și mobil. Interfața principală este construită în React și TypeScript. Three.js gestionează geometria și navigarea. Aplicația rulează în browser, fără serviciu de autentificare sau bază de date.

## Pe un alt calculator

Instalează Git, Node.js 24 și npm. Rulează comenzile într-un terminal.

```sh
git clone https://github.com/aethere92/titan-studio.git
cd titan-studio
npm ci
npm start
```

Deschide `private/studio.html` în Edge sau Chrome. Repetă `npm start` după schimbările de cod și reîncarcă pagina. Aceasta este o copie pentru dezvoltare, fără parolă sau partajare prin link. Poți importa și exporta proiecte JSON. Comanda `git pull --ff-only` aduce actualizările de pe GitHub. Dacă se schimbă dependențele, repetă `npm ci`.

## Publicare pe GitHub Pages

[Site](https://aethere92.github.io/titan-studio/) · [Publicări](https://github.com/aethere92/titan-studio/actions/workflows/pages.yml) · [Secrete Actions](https://github.com/aethere92/titan-studio/settings/secrets/actions)

La fiecare push pe main, GitHub Actions instalează dependențele, verifică dimensiunile catalogului și tipurile TypeScript, compilează și criptează aplicația. GitHub Pages primește numai conținutul directorului dist. Configurarea este în `.github/workflows/pages.yml`. În Settings → Pages, sursa trebuie să fie GitHub Actions. Verifică schimbările de cod înainte de integrarea pe main, mai ales scripturile de build care au acces la secret.

Pentru a schimba parola, actualizează secretul de repository `STUDIO_PASSWORD` din Settings → Secrets and variables → Actions. Folosește o parolă unică de minimum 16 caractere. Apoi mergi la Actions → Titan Studio Pages → Run workflow și alege main. Modificarea secretului singură nu declanșează un build. Dacă lipsește, publicarea se oprește. Parola nu se descarcă prin Git. Trimite parola separat, printr-un canal privat.

## Teste locale

```sh
npm run build
npm test
node tests/catalog.cjs
node tests/sharing.cjs
node tests/transition.cjs
node tests/navigation.cjs
node tests/mobile.cjs
node tests/mobile-controls.cjs
```

La primul build local, dacă nu ai setat variabila STUDIO_PASSWORD, se generează o parolă în `private/password.txt`. Fișierul local nu schimbă secretul de pe GitHub. Deschide `dist/index.html` pentru a testa accesul. Linkurile create din acest fișier țintesc site-ul public și pot fi deschise acolo numai dacă parolele coincid. Testele Playwright folosesc Edge și salvează capturi în private/. Directoarele private, node_modules și dist rămân în afara Git-ului.

## Ce protejează parola

**Sursele sunt publice.** Planul, dimensiunile, modelele și dotările incluse în proiect pot fi văzute și rulate de orice persoană. Parola protejează accesul prin pagina publicată și conținutul linkurilor de partajare. Evită adăugarea adreselor, fotografiilor personale, exporturilor din editor sau a fișierelor cu parole în Git.

Fișierul de publicare conține o pagină de acces publică și aplicația comprimată și criptată cu AES-256-GCM. Cheia se derivă local cu PBKDF2-SHA256, 600 000 de iterații, salt aleatoriu de 16 octeți și IV de 12 octeți. Fișierul criptat poate fi descărcat și încercat offline, deci păstrează o parolă aleatorie. Fiecare persoană care o cunoaște poate copia conținutul deblocat. Schimbarea parolei nu revocă accesul la copii sau la versiunile publicate anterior. Pentru revocare individuală este nevoie de un serviciu de autentificare.

Configurațiile create de utilizator sunt în localStorage, necriptate, pe dispozitivul și originea browserului respectiv. Blocarea paginii nu șterge datele locale. Evită dispozitivele comune și alte aplicații în care nu ai încredere pe aceeași origine. Exporturile JSON sunt necriptate. Exportă configurațiile din aplicația veche și importă-le în Proiecte, apoi salvează-le sub un nume. Datele locale nu se transferă automat între fișier și site.

## Amenajări și colaborare

În Proiecte scrie un nume și alege „Salvează în Amenajări”. Variantele apar în „Amenajările mele”, deasupra preseturilor, atât în tur, cât și în Proiecte. Poți actualiza varianta activă sau salva separat o copie. În „Gestionare și fișiere” poți redenumi, șterge, exporta și importa.

„Creează link” trimite o copie criptată a stării curente, inclusiv piesele adăugate, pozițiile, finisajele și bucătăria. Persoana care deschide linkul îl poate salva, modifica și trimite înapoi cu un nou link. Nu există sincronizare în timp real. Pentru a compara modificările, deschide răspunsul în browserul de unde ai trimis proiectul original. Browserul păstrează baza ultimelor 20 de linkuri generate. Comparația folosește ultima salvare locală a variantei inițiale. Conflictele sunt debifate inițial. Salvează rezultatul separat. Pentru configurații incompatibile sau prea mari, folosește o copie sau un export JSON.

Schimbarea parolei face linkurile vechi incompatibile cu noua versiune. Înainte de schimbare salvează local variantele primite. Salvările din browser nu se transferă prin Git.

## Editor

Mobilier deschide catalogul. Poți căuta după model sau dimensiuni și filtra după magazin, categorie și lățime maximă în centimetri. Linkul de sub miniatură deschide fișa produsului. Un clic pe model încearcă să-l așeze în apropierea centrului vederii sau în fața camerei. Dacă spațiul este aglomerat, verifică suprapunerile și ajustează poziția. Sunt disponibile maximum opt exemplare din fiecare model. Cotele modelelor noi sunt orientative. Verificările folosesc amprente în plan și nu garantează accesul la uși sau montajul.

În tur folosește WASD și clic dreapta cu tragere. Selectează o piesă pentru mutare, R pentru rotire cu 45° și H pentru vizibilitate. Ctrl+Z, Ctrl+Y și Ctrl+S controlează istoricul și salvarea. Gata închide editorul fără să salveze automat.

## Organizare

- src/ui conține componentele React, CSS Modules, starea interfeței, stilurile comune și panourile HTML pentru detaliile camerelor.
- src/scene conține planul, materialele, mobilierul și iluminarea Three.js.
- src/editor gestionează selecția 3D, transformările, istoricul și configurațiile.
- src/catalog conține definițiile parametrice, previzualizările și algoritmul de poziționare. Păstrează identificatorii produselor pentru compatibilitate.
- src/main.js coordonează camerele și motorul 3D.
- assets conține resursele originale, inclusiv planul și modelele preluate din proiectul personal. Verifică drepturile de redistribuire înainte de publicare.
- access, scripts și tests conțin pagina de acces, compilarea și testele Playwright.

## Navigare și finisaje

Turul virtual începe în sufragerie. Pe telefon, deschide meniul din stânga sus. Rotița sau gestul de apropiere cu două degete schimbă unghiul vizual între 38 și 108 grade. În Instrumente găsești mobilierul, biroul, ușa balconului și comenzile pentru biblioteci.

„Amenajare” este același selector în fiecare cameră. Preseturile sufrageriei păstrează bucătăria și finisajele. Înainte de a înlocui pozițiile modificate ale pieselor din preset, aplicația cere confirmarea. Alegerea unei amenajări salvate încarcă proiectul complet. În bucătărie poți alege Clasică sau Japandi · Stejar. Ambele păstrează electrocasnicele și culoarul dintre blaturi. Blatul se poate schimba și separat.

Finisajele includ 24 de mostre de parchet, 24 de gresie, 28 de faianță și 28 de vopsea. În Finisaje atinge podeaua sau un perete. Lista permite alegerea suprafețelor mascate de piese. Nordul corespunde părții de sus a planului. Aceeași alegere se aplică segmentelor coplanare ale peretelui din camera aleasă. Materialele sunt simulări. La rotirea liberă, verificarea coliziunilor și alinierea folosesc dreptunghiul exterior paralel cu axele planului.


## Deplasare și măsurare

În Tur virtual, activează „Mers la clic” și alege o zonă liberă a podelei. Deplasarea ocolește obstacolele din plan. Esc sau tastele de deplasare opresc traseul. Pe telefon, dezactivează mersul la clic înainte să selectezi mobilierul prin atingere.

„Măsoară” este disponibil în toate cele trei moduri. Alege primul punct, mută cursorul sau glisează cu degetul pentru a vedea distanța, apoi fixează al doilea punct. Rezultatul include lungimea segmentului în spațiu, distanța în plan și diferența de nivel. O nouă apăsare începe următoarea măsurătoare. Închide cu X sau Esc. Punctele se fixează pe suprafețele vizibile, inclusiv pe mobilier. Distanțele descriu geometria afișată în model. Verifică dimensiunile reale înainte de comenzi.

În Model 3D, „Pereți” reglează înălțimea vizibilă între 10 și 260 cm. Butonul de resetare reactivează modul automat în funcție de unghiul camerei. Reglajul este local vizual și nu schimbă construcția, turul virtual sau amenajările salvate.

## Mobilier și verificări mobile

Pe ecran tactil, atinge piesa în tur pentru a o selecta. Trage obiectul selectat pentru mutare sau glisează pe restul imaginii pentru a naviga. Poți schimba sensul gesturilor, activa harta sau ascunde săgețile din Instrumente. Din editor poți alege o piesă și din lista Obiect. În cazul unei suprapuneri, butonul de sub numele piesei permite ascunderea obiectului care o blochează. Anulează restabilește vizibilitatea.

Fișierul src/catalog/retail.json păstrează dimensiunile exterioare în centimetri și linkurile IKEA și JYSK România. Codul din retail.js generează modele orientative. Forma, nuanța, poziția șezlongului și piesele interioare sunt aproximări. Canapelele extensibile sunt reprezentate strânse. Contactul la unghiuri oblice folosește dreptunghiuri aliniate cu axele planului.

După schimbarea geometriei sau a listei de produse, rulează «node scripts/previews.cjs» înainte de compilare. Miniaturile WebP sunt incluse în aplicație. Testele suplimentare se rulează cu «node tests/catalog.cjs», «node tests/transition.cjs», «node tests/mobile.cjs» și «node tests/mobile-controls.cjs». Verificările tactile folosesc emularea mobilă din Microsoft Edge.
