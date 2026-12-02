# Cognitive utility: pre-PR locale

Base remota: merge PR89 `614c6e7a415cbefbed3fddb05790ac05bd1265f3`; tree `d1f8b3c6534ff2ca9a47a7f4e50a3f18802a0020`, identico al HEAD PR89. 21/21 workflow PR89 verdi; nessuna CI della pre-PR. Base Git locale sintetica, non antenato autentico. Vedere source-pins.json: 38/41 blob verificati, tutti i 21 moduli src; guide/contratti non coincidenti dichiarati. Node 22.16.0 vs 22.22.0 prescritto.

## Obiettivo
Rendere iKant capace di riconoscere quali proprie responsabilita cognitive contribuiscono effettivamente alla qualita delle inferenze, delle decisioni e delle risposte, diagnosticando le insufficienze delle proprie strategie e derivando alternative falsificabili. Un effetto causale non e ancora un beneficio; un beneficio locale non e utilita indipendente universale. La parita con vantaggio epistemico e sufficiente per una proposta circoscritta, non per autoammissione. Nessuna modifica runtime attiva.

## Evidenza
- 5 esperimenti da 200000 mutazioni strutturate distinte, 0 divergenze dagli oracoli separati. Sono modelli semantici, non un milione di turni nativi o radici indipendenti. E1 grafo tipizzato; E2 revisione e fonti; E3 diagnosi; E4 feedback ricorrente; E5 gate stratificato. Corpus rigenerabili con seed e digest.
- 256/256 esiti nativi contro comparatore competente e 12/12 classificazioni concordanti con risposte Host congelate prima del run. Host non indipendente, non cieco, non stessa istanza LLM. Vantaggio locale: ricevuta verificabile, ipotesi isolata, nessun effetto reale, 256 vs 445 turni. Host spesso piu esplicativo sul percorso alternativo.
- 648 contrasti nativi: 30 cambi di modo, 90 effetti ulteriori; 324 risposte locali confrontate: 23 contributi positivi, 193 parita, 108 entrambi falliscono l'oracolo bilingue. Le risposte provider sono simulate, non utilita effettiva LLM. I giudizi iniziali sono conservati.
- Tre ipotesi su copie: choice/choices, recall esplicito, monitor multidimensionale. 93/129 -> 129/129 esiti lessicali, 16 vecchie ricevute respinte dal recall: non adottare. Monitor: 24 coppie, 24 effetti ulteriori, OFF identico, replay storico e corrente 24/24 ciascuno, quattro strumenti di conteggio 10 -> 10 chiamate causali. Nessuna equivalenza fra assenza di effetto e inutilita di una facolta.
- 25 mutanti fisici nuovi respinti, 2 neutri preservati. Test ereditati selezionati 54 (incluso handoff su storia sintetica), lesioni ereditate 17. Nessuna suite globale della pre-PR.
- E4: cautela contestuale riduce trasferimenti impropri di 31200, ma aggiunge 7712 mancati riesami rispetto a cautela globale. Non promuovere a strategia migliore senza qualificare i costi asimmetrici. E5: gate modellato, non ammissione vera.

## Convergenza e arresto
Preregistrare margini e domini, misurare risposte, identificare errori e controesempi, derivare alternative minime, confrontare con risorse uguali; conservare i fallimenti e bloccare l'ammissione in presenza di regressioni. Il gate locale ammette parita/non inferiorita con beneficio dimostrato, non superiorita universale. Preservare W4/W5 e soglie 400 radici/300 critiche e limite CI > -0.10 per qualifica indipendente. Le soglie non sono state ritoccate dopo i risultati; corretti validazione tipi, fixture WAV, setup ontology e oracolo bilingue, conservati gli antecedenti. I protocolli congelati sono in hash files.

## Prossima slice
Seed separato `contracts/cognitive-strategy-revision-seed.json`. Prima monitor in shadow, prova di ricezione e costi; recall bloccato finche versionamento non recupera 16 ricevute; spiegazione controfattuale deve consumare il percorso alternativo gia calcolato (non ancora implementata). Integrazione soltanto dopo checkout autentico, riconciliazione, pin consumer, censimento e CI. Prompt e OneShell non modificati; handoff manuale locale non coincide con remoto e non qualificato. Conservare logo obbligatorio per ogni successore. Nessuna nuova autorita, writer o provider. Rollback: revert dei due commit additivi; nessuna migrazione di stato.

## Riproduzione
Usare reproduce.py dal bundle; i raw results storici sono in evidence/ e i risultati rigenerati vengono confrontati escludendo timing e percorsi dei log. Per una PR reale, non usare la storia sintetica come antenato: applicare solo le aggiunte su checkout del merge autentico, rigenerare il pacchetto ufficiale della roadmap e il censimento. Le patch di proposals/ sono ipotesi non attive e non vanno applicate in blocco.
