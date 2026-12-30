import { AppLanguage } from './translations';

type LocalizedPair = { te: string; hi: string };

// Exact dictionary for SOP definitions, descriptions, instructions, checklist items,
// departments, stores, categories, priorities, trigger types, and common system strings.
const CONTENT_DICT: Record<string, LocalizedPair> = {
  // --- Store & Location ---
  'AVANI Showroom - Palakollu': {
    te: 'అవని షోరూమ్ - పాలకొల్లు',
    hi: 'अवनि शोरूम - पालकोल्लु',
  },
  'AVANI Fashion Retail Group': {
    te: 'అవని ఫ్యాషన్ రిటైల్ గ్రూప్',
    hi: 'अवनि फैशन रिटेल ग्रुप',
  },
  'Main Road, Palakollu': {
    te: 'మెయిన్ రోడ్, పాలకొల్లు',
    hi: 'मेन रोड, पालकोल्लु',
  },
  'Palakollu': {
    te: 'పాలకొల్లు',
    hi: 'पालकोल्लु',
  },
  'Andhra Pradesh': {
    te: 'ఆంధ్రప్రదేశ్',
    hi: 'आंध्र प्रदेश',
  },
  'All Stores': {
    te: 'అన్ని స్టోర్లు',
    hi: 'सभी स्टोर',
  },
  'All Stores (HQ)': {
    te: 'అన్ని స్టోర్లు (HQ)',
    hi: 'सभी स्टोर (HQ)',
  },
  'Showroom Operations': {
    te: 'షోరూమ్ కార్యకలాపాలు',
    hi: 'शोरूम संचालन',
  },
  'Showroom Floor': {
    te: 'షోరూమ్ ఫ్లోర్',
    hi: 'शोरूम फ़्लोर',
  },

  // --- Departments ---
  "Women's Ethnic & Sarees": {
    te: 'మహిళల ఎత్నిక్ & చీరలు',
    hi: 'महिला एथनिक और साड़ियाँ',
  },
  'Western Wear & Coordinates': {
    te: 'వెస్టర్న్ వేర్ & కోఆర్డినేట్స్',
    hi: 'वेस्टर्न वियर और कोऑर्डिनेट्स',
  },
  'Bridal Couture & Lehengas': {
    te: 'బ్రైడల్ కౌచర్ & లెహంగాలు',
    hi: 'ब्राइडल कॉउचर और लहंगे',
  },
  'Billing & Cash Counter': {
    te: 'బిల్లింగ్ & క్యాష్ కౌంటర్',
    hi: 'बिलिंग और कैश काउंटर',
  },
  'Trial Rooms & Styling Suites': {
    te: 'ట్రయల్ రూమ్స్ & స్టైలింగ్ సూట్స్',
    hi: 'ट्रायल रूम और स्टाइलिंग सूट्स',
  },

  // --- Job Titles ---
  'Super Admin': { te: 'సూపర్ అడ్మిన్', hi: 'सुपर एडमिन' },
  'Owner / COO': { te: 'యజమాని / COO', hi: 'ओनर / COO' },
  'Regional Manager': { te: 'రీజినల్ మేనేజర్', hi: 'रीजनल मैनेजर' },
  'Store Manager': { te: 'స్టోర్ మేనేజర్', hi: 'स्टोर मैनेजर' },
  'Floor Manager / Supervisor': { te: 'ఫ్లోర్ మేనేజర్ / సూపర్‌వైజర్', hi: 'फ्लोर मैनेजर / सुपरवाइज़र' },
  'Floor Supervisor': { te: 'ఫ్లోర్ సూపర్‌వైజర్', hi: 'फ्लोर सुपरवाइज़र' },
  'Retail Associate': { te: 'రిటైల్ అసోసియేట్', hi: 'रिटेल एसोसिएट' },
  'Cashier & Billing Associate': { te: 'క్యాషియర్ & బిల్లింగ్ అసోసియేట్', hi: 'कैशियर और बिलिंग एसोसिएट' },
  'Bridal Stylist': { te: 'బ్రైడల్ స్టైలిస్ట్', hi: 'ब्राइडल स्टाइलिस्ट' },

  // --- Categories ---
  OPENING: { te: 'ప్రారంభ పనులు', hi: 'ओपनिंग' },
  CLOSING: { te: 'ముగింపు పనులు', hi: 'क्लोज़िंग' },
  DAILY_OPS: { te: 'రోజువారీ కార్యకలాపాలు', hi: 'दैनिक संचालन' },
  RANDOM_AUDIT: { te: 'ఆకస్మిక తనిఖీ', hi: 'आकस्मिक ऑडिट' },
  STORE_OPENING: { te: 'స్టోర్ ప్రారంభం', hi: 'स्टोर ओपनिंग' },
  STORE_CLOSING: { te: 'స్టోర్ ముగింపు', hi: 'स्टोर क्लोज़िंग' },
  STOCK_INWARD: { te: 'స్టాక్ ఇన్‌వర్డ్', hi: 'स्टॉक इनवर्ड' },
  INVENTORY: { te: 'ఇన్వెంటరీ', hi: 'इन्वेंटरी' },
  INVENTORY_MANAGEMENT: { te: 'ఇన్వెంటరీ నిర్వహణ', hi: 'इन्वेंटरी प्रबंधन' },
  CUSTOMER_SERVICE: { te: 'కస్టమర్ సేవ', hi: 'ग्राहक सेवा' },
  SALES_FLOOR: { te: 'సేల్స్ ఫ్లోర్', hi: 'सेल्स फ़्लोर' },
  CASH_COUNTER: { te: 'క్యాష్ కౌంటర్', hi: 'कैश काउंटर' },
  GROOMING: { te: 'గ్రూమింగ్', hi: 'ग्रूमिंग' },
  SAFETY: { te: 'భద్రత', hi: 'सुरक्षा' },
  EVENT: { te: 'ఈవెంట్లు & ప్రమోషన్లు', hi: 'इवेंट और प्रमोशन' },
  PROMOTIONS: { te: 'ప్రమోషన్లు', hi: 'प्रमोशन' },
  HYGIENE: { te: 'శుభ్రత', hi: 'स्वच्छता' },
  DISPLAY: { te: 'డిస్‌ప్లే', hi: 'डिस्प्ले' },

  // --- Priorities ---
  CRITICAL: { te: 'అత్యవసరం', hi: 'अति महत्वपूर्ण' },
  URGENT: { te: 'అత్యవసరం', hi: 'तत्काल' },
  HIGH: { te: 'అధికం', hi: 'उच्च' },
  MEDIUM: { te: 'మధ్యమం', hi: 'मध्यम' },
  LOW: { te: 'తక్కువ', hi: 'निम्न' },

  // --- Trigger Types ---
  FIXED_SCHEDULE: { te: 'నిర్ణీత షెడ్యూల్', hi: 'निर्धारित शेड्यूल' },
  RANDOM_WINDOW: { te: 'యాదృచ్ఛిక సమయం', hi: 'यादृच्छिक समय' },
  ERP_EVENT: { te: 'ERP ఈవెంట్', hi: 'ERP इवेंट' },
  MANUAL: { te: 'మాన్యువల్', hi: 'मैनुअल' },
  RECURRING: { te: 'పునరావృతం', hi: 'आवर्ती' },

  // --- SOP 1: Morning Opening Readiness ---
  'Showroom Morning Opening Readiness': {
    te: 'షోరూమ్ ఉదయం ప్రారంభ సిద్ధత',
    hi: 'शोरूम सुबह ओपनिंग तैयारी',
  },
  'Comprehensive store opening audit covering central HVAC, spotlighting, entrance glass, and customer zone cleanliness.': {
    te: 'సెంట్రల్ AC, స్పాట్‌లైటింగ్, ప్రవేశ ద్వారం అద్దాలు మరియు కస్టమర్ జోన్ శుభ్రతపై సమగ్ర స్టోర్ ప్రారంభ తనిఖీ.',
    hi: 'सेंट्रल AC, स्पॉटलाइटिंग, प्रवेश द्वार के शीशे और ग्राहक क्षेत्र की स्वच्छता का व्यापक स्टोर ओपनिंग ऑडिट।',
  },
  'Conduct full floor inspection 30 minutes before store doors open to customers.': {
    te: 'కస్టమర్ల కోసం స్టోర్ తెరవడానికి 30 నిమిషాల ముందు పూర్తి ఫ్లోర్ తనిఖీ నిర్వహించండి.',
    hi: 'ग्राहकों के लिए स्टोर खुलने से 30 मिनट पहले पूरा फ़्लोर निरीक्षण करें।',
  },
  'Central lighting & spotlight grid operational with zero blown bulbs': {
    te: 'సెంట్రల్ లైటింగ్ & స్పాట్‌లైట్లు అన్నీ బల్బులు పోకుండా పనిచేస్తున్నాయి',
    hi: 'सेंट्रल लाइटिंग और स्पॉटलाइट ग्रिड बिना किसी खराब बल्ब के चालू है',
  },
  'Air conditioning set to standard 22°C ambient showroom temperature': {
    te: 'AC ఉష్ణోగ్రత ప్రామాణిక 22°C వద్ద సెట్ చేయబడింది',
    hi: 'एयर कंडीशनिंग मानक 22°C शोरूम तापमान पर सेट है',
  },
  'Showroom entrance glass and brass handles polished and streak-free': {
    te: 'షోరూమ్ ప్రవేశ ద్వారం అద్దాలు మరియు ఇత్తడి హ్యాండిల్స్ మరకలు లేకుండా శుభ్రంగా ఉన్నాయి',
    hi: 'शोरूम प्रवेश द्वार का शीशा और पीतल के हैंडल साफ और चमकदार हैं',
  },
  'Background ambient music playing at standard 45dB volume level': {
    te: 'బ్యాక్‌గ్రౌండ్ సంగీతం ప్రామాణిక 45dB స్థాయిలో ప్లే అవుతోంది',
    hi: 'बैकग्राउंड संगीत मानक 45dB वॉल्यूम स्तर पर चल रहा है',
  },
  'Floor associates in official AVANI attire with lapel pins': {
    te: 'ఫ్లోర్ సిబ్బంది అందరూ అధికారిక అవని యూనిఫాం మరియు బ్యాడ్జ్‌లతో ఉన్నారు',
    hi: 'फ़्लोर कर्मचारी आधिकारिक अवनि पोशाक और लैपल पिन में हैं',
  },

  // --- SOP 2: Trial Room Hygiene ---
  'Trial Room Hygiene & Garment Recovery': {
    te: 'ట్రయల్ రూమ్ శుభ్రత & దుస్తుల పునరుద్ధరణ',
    hi: 'ट्रायल रूम स्वच्छता और वस्त्र व्यवस्था',
  },
  'Inspect all 6 trial rooms: remove tried garments, sanitize mirrors, check hangers and shoe horns.': {
    te: 'అన్ని 6 ట్రయల్ రూమ్‌లను తనిఖీ చేయండి: ప్రయత్నించిన దుస్తులను తీసివేసి, అద్దాలను శుభ్రం చేసి, హ్యాంగర్లను సరిచూడండి.',
    hi: 'सभी 6 ट्रायल रूम का निरीक्षण करें: पहने हुए कपड़े हटाएँ, शीशे साफ करें, हैंगर और शू हॉर्न जांचें।',
  },
  'Ensure every fitting room is in flawless condition for the next customer.': {
    te: 'తదుపరి కస్టమర్ కోసం ప్రతి ట్రయల్ రూమ్ పరిపూర్ణ స్థితిలో ఉండేలా చూడండి.',
    hi: 'सुनिश्चित करें कि प्रत्येक फिटिंग रूम अगले ग्राहक के लिए बिल्कुल सही स्थिति में है।',
  },
  'All previous customer garments cleared and returned to sorting rack': {
    te: 'మునుపటి కస్టమర్ దుస్తులన్నీ తీసివేసి సార్టింగ్ ర్యాక్‌లో ఉంచబడ్డాయి',
    hi: 'पिछले ग्राहकों के सभी कपड़े हटाकर सॉर्टिंग रैक पर वापस रख दिए गए हैं',
  },
  'Full-length mirror wiped clean with zero fingerprints or residue': {
    te: 'పూర్తి-పొడవు అద్దం వేలిముద్రలు లేదా మరకలు లేకుండా శుభ్రం చేయబడింది',
    hi: 'फ़ुल-लेंथ शीशा बिना किसी उंगली के निशान या दाग के साफ किया गया है',
  },
  'Trial room stool positioned properly and carpet vacuumed': {
    te: 'ట్రయల్ రూమ్ స్టూల్ సరిగ్గా ఉంచబడింది మరియు కార్పెట్ శుభ్రం చేయబడింది',
    hi: 'ट्रायल रूम स्टूल सही जगह रखा गया है और कालीन वैक्यूम किया गया है',
  },
  'Door lock and privacy latch working smoothly': {
    te: 'తలుపు లాక్ మరియు ప్రైవసీ ల్యాచ్ సజావుగా పనిచేస్తున్నాయి',
    hi: 'दरवाज़े का लॉक और प्राइवेसी लैच सही से काम कर रहे हैं',
  },

  // --- SOP 3: Billing Counter & POS ---
  'Billing Counter & POS Peripheral Verification': {
    te: 'బిల్లింగ్ కౌంటర్ & POS పరికరాల పరిశీలన',
    hi: 'बिलिंग काउंटर और POS उपकरण सत्यापन',
  },
  'Verify thermal receipt printers, EDC card swiping machines, barcode scanners, and cash float balance.': {
    te: 'థర్మల్ రసీదు ప్రింటర్లు, EDC కార్డ్ మెషీన్లు, బార్‌కోడ్ స్కానర్లు మరియు క్యాష్ ఫ్లోట్ బ్యాలెన్స్‌ను సరిచూడండి.',
    hi: 'थर्मल रसीद प्रिंटर, EDC कार्ड मशीन, बारकोड स्कैनर और कैश फ़्लोट बैलेंस की जांच करें।',
  },
  'Test every POS terminal before first invoice generation.': {
    te: 'మొదటి బిల్లు జనరేట్ చేయడానికి ముందు ప్రతి POS టెర్మినల్‌ను పరీక్షించండి.',
    hi: 'पहला बिल बनाने से पहले प्रत्येक POS टर्मिनल का परीक्षण करें।',
  },
  'Thermal paper roll loaded with at least 1 backup roll per register': {
    te: 'ప్రతి కౌంటర్‌లో కనీసం 1 అదనపు రోల్‌తో థర్మల్ పేపర్ రోల్ లోడ్ చేయబడింది',
    hi: 'प्रत्येक रजिस्टर में कम से कम 1 बैकअप रोल के साथ थर्मल पेपर रोल लोड है',
  },
  'EDC swipe terminals connected to bank network with test slip printed': {
    te: 'EDC స్వైప్ మెషీన్లు బ్యాంక్ నెట్‌వర్క్‌కు కనెక్ట్ అయి టెస్ట్ స్లిప్ ప్రింట్ చేయబడింది',
    hi: 'EDC स्वाइप टर्मिनल बैंक नेटवर्क से जुड़े हैं और टेस्ट स्लिप प्रिंट की गई है',
  },
  'Handheld wireless 2D barcode scanner powered and responsive': {
    te: 'వైర్‌లెస్ 2D బార్‌కోడ్ స్కానర్ ఛార్జ్ అయి సరిగ్గా పనిచేస్తోంది',
    hi: 'हैंडहेल्ड वायरलेस 2D बारकोड स्कैनर चालू और सही से काम कर रहा है',
  },
  'Petty cash opening float verified (INR 5,000 exact change)': {
    te: 'ప్రారంభ చిల్లర నగదు ఫ్లోట్ సరిచూడబడింది (INR 5,000)',
    hi: 'प्रारंभिक कैश फ़्लोट सत्यापित (INR 5,000 सटीक छुट्टे)',
  },

  // --- SOP 4: Mannequin & Saree Display ---
  'Mannequin Styling & Saree Pleating Uniformity': {
    te: 'మ్యానెక్విన్ స్టైలింగ్ & చీర కుచ్చిళ్ల సమరూపత',
    hi: 'मैनेक्विन स्टाइलिंग और साड़ी प्लीटिंग एकरूपता',
  },
  'Ensure flagship mannequins display current seasonal collection with precise pleating and zero exposed tags.': {
    te: 'ప్రధాన మ్యానెక్విన్‌లలో తాజా సీజన్ కలెక్షన్‌ను చక్కని కుచ్చిళ్లతో, ట్యాగ్‌లు కనిపించకుండా ప్రదర్శించండి.',
    hi: 'प्रमुख मैनेक्विन पर वर्तमान सीज़न कलेक्शन को सटीक प्लीटिंग और बिना खुले टैग के प्रदर्शित करें।',
  },
  'Inspect all 8 focal mannequins on Floor 1 & 2.': {
    te: 'ఫ్లోర్ 1 & 2లోని మొత్తం 8 ప్రధాన మ్యానెక్విన్‌లను తనిఖీ చేయండి.',
    hi: 'फ़्लोर 1 और 2 के सभी 8 प्रमुख मैनेक्विन का निरीक्षण करें।',
  },
  'Saree pallu pleated according to AVANI luxury guideline (5-inch uniform pleats)': {
    te: 'అవని మార్గదర్శకాల ప్రకారం చీర పల్లు 5-అంగుళాల సమాన కుచ్చిళ్లతో అమర్చబడింది',
    hi: 'अवनि लक्ज़री गाइडलाइन के अनुसार साड़ी का पल्लू (5-इंच समान प्लीट्स) सेट किया गया है',
  },
  'Price tags and security barcodes concealed beneath inner garment folds': {
    te: 'ధర ట్యాగ్‌లు మరియు బార్‌కోడ్‌లు లోపలి మడతలలో దాచబడ్డాయి',
    hi: 'प्राइस टैग और सुरक्षा बारकोड कपड़े की अंदरूनी तहों में छिपाए गए हैं',
  },
  'Jewelry and styling accessories secured firmly': {
    te: 'ఆభరణాలు మరియు స్టైలింగ్ యాక్సెసరీలు గట్టిగా అమర్చబడ్డాయి',
    hi: 'आभूषण और स्टाइलिंग एक्सेसरीज़ सुरक्षित रूप से लगाए गए हैं',
  },

  // --- SOP 5: Random Audit ---
  'Surprise Cleanliness & Floor Coverage Audit': {
    te: 'ఆకస్మిక శుభ్రత & ఫ్లోర్ కవరేజ్ తనిఖీ',
    hi: 'आकस्मिक स्वच्छता और फ़्लोर कवरेज ऑडिट',
  },
  'Randomly scheduled inspection to check aisle clearance, hanger alignment, and active customer assistance.': {
    te: 'నడక మార్గాల శుభ్రత, హ్యాంగర్ల అమరిక మరియు కస్టమర్ సహాయాన్ని తనిఖీ చేయడానికి ఆకస్మిక పరిశీలన.',
    hi: 'रास्ते की सफ़ाई, हैंगर एलाइनमेंट और सक्रिय ग्राहक सहायता जांचने हेतु आकस्मिक निरीक्षण।',
  },
  'Complete unannounced floor walkthrough within 10 minutes of notification.': {
    te: 'నోటిఫికేషన్ వచ్చిన 10 నిమిషాలలోపు ఫ్లోర్ పరిశీలనను పూర్తి చేయండి.',
    hi: 'सूचना मिलने के 10 मिनट के भीतर बिना पूर्व सूचना के फ़्लोर निरीक्षण पूरा करें।',
  },
  'Aisles clear of cardboard boxes, ladders, or loose packaging': {
    te: 'నడక మార్గాలలో కార్డ్‌బోర్డ్ బాక్సులు, నిచ్చెనలు లేదా ప్యాకేజింగ్ లేవు',
    hi: 'गलियारों में कोई गत्ते के डिब्बे, सीढ़ी या खुली पैकेजिंग नहीं है',
  },
  'Garment hangers facing uniformly left with equal 2-inch spacing': {
    te: 'దుస్తుల హ్యాంగర్లు అన్నీ 2-అంగుళాల సమాన దూరంతో ఎడమ వైపుకు ఉన్నాయి',
    hi: 'कपड़ों के हैंगर 2-इंच की समान दूरी के साथ बाईं ओर एकसमान हैं',
  },
  'At least one associate actively stationed at each floor quadrant': {
    te: 'ప్రతి ఫ్లోర్ విభాగంలో కనీసం ఒక సిబ్బంది చురుకుగా ఉన్నారు',
    hi: 'प्रत्येक फ़्लोर हिस्से में कम से कम एक कर्मचारी सक्रिय रूप से मौजूद है',
  },

  // --- SOP 6: Night Closing ---
  'Night Store Closing & Cash Vault Reconciliation': {
    te: 'రాత్రి స్టోర్ ముగింపు & క్యాష్ వాల్ట్ లెక్కింపు',
    hi: 'रात्रि स्टोर क्लोज़िंग और कैश वॉल्ट मिलान',
  },
  'Mandatory end-of-day lockup: day sales tally, cash safe drop, AC & lights shutdown, alarm arming.': {
    te: 'రోజువారీ ముగింపు పనులు: అమ్మకాల లెక్కింపు, సేఫ్‌లో నగదు జమ, AC & లైట్లు ఆపివేత, అలారం ఆన్ చేయడం.',
    hi: 'अनिवार्य दिन-अंत प्रक्रिया: दैनिक बिक्री मिलान, सेफ़ में नकदी जमा, AC व लाइट बंद करना, अलार्म चालू करना।',
  },
  'Final closing SOP. AI validation with mandatory human executive approval.': {
    te: 'తుది ముగింపు SOP. యాజమాన్య ఆమోదం తప్పనిసరి.',
    hi: 'अंतिम क्लोज़िंग SOP। प्रबंधन की अनिवार्य स्वीकृति आवश्यक है।',
  },
  'Daily sales batch settlement report printed from all 4 EDC card terminals': {
    te: 'మొత్తం 4 EDC కార్డ్ మెషీన్ల నుండి రోజువారీ బ్యాచ్ సెటిల్‌మెంట్ రిపోర్ట్ ప్రింట్ చేయబడింది',
    hi: 'सभी 4 EDC कार्ड टर्मिनलों से दैनिक बिक्री बैच सेटलमेंट रिपोर्ट प्रिंट की गई है',
  },
  'Physical cash matched against POS ledger and deposited in floor safe': {
    te: 'నగదు POS లెడ్జర్‌తో సరిపోయి సేఫ్‌లో జమ చేయబడింది',
    hi: 'नकदी का POS लेजर से मिलान कर फ़्लोर सेफ़ में जमा कर दिया गया है',
  },
  'Central showroom lighting, display spotlights, and HVAC turned off': {
    te: 'షోరూమ్ లైట్లు, డిస్‌ప్లే స్పాట్‌లైట్లు మరియు AC పూర్తిగా ఆపివేయబడ్డాయి',
    hi: 'शोरूम लाइटिंग, डिस्प्ले स्पॉटलाइट और AC पूरी तरह बंद कर दिए गए हैं',
  },
  'All rear fire exits and primary entrance glass shutter locked with security seal': {
    te: 'వెనుక ఫైర్ ఎగ్జిట్లు మరియు ప్రధాన ప్రవేశ షట్టర్ భద్రతా సీల్‌తో లాక్ చేయబడ్డాయి',
    hi: 'सभी पिछले फ़ायर एग्ज़िट और मुख्य प्रवेश शटर सुरक्षा सील के साथ लॉक हैं',
  },

  // --- Integrations Sample SOP Labels ---
  'Stock Inward & Quality Inspection SOP': {
    te: 'స్టాక్ ఇన్‌వర్డ్ & నాణ్యత తనిఖీ SOP',
    hi: 'स्टॉक इनवर्ड और गुणवत्ता निरीक्षण SOP',
  },
  'Cash Counter & Register Reconciliation': {
    te: 'క్యాష్ కౌంటర్ & రిజిస్టర్ లెక్కింపు',
    hi: 'कैश काउंटर और रजिस्टर मिलान',
  },
  'Bridal Couture High-Value Discrepancy Check': {
    te: 'బ్రైడల్ కౌచర్ అధిక విలువ వ్యత్యాస తనిఖీ',
    hi: 'ब्राइडल कॉउचर उच्च-मूल्य विसंगति जांच',
  },
};

const PREFIX_PATTERNS: Array<{
  regex: RegExp;
  te: (inner: string) => string;
  hi: (inner: string) => string;
}> = [
  {
    regex: /^Urgent:\s*(.+)$/i,
    te: (x) => `అత్యవసరం: ${x}`,
    hi: (x) => `तत्काल: ${x}`,
  },
  {
    regex: /^Task Assigned:\s*(.+)$/i,
    te: (x) => `పని కేటాయించబడింది: ${x}`,
    hi: (x) => `कार्य आवंटित: ${x}`,
  },
  {
    regex: /^Task Reassigned:\s*(.+)$/i,
    te: (x) => `పని తిరిగి కేటాయించబడింది: ${x}`,
    hi: (x) => `कार्य पुनः आवंटित: ${x}`,
  },
  {
    regex: /^Task Approved:\s*(.+)$/i,
    te: (x) => `పని ఆమోదించబడింది: ${x}`,
    hi: (x) => `कार्य स्वीकृत: ${x}`,
  },
  {
    regex: /^Task Submission Rejected:\s*(.+)$/i,
    te: (x) => `పని సమర్పణ తిరస్కరించబడింది: ${x}`,
    hi: (x) => `कार्य सबमिशन अस्वीकृत: ${x}`,
  },
  {
    regex: /^Correction Requested:\s*(.+)$/i,
    te: (x) => `సవరణ కోరబడింది: ${x}`,
    hi: (x) => `सुधार अनुरोध: ${x}`,
  },
  {
    regex: /^Task Submitted:\s*(.+)$/i,
    te: (x) => `పని సబ్మిట్ చేయబడింది: ${x}`,
    hi: (x) => `कार्य सबमिट किया गया: ${x}`,
  },
  {
    regex: /^Task Overdue:\s*(.+)$/i,
    te: (x) => `గడువు ముగిసిన పని: ${x}`,
    hi: (x) => `अतिदेय कार्य: ${x}`,
  },
  {
    regex: /^Task Due Soon:\s*(.+)$/i,
    te: (x) => `గడువు సమీపంలో ఉంది: ${x}`,
    hi: (x) => `जल्द देय कार्य: ${x}`,
  },
  {
    regex: /^New comment & voice message:\s*(.+)$/i,
    te: (x) => `కొత్త కామెంట్ & వాయిస్ మెసేజ్: ${x}`,
    hi: (x) => `नई टिप्पणी और वॉइस संदेश: ${x}`,
  },
  {
    regex: /^New voice message:\s*(.+)$/i,
    te: (x) => `కొత్త వాయిస్ మెసేజ్: ${x}`,
    hi: (x) => `नया वॉइस संदेश: ${x}`,
  },
  {
    regex: /^New comment:\s*(.+)$/i,
    te: (x) => `కొత్త కామెంట్: ${x}`,
    hi: (x) => `नई टिप्पणी: ${x}`,
  },
  {
    regex: /^Submission Awaiting Review:\s*(.+)$/i,
    te: (x) => `సమీక్ష కోసం వేచి ఉన్న సబ్మిషన్: ${x}`,
    hi: (x) => `समीक्षा हेतु प्रतीक्षारत सबमिशन: ${x}`,
  },
];

// Notification message sentence patterns
function translateMessagePatterns(text: string, lang: Exclude<AppLanguage, 'en'>): string | null {
  let m: RegExpMatchArray | null;

  m = text.match(/^You have been assigned "([^"]+)"(?:\.?\s*(.*))?$/i);
  if (m) {
    const title = translateContent(m[1], lang);
    return lang === 'te'
      ? `మీకు "${title}" పని కేటాయించబడింది.`
      : `आपको "${title}" कार्य सौंपा गया है।`;
  }

  m = text.match(/^You have been reassigned the task "([^"]+)"/i);
  if (m) {
    const title = translateContent(m[1], lang);
    return lang === 'te'
      ? `మీకు "${title}" పని తిరిగి కేటాయించబడింది. దయచేసి సమీక్షించి పూర్తి చేయండి.`
      : `आपको "${title}" कार्य पुनः सौंपा गया है। कृपया समीक्षा करके पूरा करें।`;
  }

  m = text.match(/^Your task "([^"]+)" has been signed off and approved by (.+)\.$/i);
  if (m) {
    const title = translateContent(m[1], lang);
    return lang === 'te'
      ? `మీ "${title}" పని ఆమోదించబడింది.`
      : `आपका कार्य "${title}" स्वीकृत कर दिया गया है।`;
  }

  m = text.match(/^Your submission for "([^"]+)" has been marked (\w+)\.$/i);
  if (m) {
    const title = translateContent(m[1], lang);
    const statusWord = translateContent(m[2].toUpperCase(), lang);
    return lang === 'te'
      ? `"${title}" కోసం మీ సమర్పణ స్థితి: ${statusWord}.`
      : `"${title}" के लिए आपका सबमिशन अब ${statusWord} है।`;
  }

  m = text.match(/^(.+) sent a voice message on "([^"]+)"\.$/i);
  if (m) {
    const title = translateContent(m[2], lang);
    return lang === 'te'
      ? `${m[1]} "${title}" పనిపై వాయిస్ మెసేజ్ పంపారు.`
      : `${m[1]} ने "${title}" कार्य पर वॉइस संदेश भेजा।`;
  }

  m = text.match(/^(.+) attached a voice message on "([^"]+)"\.$/i);
  if (m) {
    const title = translateContent(m[2], lang);
    return lang === 'te'
      ? `${m[1]} "${title}" పనిపై వాయిస్ మెసేజ్ జతచేశారు.`
      : `${m[1]} ने "${title}" कार्य पर वॉइस संदेश जोड़ा।`;
  }

  m = text.match(/^Feedback:\s*"([\s\S]+)"$/i);
  if (m) {
    return lang === 'te' ? `అభిప్రాయం: "${m[1]}"` : `प्रतिक्रिया: "${m[1]}"`;
  }

  return null;
}

export function translateContent(text: string | undefined | null, lang: AppLanguage): string {
  if (!text) return '';
  if (lang === 'en') return text;

  const trimmed = text.trim();
  if (!trimmed) return text;

  // 1. Direct dictionary hit
  const exact = CONTENT_DICT[trimmed];
  if (exact) return exact[lang];

  // 2. Prefix patterns (recursively translate the inner SOP/task title)
  for (const p of PREFIX_PATTERNS) {
    const match = trimmed.match(p.regex);
    if (match) {
      const inner = translateContent(match[1], lang);
      return p[lang](inner);
    }
  }

  // 3. Notification sentence patterns
  const msgTranslated = translateMessagePatterns(trimmed, lang);
  if (msgTranslated) return msgTranslated;

  // 4. Case-insensitive key lookup (handles e.g. "opening" or "high")
  const upper = trimmed.toUpperCase();
  if (CONTENT_DICT[upper]) return CONTENT_DICT[upper][lang];

  // 5. Partial SOP title substitution inside strings like 'AVANI Showroom - Palakollu (AVN-PLK-01)'
  let replaced = trimmed;
  if (replaced.includes('AVANI Showroom - Palakollu')) {
    replaced = replaced.replace('AVANI Showroom - Palakollu', CONTENT_DICT['AVANI Showroom - Palakollu'][lang]);
  }
  return replaced;
}
