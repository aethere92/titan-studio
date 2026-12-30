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

## Publicare pe GitHub Pages

[Aplicația](https://aethere92.github.io/titan-studio/) se publică la fiecare push pe `main`. [GitHub Actions](https://github.com/aethere92/titan-studio/actions/workflows/pages.yml) rulează testele, verifică TypeScript și generează pachetul cu `npm run build:pages`. Numai fișierul criptat din `private/pages-build/` ajunge pe Pages. Compilarea obișnuită din `dist/` rămâne pentru dezvoltare, fără parolă.

Pentru schimbarea parolei actualizează secretul [STUDIO_PASSWORD](https://github.com/aethere92/titan-studio/settings/secrets/actions) cu minimum 16 caractere și pornește din nou workflow-ul pe main. Nu pune parola în cod. Pentru a testa publicarea local poți folosi o parolă de test în `private/password.txt`, apoi `npm run build:pages` și `npm run test:pages` cu Microsoft Edge. Aceste teste nu cer un server. Pentru testele de rotire și de adaptare la zona vizibilă pe mobil, instalează și WebKit cu `npx playwright-core install webkit`, apoi rulează `npm run test:viewport` pe același pachet. Cu `npm run test:layouts` verifici migrarea datelor, previzualizarea, salvarea, istoricul și partajarea unei camere în Edge și WebKit.

Repo-ul este public. Oricine poate vedea sursele, planul și resursele și poate rula aplicația local. Parola protejează pagina publicată și variantele trimise prin link de pe site. Schimbarea ei face linkurile criptate anterioare incompatibile cu noua publicare. Exporturile JSON și datele din browser sunt necriptate.

## Structură

- `src/model`: casa și regulile, fără interfață. `sketch.ts` este singurul loc cu cotele din schiță, în milimetri. Pereții, etichetele, 3D-ul și coliziunile se calculează din el.
- `src/catalog`: produse și forme. `parts.ts` descrie fiecare obiect o singură dată pentru 2D, 3D și imaginea din catalog.
- `src/state`: variante, undo, salvare locală, linkuri.
- `public/models`: modele detaliate, comprimate cu `node scripts/models.mjs <folder>`. Se încarcă doar când apar în variantă; până atunci se vede forma simplă.
- `src/scene/Renderer.tsx`: în mișcare desenează o imagine rapidă, în repaus adună câteva cadre pentru umbre moi și margini netede, apoi se oprește.
- `src/state/setups.ts`: amenajările pe camere (poziții în mm). Testele verifică pentru fiecare că încape, nu blochează uși și se poate circula.
- `src/plan` (SVG), `src/scene` (Three.js), `src/ui` (React și Radix).

## Configurații și amenajări

În meniul din stânga sus, fiecare configurație reprezintă un apartament complet. „Copiază apartamentul actual” creează o configurație independentă din camerele active. Cotele apartamentului rămân comune.

În **Amenajări**, alege camera. „Amenajare nouă” pornește de la camera activă, de la o cameră goală sau de la camera unei alte configurații. Obiectele și finisajele se salvează în amenajarea activă a camerei. Baia include degajamentul. Poziția centrului piesei stabilește camera de care aparține.

- **Inspirație** deschide o previzualizare temporară. „Revino” sau Esc o închide. „Salvează ca nouă” păstrează o copie editabilă.
- În **Detalii**, bifează „Dețin piesa” pentru a putea păstra obiectul la previzualizare. „Blochează poziția” împiedică mutarea, rotirea, redimensionarea și ștergerea. Șabloanele păstrează piesele blocate.
- Meniul fiecărei amenajări permite duplicarea, redenumirea, marcarea ca favorită, partajarea, ștergerea și accesul la istoric. Se păstrează până la 12 versiuni automate anterioare pe amenajare, grupate la intervale de un minut. Punctele de revenire denumite se păstrează separat.
- „Trimite camera” include doar obiectele și finisajele camerei selectate, împreună cu planul. „Trimite” și „Descarcă fișier” includ configurația activă a întregului apartament. Istoricul și amenajările inactive rămân în browser. Linkurile locale sunt necriptate.

Datele sunt locale fiecărui browser și fiecărei origini. Aplicația citește variantele Opus din `titan-studio.v2` la prima pornire și scrie separat în `titan-studio.v3`. Cheia veche rămâne intactă. Pentru transfer între GitHub Pages și localhost, folosește „Descarcă fișier”, apoi „Deschide fișier” și „Salvează la mine”.

Aplicația de pe [design-vechi](https://github.com/aethere92/titan-studio/tree/design-vechi) folosește un alt format de date. Versiunea Opus păstrează salvările vechi în browser fără a le importa. Linkurile vechi de forma `#proiect=` și exporturile vechi se deschid cu aplicația de pe acea ramură.
