// Three languages, one station. Keys are shared by every page.
export const LANGS = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'hi', label: 'हिं', name: 'हिन्दी' },
  { code: 'fr', label: 'FR', name: 'Français' }
];

const en = {
  skip: 'Skip to main content',
  station: 'Lunar Weather Service',
  callsign: 'KLWS · 40.4 FM · Tranquility Relay',
  home: 'Back to Earth',
  homeHint: 'home page',
  back: 'Go back',
  nav: 'Station pages',
  navHome: 'Station home',
  navMoon: 'Moon forecast',
  navAbout: 'About the station',
  sound: 'Sound',
  on: 'on',
  off: 'off',
  calm: 'Calm mode',
  language: 'Language',

  offAir: '404 · Station off air',
  title1: 'This address could not be found.',
  title2: 'Back again? The static remembers you.',
  title3: 'Third time on dead air. The night operator left a light on for you.',
  explainA: 'There is no page at',
  explainB:
    'on this site. The link may be mistyped, out of date, or the page has moved. Nothing you did broke anything — the frequency simply went quiet.',
  wayHome: 'Fastest way home',
  didYouMean: 'It knows the way back. Did you mean',
  allPages: 'Every page that still broadcasts',
  search: 'Search the station',
  searchPlaceholder: 'moon, forecast, about…',
  searchGo: 'Search',
  searchNone: 'Nothing on that frequency. Try “moon” or “about”.',
  searchResults: 'Pages found',

  receiver: 'Receiver',
  receiverIntro:
    'Optional: this missing address left a dead frequency behind. Turn the dial (or use arrow keys) to recover what the station was saying.',
  dial: 'Tuning dial',
  tuneTo: 'Tune to 40.4 FM',
  seekDown: 'Seek down',
  seekUp: 'Seek up',
  signal: 'Signal',
  mhz: 'MHz',
  locked: 'signal locked',
  searching: 'static',
  faint: 'faint signal',
  worn: 'worn smooth',
  yourEcho: 'your echo',
  nowPlaying: 'Now receiving',
  staticOnly: 'Only static here. Somewhere on this dial a station is still talking.',

  bulletinName: 'Final bulletin',
  bulletin: [
    'LUNAR WEATHER SERVICE — FINAL BULLETIN.',
    'Sea of Tranquility: clear. It is always clear. Visibility: the whole Earth.',
    'Shackleton Crater: permanent shadow, minus 247 degrees. Bring a sweater.',
    'Ocean of Storms: no storms tonight, despite the name.',
    'Night operator, signing off: Nobody ever asked for the Moon’s weather. It never changes. I read it every night anyway, in case someone got lost on the way to somewhere else. If you can hear this, you took a wrong turn too. That’s alright. Home is the bright blue thing above the horizon — or the link at the top of this page.'
  ],
  ps: 'P.S. for the ones who keep coming back: I left the dial worn at your frequency too. — M.',
  echoName: 'Echo of your address',
  echo: [
    'This is the echo of {path}.',
    'It was never broadcast. Some addresses are only ever dreamed of.',
    'You are the first and only listener of this frequency. It will be here, at {freq}, if you ever come looking again.'
  ],
  numbersName: 'Numbers station',
  numbers: [
    'Four. Zero. Four. Four. Zero. Four.',
    'The operator never said goodbye on air. Signal the way ships do — three short, three long, three short — and the logbook opens.'
  ],

  secretTitle: 'The operator’s logbook — unlocked',
  secretBody:
    'Entry 1,717. Last night on the relay. I tuned the transmitter to the one frequency that would keep humming without me. If you found this, you know how to call for help. Keep this key; on the home page it will open the door I left for you.',
  secretKey: 'You received the Moon Key 🗝',
  morseKey: 'Morse key',
  secretHint: 'There is a hidden logbook. Ships at sea know how to ask for it.',

  lostBefore: 'Frequencies you have lost before',
  visitCount: 'Visit {n} to dead air',

  guestbook: 'Guestbook of the lost',
  guestbookIntro: 'Leave a note for the next lost listener on this receiver. Notes stay on this device.',
  guestbookLabel: 'Your note',
  guestbookPlaceholder: 'I was looking for…',
  guestbookSend: 'Transmit note',
  guestbookSeed: [
    'Was looking for my homework. Found the Moon instead. — R.',
    'The operator’s voice is nicer than my GPS. — anonymous',
    '40.4 forever. — a night-shift nurse'
  ],
  guestbookSent: 'Note transmitted.',

  soundOnMsg: 'Sound on. Static gets quieter as you approach a station.',
  soundOffMsg: 'Sound off.',
  lockMsg: 'Signal locked: {name}.',
  footer:
    'KLWS is fictional. Built for the 404 Hackathon. UI effects from React Bits (reactbits.dev). AI assistance disclosed in the README.',

  // home + other pages
  homeTitle: 'The Lunar Weather Service',
  homeLede:
    'Broadcasting the weather of a place where the weather never changes, every night since nobody remembers when.',
  homeCta: 'Today’s lunar forecast',
  homeBroken: 'Try a page that does not exist',
  homeBrokenHint: 'Every missing address on this site tunes into the station’s last transmission.',
  homeKey: 'Moon Key holder — the operator’s door is open',
  homeKeyBody: 'You found the logbook. Thank you for listening, all the way to the end. — M.',
  moonTitle: 'Lunar forecast',
  moonLede: 'Issued nightly by the Tranquility Relay. Accurate to within one billion years.',
  aboutTitle: 'About the station',
  aboutBody:
    'KLWS was a tiny relay that read the Moon’s weather aloud to anyone listening. When it went silent, its last frequency became the place every broken link on this site leads to.'
};

const hi = {
  ...en,
  skip: 'मुख्य सामग्री पर जाएँ',
  station: 'चंद्र मौसम सेवा',
  callsign: 'KLWS · 40.4 FM · ट्रैंक्विलिटी रिले',
  home: 'पृथ्वी पर वापस',
  homeHint: 'होम पेज',
  back: 'पीछे जाएँ',
  nav: 'स्टेशन के पेज',
  navHome: 'स्टेशन होम',
  navMoon: 'चाँद का मौसम',
  navAbout: 'स्टेशन के बारे में',
  sound: 'आवाज़',
  on: 'चालू',
  off: 'बंद',
  calm: 'शांत मोड',
  language: 'भाषा',
  offAir: '404 · स्टेशन बंद है',
  title1: 'यह पता नहीं मिला।',
  title2: 'फिर आ गए? शोर आपको याद रखता है।',
  title3: 'तीसरी बार खामोश तरंग पर। रात के ऑपरेटर ने आपके लिए बत्ती जलाकर छोड़ी है।',
  explainA: 'इस साइट पर यह पेज नहीं है:',
  explainB:
    '। लिंक में टाइपो हो सकता है, लिंक पुराना हो सकता है, या पेज कहीं और चला गया है। आपकी कोई गलती नहीं — बस यह तरंग खामोश हो गई।',
  wayHome: 'घर जाने का सबसे तेज़ रास्ता',
  didYouMean: 'इसे वापसी का रास्ता पता है। क्या आपका मतलब था',
  allPages: 'वे पेज जो अब भी प्रसारण कर रहे हैं',
  search: 'स्टेशन में खोजें',
  searchPlaceholder: 'moon, मौसम, about…',
  searchGo: 'खोजें',
  searchNone: 'उस तरंग पर कुछ नहीं। “moon” या “about” आज़माएँ।',
  searchResults: 'मिले पेज',
  receiver: 'रिसीवर',
  receiverIntro:
    'वैकल्पिक: यह गुम पता एक खामोश तरंग छोड़ गया है। डायल घुमाएँ (या ऐरो की दबाएँ) और सुनें स्टेशन क्या कह रहा था।',
  dial: 'ट्यूनिंग डायल',
  tuneTo: '40.4 FM पर ट्यून करें',
  seekDown: 'नीचे खोजें',
  seekUp: 'ऊपर खोजें',
  signal: 'सिग्नल',
  locked: 'सिग्नल मिल गया',
  searching: 'शोर',
  faint: 'हल्का सिग्नल',
  worn: 'घिसा हुआ',
  yourEcho: 'आपकी गूँज',
  nowPlaying: 'अभी सुन रहे हैं',
  staticOnly: 'यहाँ सिर्फ़ शोर है। डायल पर कहीं कोई स्टेशन अब भी बोल रहा है।',
  bulletinName: 'आख़िरी बुलेटिन',
  bulletin: [
    'चंद्र मौसम सेवा — आख़िरी बुलेटिन।',
    'शांति सागर: साफ़। हमेशा साफ़। दृश्यता: पूरी पृथ्वी।',
    'शैकलटन क्रेटर: स्थायी छाया, शून्य से 247 डिग्री नीचे। स्वेटर ले आइए।',
    'तूफ़ानों का महासागर: नाम के बावजूद आज रात कोई तूफ़ान नहीं।',
    'रात का ऑपरेटर, विदा लेते हुए: किसी ने कभी चाँद का मौसम नहीं पूछा। वह कभी बदलता नहीं। फिर भी मैं हर रात पढ़ती रही, कि शायद कोई कहीं और जाते हुए भटक जाए। अगर आप यह सुन रहे हैं, तो आप भी भटक गए हैं। कोई बात नहीं। घर क्षितिज के ऊपर वह चमकीली नीली चीज़ है — या इस पेज के ऊपर दिया लिंक।'
  ],
  ps: 'पुनश्च, बार-बार लौटने वालों के लिए: मैंने डायल आपकी तरंग पर भी घिसा छोड़ा है। — M.',
  echoName: 'आपके पते की गूँज',
  echo: [
    'यह {path} की गूँज है।',
    'इसका कभी प्रसारण नहीं हुआ। कुछ पते सिर्फ़ सपनों में होते हैं।',
    'इस तरंग के पहले और इकलौते श्रोता आप हैं। अगर फिर ढूँढें, तो यह {freq} पर मिलेगी।'
  ],
  numbersName: 'नंबर स्टेशन',
  numbers: [
    'चार। शून्य। चार। चार। शून्य। चार।',
    'ऑपरेटर ने कभी अलविदा नहीं कहा। जहाज़ों की तरह संकेत दें — तीन छोटे, तीन लंबे, तीन छोटे — और लॉगबुक खुल जाएगी।'
  ],
  secretTitle: 'ऑपरेटर की लॉगबुक — खुल गई',
  secretBody:
    'प्रविष्टि 1,717। रिले पर आख़िरी रात। मैंने ट्रांसमीटर उस तरंग पर लगा दिया जो मेरे बिना भी गुनगुनाती रहे। अगर आपको यह मिला, तो आप मदद माँगना जानते हैं। यह चाबी रखिए; होम पेज पर यह मेरा छोड़ा दरवाज़ा खोलेगी।',
  secretKey: 'आपको चाँद की चाबी मिली 🗝',
  morseKey: 'मोर्स कुंजी',
  secretHint: 'एक छिपी लॉगबुक है। समुद्र के जहाज़ जानते हैं उसे कैसे माँगना है।',
  lostBefore: 'पहले खोई हुई तरंगें',
  visitCount: 'खामोश तरंग पर {n}वीं बार',
  guestbook: 'भटके लोगों की अतिथि-पुस्तिका',
  guestbookIntro: 'इस रिसीवर पर अगले भटके श्रोता के लिए संदेश छोड़ें। संदेश इसी डिवाइस पर रहते हैं।',
  guestbookLabel: 'आपका संदेश',
  guestbookPlaceholder: 'मैं ढूँढ रहा/रही था/थी…',
  guestbookSend: 'संदेश भेजें',
  guestbookSent: 'संदेश भेज दिया गया।',
  soundOnMsg: 'आवाज़ चालू। स्टेशन के पास पहुँचने पर शोर कम होता है।',
  soundOffMsg: 'आवाज़ बंद।',
  lockMsg: 'सिग्नल मिल गया: {name}।',
  footer:
    'KLWS काल्पनिक है। 404 हैकाथॉन के लिए बनाया गया। UI इफ़ेक्ट React Bits (reactbits.dev) से। AI सहायता का विवरण README में।',
  homeTitle: 'चंद्र मौसम सेवा',
  homeLede: 'उस जगह का मौसम, जहाँ मौसम कभी नहीं बदलता — हर रात, न जाने कब से।',
  homeCta: 'आज का चंद्र मौसम',
  homeBroken: 'ऐसा पेज आज़माएँ जो मौजूद नहीं',
  homeBrokenHint: 'इस साइट का हर गुम पता स्टेशन के आख़िरी प्रसारण पर ट्यून होता है।',
  homeKey: 'चाँद की चाबी आपके पास है — ऑपरेटर का दरवाज़ा खुला है',
  homeKeyBody: 'आपको लॉगबुक मिल गई। आख़िर तक सुनने के लिए धन्यवाद। — M.',
  moonTitle: 'चंद्र मौसम पूर्वानुमान',
  moonLede: 'ट्रैंक्विलिटी रिले द्वारा हर रात जारी। एक अरब साल तक सटीक।',
  aboutTitle: 'स्टेशन के बारे में',
  aboutBody:
    'KLWS एक छोटा रिले था जो सुनने वाले हर किसी को चाँद का मौसम पढ़कर सुनाता था। जब यह खामोश हुआ, तो इसकी आख़िरी तरंग वह जगह बन गई जहाँ इस साइट का हर टूटा लिंक ले जाता है।'
};

const fr = {
  ...en,
  skip: 'Aller au contenu principal',
  station: 'Service météo lunaire',
  callsign: 'KLWS · 40,4 FM · Relais de la Tranquillité',
  home: 'Retour sur Terre',
  homeHint: 'page d’accueil',
  back: 'Revenir en arrière',
  nav: 'Pages de la station',
  navHome: 'Accueil de la station',
  navMoon: 'Météo de la Lune',
  navAbout: 'À propos de la station',
  sound: 'Son',
  on: 'activé',
  off: 'coupé',
  calm: 'Mode calme',
  language: 'Langue',
  offAir: '404 · Station hors antenne',
  title1: 'Cette adresse est introuvable.',
  title2: 'Encore vous ? Le grésillement se souvient de vous.',
  title3: 'Troisième fois sur les ondes mortes. L’opératrice de nuit vous a laissé une lumière allumée.',
  explainA: 'Il n’y a aucune page à l’adresse',
  explainB:
    'sur ce site. Le lien est peut-être mal saisi, périmé, ou la page a déménagé. Vous n’avez rien cassé — la fréquence s’est simplement tue.',
  wayHome: 'Le chemin le plus court vers la maison',
  didYouMean: 'Elle connaît le chemin du retour. Vouliez-vous dire',
  allPages: 'Toutes les pages qui émettent encore',
  search: 'Chercher dans la station',
  searchPlaceholder: 'lune, météo, about…',
  searchGo: 'Chercher',
  searchNone: 'Rien sur cette fréquence. Essayez « moon » ou « about ».',
  searchResults: 'Pages trouvées',
  receiver: 'Récepteur',
  receiverIntro:
    'Facultatif : cette adresse disparue a laissé une fréquence morte. Tournez le cadran (ou utilisez les flèches) pour retrouver ce que disait la station.',
  dial: 'Cadran de réglage',
  tuneTo: 'Régler sur 40,4 FM',
  seekDown: 'Chercher vers le bas',
  seekUp: 'Chercher vers le haut',
  signal: 'Signal',
  locked: 'signal accroché',
  searching: 'grésillement',
  faint: 'signal faible',
  worn: 'usé',
  yourEcho: 'votre écho',
  nowPlaying: 'En réception',
  staticOnly: 'Rien que du grésillement. Quelque part sur ce cadran, une station parle encore.',
  bulletinName: 'Dernier bulletin',
  bulletin: [
    'SERVICE MÉTÉO LUNAIRE — DERNIER BULLETIN.',
    'Mer de la Tranquillité : dégagé. C’est toujours dégagé. Visibilité : la Terre entière.',
    'Cratère Shackleton : ombre permanente, moins 247 degrés. Prenez un pull.',
    'Océan des Tempêtes : pas de tempête ce soir, malgré le nom.',
    'L’opératrice de nuit, fin d’émission : Personne n’a jamais demandé la météo de la Lune. Elle ne change jamais. Je la lisais quand même chaque nuit, au cas où quelqu’un se perdrait en chemin vers ailleurs. Si vous m’entendez, vous vous êtes trompé de route vous aussi. Ce n’est pas grave. La maison, c’est la chose bleue et brillante au-dessus de l’horizon — ou le lien en haut de cette page.'
  ],
  ps: 'P.-S. pour celles et ceux qui reviennent : j’ai aussi usé le cadran à votre fréquence. — M.',
  echoName: 'Écho de votre adresse',
  echo: [
    'Ceci est l’écho de {path}.',
    'Elle n’a jamais été diffusée. Certaines adresses n’existent qu’en rêve.',
    'Vous êtes le premier et le seul auditeur de cette fréquence. Elle restera ici, à {freq}, si vous revenez la chercher.'
  ],
  numbersName: 'Station de nombres',
  numbers: [
    'Quatre. Zéro. Quatre. Quatre. Zéro. Quatre.',
    'L’opératrice n’a jamais dit adieu à l’antenne. Faites signe comme les navires — trois courts, trois longs, trois courts — et le journal de bord s’ouvre.'
  ],
  secretTitle: 'Le journal de bord de l’opératrice — déverrouillé',
  secretBody:
    'Entrée 1 717. Dernière nuit au relais. J’ai réglé l’émetteur sur la seule fréquence qui continuerait à bourdonner sans moi. Si vous avez trouvé ceci, vous savez appeler à l’aide. Gardez cette clé ; sur la page d’accueil, elle ouvrira la porte que je vous ai laissée.',
  secretKey: 'Vous avez reçu la Clé de la Lune 🗝',
  morseKey: 'Manipulateur morse',
  secretHint: 'Il existe un journal caché. Les navires en mer savent comment le demander.',
  lostBefore: 'Fréquences déjà perdues',
  visitCount: 'Visite n° {n} sur les ondes mortes',
  guestbook: 'Livre d’or des égarés',
  guestbookIntro: 'Laissez un mot au prochain auditeur égaré sur ce récepteur. Les notes restent sur cet appareil.',
  guestbookLabel: 'Votre mot',
  guestbookPlaceholder: 'Je cherchais…',
  guestbookSend: 'Transmettre',
  guestbookSent: 'Mot transmis.',
  soundOnMsg: 'Son activé. Le grésillement diminue à l’approche d’une station.',
  soundOffMsg: 'Son coupé.',
  lockMsg: 'Signal accroché : {name}.',
  footer:
    'KLWS est fictive. Créée pour le 404 Hackathon. Effets d’interface de React Bits (reactbits.dev). Assistance IA détaillée dans le README.',
  homeTitle: 'Le Service météo lunaire',
  homeLede: 'La météo d’un endroit où la météo ne change jamais, chaque nuit depuis toujours.',
  homeCta: 'Météo lunaire du jour',
  homeBroken: 'Essayer une page qui n’existe pas',
  homeBrokenHint: 'Chaque adresse disparue de ce site capte la dernière transmission de la station.',
  homeKey: 'Détenteur de la Clé de la Lune — la porte de l’opératrice est ouverte',
  homeKeyBody: 'Vous avez trouvé le journal. Merci d’avoir écouté jusqu’au bout. — M.',
  moonTitle: 'Prévisions lunaires',
  moonLede: 'Publiées chaque nuit par le Relais de la Tranquillité. Précises à un milliard d’années près.',
  aboutTitle: 'À propos de la station',
  aboutBody:
    'KLWS était un minuscule relais qui lisait à voix haute la météo de la Lune. Quand il s’est tu, sa dernière fréquence est devenue l’endroit où mène chaque lien cassé de ce site.'
};

import { EXTRA } from './i18n-extra.js';

export const STRINGS = {
  en: { ...en, ...EXTRA.en },
  hi: { ...hi, ...EXTRA.hi },
  fr: { ...fr, ...EXTRA.fr }
};

export const fill = (s, vars = {}) => s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`));
