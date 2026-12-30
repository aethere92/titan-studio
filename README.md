# Titan Studio

Planul apartamentului în 2D, 3D și tur virtual, cu editor de mobilier și variante partajabile prin link.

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

Pentru schimbarea parolei actualizează secretul [STUDIO_PASSWORD](https://github.com/aethere92/titan-studio/settings/secrets/actions) cu minimum 16 caractere și pornește din nou workflow-ul pe main. Nu pune parola în cod. Pentru a testa publicarea local poți folosi o parolă de test în `private/password.txt`, apoi `npm run build:pages` și `npm run test:pages` cu Microsoft Edge. Aceste teste nu cer un server. Pentru testele de rotire și de adaptare la zona vizibilă pe mobil, instalează și WebKit cu `npx playwright-core install webkit`, apoi rulează `npm run test:viewport` pe același pachet.

Repo-ul este public. Oricine poate vedea sursele, planul și resursele și poate rula aplicația local. Parola protejează pagina publicată și variantele trimise prin link de pe site. Schimbarea ei face linkurile criptate anterioare incompatibile cu noua publicare. Exporturile JSON și datele din browser sunt necriptate.

## Structură

- `src/model`: casa și regulile, fără interfață. `sketch.ts` este singurul loc cu cotele din schiță, în milimetri. Pereții, etichetele, 3D-ul și coliziunile se calculează din el.
- `src/catalog`: produse și forme. `parts.ts` descrie fiecare obiect o singură dată pentru 2D, 3D și imaginea din catalog.
- `src/state`: variante, undo, salvare locală, linkuri.
- `public/models`: modele detaliate, comprimate cu `node scripts/models.mjs <folder>`. Se încarcă doar când apar în variantă; până atunci se vede forma simplă.
- `src/scene/Renderer.tsx`: în mișcare desenează o imagine rapidă, în repaus adună câteva cadre pentru umbre moi și margini netede, apoi se oprește.
- `src/state/setups.ts`: amenajările pe camere (poziții în mm). Testele verifică pentru fiecare că încape, nu blochează uși și se poate circula.
- `src/plan` (SVG), `src/scene` (Three.js), `src/ui` (React și Radix).

## Variante

Variantele se salvează în browser, separat pe fiecare dispozitiv și origine. Pentru transfer, alege „Descarcă fișier” și „Deschide fișier” din meniul variantei. „Trimite” creează un link cu o copie a variantei în partea de după `#`. În versiunea publicată, destinatarul are nevoie de parola studioului. Linkurile generate în dezvoltare sunt necriptate.

Aplicația de pe [design-vechi](https://github.com/aethere92/titan-studio/tree/design-vechi) folosește un alt format de date. Versiunea Opus păstrează salvările vechi în browser fără a le importa. Linkurile vechi de forma `#proiect=` și exporturile vechi se deschid cu aplicația de pe acea ramură.
