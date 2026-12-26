type Text = { name: string; description: string; composition: string; fabricNotes: string };
type BannerText = { title: string; label: string; subtitle?: string; ctaLabel: string };
type Lang = "fr" | "de" | "it";

export const PRODUCT_TRANSLATIONS: Record<string, Record<Lang, Text>> = {
    "structured-wool-blazer": {
        fr: {
            name: "Blazer structuré en laine",
            description: "Un blazer droit cintré en fine laine vierge, à l'épaule souple et non rembourrée.",
            composition: "100 % laine vierge, doublure en cupro",
            fabricNotes: "Un sergé léger au toucher sec et doux. Semi-entoilé pour une forme qui suit vos mouvements.",
        },
        de: {
            name: "Strukturierter Woll-Blazer",
            description: "Ein maßgeschneiderter Einreiher aus feiner Schurwolle mit weicher, ungepolsterter Schulter.",
            composition: "100 % Schurwolle, Cupro-Futter",
            fabricNotes: "Ein leichter Twill mit trockenem, weichem Griff. Halb mit Einlage verarbeitet für eine Form, die sich mit Ihnen bewegt.",
        },
        it: {
            name: "Blazer strutturato in lana",
            description: "Un blazer monopetto sartoriale in fine lana vergine con spalla morbida e non imbottita.",
            composition: "100% lana vergine, fodera in cupro",
            fabricNotes: "Un twill leggero dalla mano asciutta e morbida. Semi-intelato per una forma che segue i movimenti.",
        },
    },
    "poplin-dress-shirt": {
        fr: {
            name: "Chemise en popeline",
            description: "Une chemise à manches longues en popeline de coton fin, avec patte cachée et col pointe souple.",
            composition: "100 % coton longue fibre",
            fabricNotes: "Une popeline au tissage serré qui reste impeccable toute la journée. Boutons en nacre.",
        },
        de: {
            name: "Popeline-Hemd",
            description: "Ein klares Langarmhemd aus feinem Baumwollpopeline mit verdeckter Leiste und weichem Kentkragen.",
            composition: "100 % langstapelige Baumwolle",
            fabricNotes: "Dicht gewebter Popeline, der den ganzen Tag frisch bleibt. Perlmuttknöpfe.",
        },
        it: {
            name: "Camicia in popeline",
            description: "Una camicia a maniche lunghe in fine popeline di cotone, con piega coperta e colletto morbido a punta.",
            composition: "100% cotone a fibra lunga",
            fabricNotes: "Un popeline a trama fitta che resta impeccabile per tutta la giornata. Bottoni in madreperla.",
        },
    },
    "pleated-wool-trousers": {
        fr: {
            name: "Pantalon à pinces en laine",
            description: "Un pantalon taille haute à un pli, à la jambe droite et nette.",
            composition: "98 % laine vierge, 2 % élasthanne",
            fabricNotes: "Un crêpe de laine fluide avec une pointe d'élasticité. Il tombe parfaitement et résiste aux plis.",
        },
        de: {
            name: "Bundfaltenhose aus Wolle",
            description: "Eine hoch geschnittene Hose mit einer Bundfalte und klarem, geradem Bein.",
            composition: "98 % Schurwolle, 2 % Elastan",
            fabricNotes: "Ein fließender Wollkrepp mit etwas Stretch. Er fällt sauber und knittert kaum.",
        },
        it: {
            name: "Pantaloni plissettati in lana",
            description: "Pantaloni a vita alta con una piega e una gamba dritta e pulita.",
            composition: "98% lana vergine, 2% elastan",
            fabricNotes: "Un crêpe di lana fluido con un po' di elasticità. Cade in modo pulito e resiste alle pieghe.",
        },
    },
    "merino-crewneck-sweater": {
        fr: {
            name: "Pull ras du cou en mérinos",
            description: "Un pull ras du cou en maille fine de laine mérinos extra-fine, aux finitions côtelées.",
            composition: "100 % laine mérinos extra-fine",
            fabricNotes: "Maille de jauge fine, douce sur la peau et naturellement thermorégulatrice.",
        },
        de: {
            name: "Merino-Rundhalspullover",
            description: "Ein feingestrickter Rundhalspullover aus extrafeiner Merinowolle mit gerippten Abschlüssen.",
            composition: "100 % extrafeine Merinowolle",
            fabricNotes: "Feinstrick, weich auf der Haut und von Natur aus temperaturregulierend.",
        },
        it: {
            name: "Girocollo in lana merino",
            description: "Un maglione girocollo a maglia fine in lana merino extrafine con finiture a coste.",
            composition: "100% lana merino extrafine",
            fabricNotes: "Maglia a calibro fine, morbida sulla pelle e naturalmente termoregolatrice.",
        },
    },
    "cashmere-overcoat": {
        fr: {
            name: "Manteau en cachemire",
            description: "Un manteau long et décontracté en cachemire double face, aux boutons cachés.",
            composition: "100 % cachemire, double face",
            fabricNotes: "Deux couches de cachemire assemblées sans doublure, légères mais chaudes.",
        },
        de: {
            name: "Kaschmirmantel",
            description: "Ein langer, lässiger Mantel aus doppelseitigem Kaschmir mit verdeckter Knopfleiste.",
            composition: "100 % Kaschmir, doppelseitig",
            fabricNotes: "Zwei Lagen Kaschmir ohne Futter verbunden, leicht und dennoch warm.",
        },
        it: {
            name: "Cappotto in cashmere",
            description: "Un cappotto lungo e morbido in cashmere double-face con bottoni nascosti.",
            composition: "100% cashmere, double-face",
            fabricNotes: "Due strati di cashmere uniti senza fodera, leggeri ma caldi.",
        },
    },
    "gold-signet-ring": {
        fr: {
            name: "Chevalière en or",
            description: "Une chevalière polie en or recyclé 18 carats, poinçonnée et réalisée sur commande.",
            composition: "Or jaune recyclé 18 carats",
            fabricNotes: "Polie à la main et poinçonnée. La face plate est prête pour la gravure.",
        },
        de: {
            name: "Siegelring aus Gold",
            description: "Ein polierter Siegelring aus recyceltem 18-karätigem Gold, punziert und auf Bestellung gefertigt.",
            composition: "Recyceltes 18-karätiges Gelbgold",
            fabricNotes: "Von Hand poliert und punziert. Die flache Fläche ist bereit für eine Gravur.",
        },
        it: {
            name: "Anello con sigillo in oro",
            description: "Un anello con sigillo lucido in oro riciclato 18 carati, punzonato e realizzato su ordinazione.",
            composition: "Oro giallo riciclato 18 carati",
            fabricNotes: "Lucidato a mano e punzonato. La superficie piana è pronta per l'incisione.",
        },
    },
    "silver-band-ring": {
        fr: {
            name: "Anneau en argent sterling",
            description: "Un anneau fin légèrement bombé en argent sterling poli. À porter seul ou en superposition.",
            composition: "Argent sterling 925",
            fabricNotes: "Un anneau doucement bombé au poli brillant qui s'adoucit avec le temps.",
        },
        de: {
            name: "Bandring aus Sterlingsilber",
            description: "Ein schmaler, sanft gewölbter Ring aus poliertem Sterlingsilber. Allein oder gestapelt tragbar.",
            composition: "925er Sterlingsilber",
            fabricNotes: "Ein sanft gewölbter Ring mit Hochglanzpolitur, der mit der Zeit sanft einträgt.",
        },
        it: {
            name: "Fede in argento sterling",
            description: "Una fascia sottile e leggermente bombata in argento sterling lucido. Da portare da sola o in coppia.",
            composition: "Argento sterling 925",
            fabricNotes: "Una fascia dolcemente bombata con lucidatura brillante che si addolcisce nel tempo.",
        },
    },
    "twisted-gold-ring": {
        fr: {
            name: "Bague torsadée en or",
            description: "Un anneau fin en or recyclé 18 carats à la texture de corde torsadée.",
            composition: "Or jaune recyclé 18 carats",
            fabricNotes: "Une texture de corde torsadée, coulée et finie à la main.",
        },
        de: {
            name: "Gedrehter Goldring",
            description: "Ein schmaler Ring aus recyceltem 18-karätigem Gold mit gedrehter Seilstruktur.",
            composition: "Recyceltes 18-karätiges Gelbgold",
            fabricNotes: "Eine gedrehte Seilstruktur, gegossen und von Hand veredelt.",
        },
        it: {
            name: "Anello intrecciato in oro",
            description: "Una fascia sottile in oro riciclato 18 carati con texture a corda intrecciata.",
            composition: "Oro giallo riciclato 18 carati",
            fabricNotes: "Una texture a corda intrecciata, fusa e rifinita a mano.",
        },
    },
    "pearl-drop-earrings": {
        fr: {
            name: "Boucles d'oreilles perles",
            description: "Des perles d'eau douce sur de fines attaches en or 18 carats.",
            composition: "Perles d'eau douce, crochets en or 18 carats",
            fabricNotes: "Chaque perle est choisie pour son lustre : aucune paire n'est identique.",
        },
        de: {
            name: "Perlen-Ohrhänger",
            description: "Süßwasserperlen an schmalen 18-karätigen Goldhaken.",
            composition: "Süßwasserperlen, Haken aus 18-karätigem Gold",
            fabricNotes: "Jede Perle wird wegen ihres Glanzes ausgewählt, daher gleicht kein Paar dem anderen.",
        },
        it: {
            name: "Orecchini pendenti con perle",
            description: "Perle d'acqua dolce su sottili ganci in oro 18 carati.",
            composition: "Perle d'acqua dolce, ganci in oro 18 carati",
            fabricNotes: "Ogni perla è scelta per la sua lucentezza, quindi nessun paio è identico.",
        },
    },
    "sterling-chain-bracelet": {
        fr: {
            name: "Bracelet chaîne en argent",
            description: "Un bracelet à fine chaîne forçat en argent sterling avec fermoir mousqueton.",
            composition: "Argent sterling 925",
            fabricNotes: "Une fine chaîne avec fermoir mousqueton, assez solide pour un usage quotidien.",
        },
        de: {
            name: "Kettenarmband aus Sterlingsilber",
            description: "Ein feines Ankerkettenarmband aus Sterlingsilber mit Karabinerverschluss.",
            composition: "925er Sterlingsilber",
            fabricNotes: "Eine feine Gliederkette mit Karabinerverschluss, robust genug für den täglichen Gebrauch.",
        },
        it: {
            name: "Bracciale a catena in argento",
            description: "Un bracciale a catena sottile in argento sterling con chiusura a moschettone.",
            composition: "Argento sterling 925",
            fabricNotes: "Una sottile catena con chiusura a moschettone, resistente per l'uso quotidiano.",
        },
    },
    "diamond-pendant-necklace": {
        fr: {
            name: "Collier pendentif diamant",
            description: "Un diamant de 0,30 ct serti dans de l'or blanc sur une chaîne délicate.",
            composition: "Or blanc 18 carats, diamant de 0,30 ct",
            fabricNotes: "Un seul diamant serti clos sur une chaîne fine.",
        },
        de: {
            name: "Diamant-Anhänger",
            description: "Ein einzelner Diamant von 0,30 ct in Weißgold gefasst an einer zarten Kette.",
            composition: "18-karätiges Weißgold, Diamant 0,30 ct",
            fabricNotes: "Ein einzelner Diamant in Zargenfassung an einer feinen Kette.",
        },
        it: {
            name: "Collana con pendente di diamante",
            description: "Un singolo diamante da 0,30 ct incastonato in oro bianco su una catena delicata.",
            composition: "Oro bianco 18 carati, diamante 0,30 ct",
            fabricNotes: "Un singolo diamante con castone chiuso su una catena sottile.",
        },
    },
};

/** Keyed by the English banner title. */
export const BANNER_TRANSLATIONS: Record<string, Record<Lang, BannerText>> = {
    "The tailoring edit": {
        fr: { title: "L'art de la coupe", label: "Nouvelle saison", subtitle: "Blazers en laine et pantalons à pinces, coupés pour une silhouette discrète.", ctaLabel: "Voir les blazers" },
        de: { title: "Die Schneiderkunst", label: "Neue Saison", subtitle: "Woll-Blazer und Bundfaltenhosen für eine ruhige Silhouette.", ctaLabel: "Blazer ansehen" },
        it: { title: "L'arte del taglio", label: "Nuova stagione", subtitle: "Blazer in lana e pantaloni plissettati, tagliati per una silhouette discreta.", ctaLabel: "Scopri i blazer" },
    },
    "Poplin shirts": {
        fr: { title: "Chemises en popeline", label: "Essentiels", ctaLabel: "Découvrir" },
        de: { title: "Popeline-Hemden", label: "Basics", ctaLabel: "Jetzt ansehen" },
        it: { title: "Camicie in popeline", label: "Essenziali", ctaLabel: "Scopri" },
    },
    "Pleated trousers": {
        fr: { title: "Pantalons à pinces", label: "Tailleur", ctaLabel: "Découvrir" },
        de: { title: "Bundfaltenhosen", label: "Schneiderei", ctaLabel: "Jetzt ansehen" },
        it: { title: "Pantaloni plissettati", label: "Sartoria", ctaLabel: "Scopri" },
    },
    "Merino knitwear": {
        fr: { title: "Maille mérinos", label: "Les plus populaires", ctaLabel: "Découvrir" },
        de: { title: "Merino-Strick", label: "Am beliebtesten", ctaLabel: "Jetzt ansehen" },
        it: { title: "Maglieria in merino", label: "I più amati", ctaLabel: "Scopri" },
    },
    Sale: {
        fr: { title: "Soldes", label: "Durée limitée", ctaLabel: "Découvrir" },
        de: { title: "Sale", label: "Nur für kurze Zeit", ctaLabel: "Jetzt ansehen" },
        it: { title: "Saldi", label: "Per tempo limitato", ctaLabel: "Scopri" },
    },
};
