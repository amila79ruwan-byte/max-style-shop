// My Account page: sign in / sign up (phone + 4-digit PIN), profile, orders, saved addresses, settings.
// Loaded after shop.js, so it uses its helpers (esc, fmt, hideDrawers, downloadBill, loadMyOrders, deliveryText, WHATSAPP).
(function () {
const TK = "maxstyle_token";
const DISTRICTS = ["Colombo","Gampaha","Kalutara","Kandy","Matale","Nuwara Eliya","Galle","Matara","Hambantota","Jaffna","Kilinochchi","Mannar","Vavuniya","Mullaitivu","Batticaloa","Ampara","Trincomalee","Kurunegala","Puttalam","Anuradhapura","Polonnaruwa","Badulla","Monaragala","Ratnapura","Kegalle"];
// Towns of each district (sorted A-Z). The last choice "Other" lets the customer type any town or village.
const CITIES = {
  "Colombo":["Aggona","Angoda","Angulana","Athurugiriya","Athurugriya","Attidiya","Avissawella","Battaramulla","Beddagana","Bellanvila","Bokundara","Bope","Bopitiya","Boralesgamuwa","Colombo","Colombo 01 - Fort","Colombo 02 - Slave Island & Union Place","Colombo 03 - Kollupitiya","Colombo 04 - Bambalapitiya","Colombo 05 - Havelock Town & Kirulapona","Colombo 06 - Wellawatte & Pamankada","Colombo 07 - Cinnamon Gardens","Colombo 08 - Borella","Colombo 09 - Dematagoda","Colombo 10 - Maradana","Colombo 11 - Pettah","Colombo 12 - Hultsdorf","Colombo 13 - Kotahena & Kochchikade","Colombo 14 - Grandpass","Colombo 15 - Modera & Mattakkuliya","Dedigamuwa","Dehiwala","Delkanda","Egoda Uyana","Embuldeniya","Gangodawila","Godagama","Gothatuwa","Habarakada","Hanwella","Himbutana","Hiripitya","Hokandara","Homagama","Jambugasmulla","Kaduwela","Kahathuduwa","Kalubowila","Katubedda","Kawdana","Kesbewa","Kiriwattuduwa","Kohuwala","Kolonnawa","Kosgama","Koswatta","Kotikawatta","Kottawa","Kotte","Lunawa","Madapatha","Madiwela","Maharagama","Malabe","Mattegoda","Meegoda","Mirihana","Moratuwa","Mount Lavinia","Mullegama","Mulleriyawa","Mulleriyawa New Town","Napawela","Nawala","Nawinna","Nedimala","Nugegoda","Obesekarapura","Orugodawatta","Padukka","Pagoda","Paliyagoda","Pannipitiya","Pelawatta","Pepiliyana","Piliyandala","Pitipana Homagama","Polgasowita","Rajagiriya","Rathmalana","Ratmalana","Rattanapitiya","Sapugaskande","Sedawatte","Siddamulla","Sri Jayawardenapura Kotte","Talangama","Talawatugoda","Thalawathugoda","Udahamulla","Waga","Watareka","Welikada","Welivita","Wellampitiya","Werahera","Wijerama"],
  "Gampaha":["Alawala","Ambagaspitiya","Ambepussa","Amuhena","Andiambalama","Attanagalla","Badalgama","Bemmulla","Biyagama","Buthpitiya","Danowita","Debahera","Dekatana","Delgoda","Demalagama","Dewalapola","Divulapitiya","Divuldeniya","Dompe","Dunagaha","Ekala","Ellakkala","Essella","Gampaha","Gampaha Town","Ganemulla","Gonawala","Heiyanthuduwa","Hendala","Henegama","Ihala Madampella","Ja-Ela","Kadawatha","Kalagedihena","Kaleliya","Kaluaggala","Kandana","Katana","Katunayake","Kelaniya","Kimbulapitiya","Kiribathgoda","Kirindiwela","Kitulwala","Kotadeniyawa","Kotugada","Lunugama","Mabodala","Mabole","Madelgamuwa","Mahabage","Makola","Malwana","Mawaramandiya","Mellawagedara","Minuwangoda","Mirigama","Mudungoda","Naiwella","Negombo","Nikahetikanda","Nittambuwa","Pallewela","Pamunugama","Pamunuwatta","Pasyala","Peliyagoda","Pugoda","Radawadunna","Raddolugama","Ragama","Ranala","Rukmale","Seeduwa","Siyambalape","Udugampola","Urapola","Uswetakeiyawa","Vayangoda","Veyangoda","Walpita","Walpola","Wanaluwewa","Wattala","Weliweriya","Weweldeniya","Yakkala","Yatiyana"],
  "Kalutara":["Agalawatta","Alubomulla","Aluthgama","Arukgoda","Athwelthota","Aubomulla","Awiththawa","Baduraliya","Bandaragama","Bekkegama","Bellana","Beruwala","Bolossagama","Bombuwala","Boralugoda","Bulathsinhala","China Fort","Daluwatta","Dediyawala","Delduwa","Dharga Town","Dibbedda","Diggala","Diyalagoda","Dodamgoda","Dodangoda","Dombagoda","Egal Oya","Eluwila","Galpatha","Galthude","Gamagoda","Gonapola Junction","Goraka Pola","Gorakana","Govinna","Halkandawila","Haltota","Halwatura","Handapangoda","Hedigalla Colony","Hirana","Horana","Horawala","Horethuduwa","Ingiriya","Ittapana","Kalamulla","Kaludewala","Kalugala","Kalutara","Kalutara Town","Kaluwamodara","Kananwila","Katukurunda","Kehelwatta","Keselwatta","Kethhena","Kiriberiya","Kitulgoda","Koholana","Kuruppu Mulla","Maggona","Mahagama","Mahakalupahana","Malamulla","Malegoda","Maradana","Mathugama","Matugama","Meegahatenna","Meegama","Melegama","Millaniya","Millewa","Miwanapalana","Molkawa","Molligoda","Moragalla","Morontuduwa","Mun Hena","Nagas Handiya","Narthupana","Neboda","Omaththa","Owitigala","Paiyagala","Panadura","Pannila","Paragastota","Paragoda","Paraigama","Paraththa","Pibura","Pohaddaramulla","Pokunuwita","Polgampola","Poruwedanda","Pothuwila","Remunagoda","Serupita","Tebuwana","Thalpitiya","Thanthirimulla","Thebuwana","Thudugala","Uduwara","Wadduwa","Walallawita","Walana","Walathara","Waskaduwa","Wehada","Welipenna","Welmilla Junction","Weththewa","Wettumakade","Yagirala","Yatadolawatta","Yatawara Junction"],
  "Kandy":["Akurana","Aladeniya","Alawatugoda","Aludeniya","Ambatenna","Ampitiya","Ankubura","Ankumbura","Aruppola","Atabage","Balana","Batugoda","Bawlana","Bopana","Danthure","Daulagala","Dedunupitiya","Deltota","Digana","Doluwa","Doragamuwa","Etulgama","Galaboda","Galagedara","Galaha","Galhinna","Gampola","Gelioya","Godamunna","Gonagantenna","Guhagoda","Gunnepana","Gurudeniya","Haguranketha","Halloluwa","Handaganawa","Handessa","Hanguranketha","Haragama","Harankahawa","Harispattuwa","Hasalaka","Hatharaliyadda","Hewaheta","Hindagala","Hondiyadeniya","Hunnasgiriya","Jambugahapitiya","Kadugannawa","Kahataliyadda","Kalugala","Kandy","Kandy Town","Kapuliyadde","Karandagolla","Katugastota","Kengalla","Ketakumbura","Kiribathkumbura","Kolongoda","Kulugammana","Kumbukkandura","Kundasale","Leemagahakotuwa","Lewella","Lunuketiya Maditta","Madawala","Madugalla","Madulkele","Mahadoraliyadda","Mahaiyawa","Mahamedagama","Mailapitiya","Makuldeniya","Mandaram Nuwara","Marassana","Maturata","Mawatura","Mawilmada","Medamahanuwara","Medawala Harispattuwa","Menikdiwela","Menikhinne","Mimure","Minigamuwa","Minipe","Muruthalawa","Naranpanawa","Nattarampotha","Nawalapitiya","Nugaliyadda","Nugawela","Pallekele","Pallekotuwa","Panwilatenna","Paradeka","Pasbage","Pattitalawa","Peradeniya","Pilawala","Pilimathalawa","Pilimthalawa","Poholiyadda","Polgolla","Poththapitiya","Pujapitiya","Pupuressa","Pussellawa","Rajawella","Rambukpitiya","Rangala","Rantembe","Rathukohodigala","Rikillagaskada","Sangarajapura","Senarathwela","Talatuoya","Teldeniya","Thalatuoya","Thawalanthenna","Thennekubura","Uda Peradeniya","Udahentenna","Udahingulwala","Udawatta","Ududumbara","Uduwa","Uduwahinna","Uduwela","Ulapane","Ulpothagama","Unuwinna","Velamboda","Wattappola","Wattegama","Weligalla","Weligampola","Wendaruwa","Werellagama","Wettawa","Wilanagama","Yahalatenna","Yatihalagala"],
  "Matale":["Akuramboda","Alawatta","Ambana","Ataragallewa","Bambaragaswewa","Beligamuwa","Dambulla","Dankanda","Devagiriya","Dewahuwa","Dullewa","Dunkolawatta","Dunuwilapitiya","Elkaduwa","Erawula Junction","Etanawala","Galewela","Gammaduwa","Gangala Puwakpitiya","Handungamuwa","Hattota Amuna","Hettipola","Illukkumbura","Imbulgolla","Inamaluwa","Kaikawala","Kalundawa","Kandalama","Karagahinna","Katudeniya","Kavudupelella","Kibissa","Kiwula","Kongahawela","Laggala Pallegama","Leliambe","Lenadora","Madawala Ulpotha","Madipola","Mahawela","Mananwatta","Maraka","Matale","Matale Town","Melipitiya","Metihakka","Millawana","Muwandeniya","Na ula","Nalanda","Naula","Nugagolla","Opalgala","Ovilikanda","Palapathwela","Pallepola","Perakanatta","Pubbiliya","Ranamuregama","Rattota","Selagama","Sigiriya","Talagoda Junction","Talakiriyagama","Udasgiriya","Udatenna","Ukuwela","Wahacotte","Walawela","Wehigala","Welangahawatte","Wewalawewa","Wilgamuwa","Yatawatta"],
  "Nuwara Eliya":["Adhikarigama","Agarapatana","Ambagamuwa Udabulathgama","Ambatalawa","Ambewela","Bambarakelle","Barawardhanaoya","Bogawantalawa","Bopattalawa","Dagampitiya","Dayagama Bazaar","Degampitiya","Dikoya","Doragala","Dunukedeniya","Ginigathena","Ginigathhena","Gonakele","Hakgala","Halgran Oya","Hangarapitiya","Hapugastalawa","Harangalagama","Harasbedda","Hatton","Hawa Eliya","Hedunuwewa","Hitigegama","Idamegama","Kalaganwatta","Kandapola","Katukitula","Keerthi Bandarapura","Kelanigama","Ketaboola","Kotagala","Kotmale","Kottellena","Kumbalgamuwa","Kumbukwela","Kurupanawela","Labookelle","Labukele","Laxapana","Lindula","Madulla","Magastota","Maldeniya","Maskeliya","Maswela","Meethalawa","Mipanawa","Mipilimana","Morahenagama","Munwatta","Nanu Oya","Nanuoya","Nawathispane","Nildandahinna","Norwood","Nuwara Eliya","Nuwara Eliya Town","Padiyapelella","Palena","Patana","Pitawala","Pundaluoya","Pussalamankada","Radella","Ragala","Ramboda","Rozella","Rupaha","Ruwaneliya","Sadathenna","Santhipura","Talawakele","Teripeha","Udamadura","Udapussallawa","Walapane","Watagoda","Watagoda Hanspattuwa","Watawala","Widulipura","Wijebahukanda"],
  "Galle":["Agaliya","Ahangama","Ahungalla","Akmeemana","Akuressa","Aluthwala","Ambalangoda","Ampegama","Amugoda","Anangoda","Angulugaha","Ankokkawala","Atakohota","Avittawa","Baddegama","Balapitiya","Banagala","Batapola","Benthota","Bentota","Boossa","Dikkumbura","Dodanduwa","Elipitiya","Ella Tanabaddegama","Elpitiya","Ethkandura","Galle","Galle Town","Gintota","Godahena","Gonagalpura","Habaraduwa","Haburugala","Halvitigala Colony","Hawpe","Hikkaduwa","Hiniduma","Hiyare","Ihala Walpola","Ihalahewessa","Imaduwa","Induruwa","Kahaduwa","Kahawa","Kananke Bazaar","Karagoda","Karandeniya","Karapitiya","Ketandola","Koggala","Kosgoda","Kothalawala","Kottawagama","Kurundugahahethakma","Madakumburamulla","Magala North","Magala South","Magedara","Malamura","Malgalla Talangalla","Mapalagama","Mapalagama Central","Mattaka","Meda Keembiya","Meetiyagoda","Miriswatta","Nagoda","Nakiyadeniya","Nawadagala","Neluwa","Nindana","Opatha","Panangala","Pannimulla Panagoda","Parana Thanayamgoda","Pitigala","Pitigala - North","Porawagama","Rantotuvila","Talagampola","Tawalama","Thalgaswala","Udalamatta","Udugama","Unawatuna","Uragasmanhandiya","Wackwella","Walahanduwa","Wanchawela","Wanduramba","Warukandeniya","Weihena","Yakkalamulla","Yatalamatta"],
  "Matara":["Akuressa","Alapaladeniya","Aparekka","Aturaliya","Bengamuwa","Beralapanathara","Bopagoda","Dampahala","Deegala Lenama","Deiyandara","Dellawa","Denagama","Denipitiya","Deniyaya","Derangala","Devinuwara","Devundara","Dikwella","Diyagaha","Diyalape","Gandara","Godagama","Godapitiya","Gomila Mawarala","Hakmana","Handugala","Hithetiya","Horapawita","Kalubowitiyana","Kamburugamuwa","Kamburupitiya","Karagoda Uyangoda","Karaputugala","Karatota","Kekanadura","Kiriweldola","Kiriwelkele","Kolawenigma","Kotapola","Kottegoda","Lankagama","Makandura","Maliduwa","Malimboda","Maramba","Matara","Matara Town","Mediripitiya","Miella","Mirissa","Modara","Moragala Kirillapone","Morawaka","Mulatiyana Junction","Nadugala","Naimana","Narawelpita","Nawimana","Nupe","Pahala Millawa","Palatuwa","Pamburana","Paragala","Parapamulla","Pasgoda","Penetiyana","Pitabeddara","Pothdeniya","Puhulwella","Radawela","Ransegoda","Ratmale","Rotumba","Siyambalagoda","Sultanagoda","Talaramba","Thelijjawila","Thihagoda","Thudawa","Urubokka","Urugamuwa","Urumutta","Uyanwatta","Viharahena","Walakanda","Walasgala","Walgama","Wallasmulla","Waralla","Weligama","Welihinda","Wilpita","Yatiyana"],
  "Hambantota":["Ambalantota","Ambalantota Town","Angunakolapalassa","Angunakolapelessa","Beliatta","Beragama","Bundala","Debarawewa","Hambantota","Hambantota Town","Hungama","Ittademaliya","Julampitiya","Kataragama","Katuwana","Kirinda","Lunugamvehera","Lunugamwehera","Magama","Mattala","Middeniya","Okewela","Ranna","Ridiyagama","Sooriyawewa","Tangalle","Tissamaharama","Walasmulla","Weeraketiya","Weerawila"],
  "Jaffna":["Alaveddy","Analaitivu","Ariyalai","Atchuveli","Chavakachcheri","Chunnakam","Delft","Delft Island","Inuvil","Jaffna","Jaffna Town","Kankesanthurai","Karainagar","Karaveddy","Kayts","Kodikamam","Kokuvil","Kondavil","Kopay","Kurumbasiddy","Mallakam","Mandaitivu","Manipay","Maruthankerney","Maviddapuram","Meesalai","Nainativu","Nallur","Navatkuli","Neerveli","Nelliady","Point Pedro","Puloly","Pungudutivu","Sandilipay","Sarasalai","Tellippalai","Thirunelvely","Thondaimanaru","Uduvil","Urumpirai","Vadamaradchy","Vaddukoddai","Valikamam East","Valikamam North","Valikamam South","Valikamam West","Valvettithurai","Velanai"],
  "Kilinochchi":["Akkarayan","Aliyavalai","Elephant Pass","Iranamadu","Jeyapuram","Kandavalai","Karachchi","Kilinochchi","Mulankavil","Murikandy","Pachchilaipalli","Pallai","Parantan","Paranthan","Poonakary","Pooneryn","Uruthirapuram","Vaddakachchi"],
  "Mannar":["Adampan","Arippu","Erukkalampiddy","Madhu","Mannar","Murunkan","Musali","Nanattan","Pallimunai","Periyakarisal","Pesalai","Silavaturai","Thalaimannar","Uyilankulam","Vankalai","Vidataltivu"],
  "Vavuniya":["Cheddikulam","Kanagarayankulam","Kovilkulam","Madukanda","Nedunkeni","Nelukkulam","Omanthai","Pampaimadu","Periyakulam","Puliyankulam","Settikulam","Vairavapuliyankulam","Vavuniya","Vavuniya Town","Veppankulam"],
  "Mullaitivu":["Alampil","Kokkilai","Kokkuthoduvai","Mallavi","Mankulam","Maritimepattu","Mulativu Town","Mullaitivu","Mulliyawalai","Nayaru","Oddusuddan","Pandiyankulam","Puthukudiyiruppu","Thanduvan","Thunukkai","Vattrapalai","Welioya"],
  "Batticaloa":["Arayampathy","Batticaloa","Batticaloa Town","Chenkaladi","Chenkalady","Eravur","Eravur Town","Kalkudah","Kaluwanchikudy","Kaluwankerny","Karadiyanaru","Kattankudy","Kiran","Koddamunai","Kokkaddicholai","Kommathurai","Mankemi","Mankerni","Oddamavadi","Paddiruppu","Puliyanthivu","Puthur","Vakarai","Valaichchenai","Vellaveli"],
  "Ampara":["Addalaichenai","Akkaraipattu","Ampara","Ampara Town","Bakmitiyawa","Dadayamtalawa","Damana","Deegawapiya","Dehiattakandiya","Digamadulla","Dorakumbura","Gonagolla","Hingurana","Hulannuge","Irakkamama","Kalmunai","Karativu","Koknahara","Kolamanthalawa","Komari","Lahugala","Mahaoya","Malwatta","Mangalagama","Marathamune","Mawanagama","Moragahapallama","Namaloya","Navithanveli","Nawamedagama","Nintavur","Oluvil","Padiyathalawa","Pahalalanda","Palamunai","Panama","Pannalagama","Periyaneelavanai","Pottuvil","Rajagalatenna","Sainthamaruthu","Sammanthurai","Serankada","Siripura","Siyambalawewa","Tempitiya","Thambiluvil","Tirukkovil","Uhana"],
  "Trincomalee":["Agbopura","Anna Nagar","Arunagiri Nagar","Buckmigama","Chinabay","Dehiwatte","Deva Nagar","Echchilampattai","Galmetiyawa","Gomarankadawala","Kaddaiparichchan","Kanniya","Kantale","Kavaddikudah","Kiliveddy","Kinniya","Kuchchaveli","Kumburupiddy","Kurinchakemy","Lankapatuna","Linganagar","Mahadivulwewa","Maharugiramam","Mallikativu","Matikali","Mawadichchenai","Mihindapura","Mullipothana","Murugapuri","Mutur","Neelapola","Nelsonpura","Nilaveli","Nithiyapuri","Orrs Hill","Palaiyoothu","Pankulam","Rottawewa","Sampaltivu","Sampur","Samudragama","Serunuwara","Seruwila","Sirajnagar","Somapura","Tampalakamam","Thirukadaloor","Tiriyayi","Toppur","Trincomalee","Trincomalee Town","Uppaveli","Vellamanal","Wanela"],
  "Kurunegala":["Alawwa","Ambanpola","Ataragalla","Awulegama","Balalla","Bamunukotuwa","Bandara Koswatta","Bogahamulla","Bopitiya","Bujjomuwa","Dambadeniya","Deegalla","Demataluwa","Diddeniya","Divullegoda","Dodangaslanda","Etungahakotuwa","Galgamuwa","Giriulla","Gokaralla","Halmillawewa","Heraliyawela","Hindagolla","Hiruwalpola","Horambawa","Hulogedara","Hulugalla","Ibbagamuwa","Ilukhena","Indulgodakanda","Inguruwatta","Iriyagolla","Ithanawatta","Kadigawa","Kahapathwala","Kalugamuwa","Kanadeniyawala","Kanattewewa","Katupota","Kekunagolla","Keppitiwalana","Kirimetiyawa","Kirindigalla","Kithalawa","Kobeigane","Kohilagedara","Konwewa","Kosdeniya","Kosgolla","Kotawehera","Kudagalagamuwa","Kudakathnoruwa","Kuliyapitiya","Kumbukgeta","Kumbukwewa","Kuratihena","Kurunegala","Kurunegala Town","Labbala","Lbbagamuwa","Lonahettiya","Madahapola","Madakumburumulla","Maduragoda","Maeliya","Mahagalkadawala","Mahagirilla","Mahamukalanyaya","Mahananneriya","Maharachchimulla","Maho","Makulpotha","Makulwewa","Malagane","Malkaduwawa","Malpitiya","Mandapola","Maspotha","Mawathagama","Meegalawa","Meewellawa","Melsiripura","Metikumbura","Metiyagane","Minhettiya","Minuwangete","Mirihanegama","Moragane","Moragollagama","Munamaldeniya","Nabadewa","Nagollagama","Nagollagoda","Nakkawatta","Narammala","Narangoda","Nawatalwatta","Nelliya","Nikadalupotha","Nikaweratiya","Padeniya","Padiwela","Pahalagiribawa","Pahamune","Palukadawala","Panadaragama","Panagamuwa","Panaliya","Panliyadda","Pannala","Pansiyagama","Periyakadneluwa","Pihimbiya Ratmale","Pihimbuwa","Pilessa","Polgahawela","Polpitigama","Pothuhera","Puswelitenna","Ridigama","Sandalankawa","Sirisethagama","Siyambalagamuwa","Solewewa","Sunandapura","Talawattegedara","Tambutta","Thalahitimulla","Thalakolawewa","Thalwita","Thambagalla","Tharana Udawela","Thimbiriyawa","Thorayaya","Tisogama","Torayaya","Tuttiripitigama","Udubaddawa","Uhumiya","Usgala Siyabmalangamuwa","Wadakada","Wadumunnegedara","Wannilhalagama","Wannirasnayakapura","Warawewa","Wariyapola","Watuwatta","Welawa Junction","Welipennagahamulla","Wellagala","Wellarawa","Wellawa","Wennoruwa","Weuda","Wewagama","Yakwila"],
  "Puttalam":["Adippala","Anamaduwa","Andigama","Angunawila","Bangadeniya","Baranankattuwa","Battuluoya","Bingiriya","Bujjampola","Chilaw","Dankotuwa","Dunkannawa","Eluwankulama","Ettale","Ihala Kottaramulla","Ihala Puliyankulama","Kakkapalliya","Kalpitiya","Karativponparappi","Karuwalagaswewa","Katuneriya","Kirimundalama","Kudawewa","Kumarakattuwa","Kuruketiyawa","Lihiriyagama","Lunuwila","Madampe","Madurankuliya","Mahauswewa","Marawila","Mundel","Muttibendivila","Nainamadama","Nalladarankattuwa","Nattandiya","Nawagattegama","Norachcholai","Palaviya","Pallama","Palliwasalturai","Pothuwatawana","Puttalam","Puttalam Town","Rajakadaluwa","Saliyawewa Junction","Tabbowa","Talawila Church","Toduwawa","Udappu","Udappuwa","Uridyawa","Uriyawa","Vanathawilluwa","Waikkal","Watugahamulla","Wennappuwa","Wilpotha","Yogiyana"],
  "Anuradhapura":["Andiyagala","Anuradhapura","Anuradhapura Town","Awukana","Dematawewa","Dunumadalawa","Elayapattuwa","Eppawala","Etaweeragollewa","Galenbindunuwewa","Galkadawala","Galkiriyagama","Galnewa","Gambirigaswewa","Gemunupura","Gonahaddenawa","Habarana","Halmillawetiya","Halmillewa","Hidogama","Horowpothana","Hurulunikawewa","Ihalagama","Ipalogama","Kahatagasdigiliya","Kahatagasdigliya","Kalaoya","Kalawedi Ulpotha","Karagahawewa","Kebithigollawa","Kekirawa","Kendewa","Kirigalwewa","Madatugama","Maha Elagamuwa","Mahabulankulama","Mahailluppallama","Mahawilachchiya","Mailagaswewa","Maneruwa","Maradankadawala","Medawachchiya","Meegodawewa","Megodawewa","Mihintale","Morakewa","Nachchaduwa","Nochchiyagama","Nuwaragam Palatha","Padavi Siripura","Padavi Siritissapura","Padaviya","Parakumpura","Parangiyawadiya","Parasangahawewa","Pemaduwa","Pulmoddai","Rajanganaya","Rambewa","Ranorawa","Saliyapura","Siyambalewa","Talawa","Tambuttegama","Telhiriyawa","Thalawa","Thambuttegama","Thanthirimale","Thirappane","Tittagonewa","Udunuwara Colony","Wahalkada","Welimuwapotana","Welioya Project"],
  "Polonnaruwa":["Aluthwewa","Alutwewa","Aralangawila","Aselapura","Attanakadawala","Bakamuna","Dalukana","Damminna","Dewagala","Dimbulagala","Divulankadawala","Divuldamana","Diyabeduma","Diyasenpura","Elahera","Ellewewa","Galamuna","Galoya Junction","Giritale","Hansayapalama","Hingurakdamana","Hingurakgoda","Jayanthipura","Jayasiripura","Kaduruwela","Kalingaela","Kalukele Badanagala","Kashyapapura","Kawudulla","Kawuduluwewa","Kottapitiya","Kumaragama","Lakshauyana","Maduruoya","Maha Ambagaswewa","Mahatalakolawewa","Mahawela Sinhapura","Mampitiya","Manampitiya","Medirigiriya","Meegaswewa","Minneriya","Mutugala","Nawasenapura","Nelumwewa","Nuwaragala","Onegama","Orubendi Siyambalawa","Palugasdamana","Parakrama Samudraya","Pelatiyawa","Pimburattewa","Polonnaruwa","Polonnaruwa Town","Pulastigama","Sevanapitiya","Sinhagama","Sungavila","Talpotha","Tamankaduwa","Tambala","Unagalavehera","Welikanda","Wijayabapura","Yodaela","Yudaganawa"],
  "Badulla":["Akkarasiyaya","Aluketiyawa","Aluththaramma","Aluttaramma","Ambadandegama","Ambagahawatte","Ambagasdowa","Amunumulla","Arawa","Arawakumbura","Arawatta","Atakiriya","Badulla","Badulla Town","Baduluoya","Ballaketuwa","Bambarapana","Bandarawela","Beramada","Bibilegama","Bogahakumbura","Boragas","Boralanda","Bowela","Dambana","Demodara","Diganatenna","Dikkapitiya","Dimbulana","Divulapelessa","Diyatalawa","Diyathalawa","Dulgolla","Egodawela","Ella","Ettempitiya","Gadunna","Galauda","Galedanda","Galporuyaya","Gamewela","Gawarawela","Girandurukotte","Godunna","Guruthalawa","Haldummulla","Hali","Hali-ela","Hangunnawa","Haputale","Hawanakumbura","Hebarawa","Heeloya","Helahalpe","Helapupula","Hewanakumbura","Hingurukaduwa","Hopton","Idalgashinna","Jangulla","Kabillawela","Kahataruppa","Kalubululanda","Kalugahakandura","Kalupahana","Kandaketiya","Kandegedara","Kandepuhulpola","Kebillawela","Kendagolla","Keppetipola","Keselpotha","Ketawatta","Kiriwanagama","Koslanda","Kotamuduna","Kuruwitenna","Kuttiyagolla","Landewela","Liyanagahawela","Lunugala","Lunuwatta","Madulsima","Mahiyangana","Mahiyanganaya","Makulella","Malgoda","Maliyadda","Mapakadawewa","Maspanna","Maussagolla","Medawela Udukinda","Medawelagama","Meegahakivula","Metigahatenna","Mirahawatta","Miriyabedda","Miyanakandura","Namunukula","Narangala","Nelumgama","Nikapotha","Nugatalawa","Ohiya","Pahalarathkinda","Pallekiruwa","Passara","Pathanewatta","Pattiyagedara","Pelagahatenna","Perawella","Pitamaruwa","Pitapola","Poonagala","Puhulpola","Ratkarawwa","Rideemaliyadda","Rilpola","Silmiyapura","Sirimalgoda","Sorabora Colony","Soragune","Soranathota","Spring Valley","Taldena","Tennepanguwa","Timbirigaspitiya","Uduhawara","Uraniya","Uva Deegalla","Uva Karandagolla","Uva Mawelagama","Uva Tenna","Uva Tissapura","Uva Uduwara","Uvaparanagama","Welimada","Wewatta","Wineethagama","Yalagamuwa","Yalwela"],
  "Monaragala":["Angunakolawewa","Ayiwela","Badalkumbura","Baduluwela","Bakinigahawela","Balaharuwa","Bibile","Buddama","Buttala","Dambagalla","Diyakobala","Dombagahawela","Ekamutugama","Ekiriyankumbura","Ethimalewewa","Ettiliwewa","Galabedda","Hambegamuwa","Hulandawa","Inginiyagala","Kandaudapanguwa","Kandawinna","Kataragama","Kiriibbanwewa","Kotagama","Kotawehera Mankada","Kotiyagala","Kudaoya","Kumbukkana","Mahagama Colony","Marawa","Mariarawa","Medagama","Medagana","Monaragala","Monaragala Town","Moretuwegama","Nakkala","Nannapurawa","Nelliyadda","Nilgala","Obbegoda","Okkampitiya","Pangura","Pitakumbura","Randeniya","Ruwalwela","Sella Kataragama","Sewanagala","Siyambalagane","Siyambalanduwa","Suriara","Tanamalila","Tanamalwila","Uva Gangodagama","Uva Kudaoya","Uva Pelwatta","Warunagama","Wedikumbura","Weherayaya Handapanagala","Wellawaya","Wilaoya"],
  "Ratnapura":["Akarella","Atakalanapnna","Ayagama","Balangoda","Batatota","Belihuloya","Bolthumbe","Bulutota","Dambuluwana","Dela","Delwala","Demuwatha","Dodampe","Doloswalakanda","Dumbara Manana","Eheliyagoda","Ekamuthugama","Elapatha","Ellagawa","Ellawala","Embilipitiya","Erepola","Gabbela","Gallella","Gangeyaya","Gawaragiriya","Getahetta","Gillimale","Godagampola","Godakawela","Gurubewilagama","Halpe","Halwinna","Handagiriya","Hapugastenna","Hatangala","Hatarabage","Hiramadagama","Ihalagalagama","Imbulpe","Ittakanda","Kahangama","Kahawatta","Kahawatte","Kalawana","Kalthota","Kaltota","Karandana","Karangoda","Karawita","Kella Junction","Kiribbanwewa","Kiriella","Kolambageara","Kolombugama","Kolonna","Kudawa","Kuruwita","Madalagama","Madampe","Mahagamakoloniya","Mahawalatenna","Makandura Sabara","Matuwagalagama","Meddekanda","Minipura Dumbara","Mitipola","Morahela","Mulendiyawala","Nawalakanda","Nivithigala","Omalpe","Opanayaka","Padalangala","Pallebedda","Pambagolla","Panamura","Panawala","Parakaduwa","Pebotuwa","Pelmadulla","Pimbura","Pinnawala","Rajawaka","Rakwana","Ranwala","Rassagala","Ratna Hangamuwa","Ratnapura","Ratnapura Town","Samanalawewa","Sevanagala","Sri Palabaddala","Sudagala","Teppanawa","Tunkama","Udakarawita","Udaniriella","Udawalawe","Ullinduwawa","Veddagala","Vijeriya","Waleboda","Watapotha","Waturawa","Weligepola","Welipathayaya","Wewelwatta","Wikiliya"],
  "Kegalle":["Alawatura","Algama","Aluthnuwara","Ambalakanda","Ambulugala","Amitirigala","Ampagala","Anhettigama","Aranayaka","Aranayake","Aruggammana","Atale","Batuwita","Beligala","Berannawa","Bopitiya","Boralankada","Bossella","Bulathkohupitiya","Damunupola","Daraniyagala","Debathgama","Dedigama","Dedugala","Deewala Pallegama","Dehiowita","Deldeniya","Deloluwa","Deraniyagala","Dewalegama","Dewanagala","Dombemada","Dorawaka","Dunumala","Galapitamada","Galatara","Galigamuwa","Galpatha","Gantuna","Gonagala","Hakabellawaka","Hakahinna","Hakbellawaka","Hawadiwela","Helamada","Hemmatagama","Hettimulla","Hewadiwela","Hingula","Hinguralakanda","Hiriwadunna","Imbulana","Imbulgasdeniya","Kabagamuwa","Kannattota","Kegalle","Kegalle Town","Kehelpannala","Kithulgala","Kitulgala","Kondeniya","Kotiyakumbura","Lewangama","Mahapallegama","Maharangalla","Makehelwala","Malalpola","Maliboda","Malmaduwa","Mawanella","Migastenna","Miyanawita","Molagoda","Morontota","Nelumdeniya","Niyadurupola","Noori","Parape","Pattampitiya","Pitagaldeniya","Rambukkana","Ruwanwella","Seaforth Colony","Talgaspitiya","Teligama","Thatawella","Tholangamuwa","Thotawella","Tulhiriya","Tuntota","Udagaldeniya","Udapotha","Udumulla","Undugoda","Ussapitiya","Wahakula","Waharaka","Warakapola","Watura","Weeoya","Wegalla","Welihelatenna","Weragala","Yatagama","Yatapana","Yatiyantota","Yattogoda"]
};
const STL = {received:"Received",confirmed:"Confirmed",packed:"Packed",out:"Out for delivery",delivered:"Delivered",cancelled:"Cancelled"};
const ICON_BOX = '<svg viewBox="0 0 24 24"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg>';
const ICON_HEART = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>';
const ICON_PIN = '<svg viewBox="0 0 24 24"><path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/></svg>';

const CSS = `#accModal{position:fixed;inset:0;background:#f3f3f3;z-index:86;overflow-y:auto;color:#111}
.ac-top{background:#fff;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #eee;position:sticky;top:0;z-index:1}
.ac-top h2{font-size:18px;text-align:center;flex:1}
.ac-top button{background:none;border:0;font-size:16px;width:auto;padding:4px 6px;color:#111;min-width:50px;text-align:left}
.ac-top span{min-width:50px}
.ac-body{padding:14px 16px 40px;max-width:560px;margin:auto}
.ac-hi{font-size:20px;margin:6px 0 12px}
.ac-gold{width:100%;padding:14px;background:#c49a5c;color:#fff;border:0;border-radius:8px;font-weight:700;font-size:16px;margin-bottom:14px}
.ac-tiles{display:grid;grid-template-columns:repeat(3,1fr);background:#fff;border-radius:10px;padding:14px 6px;margin-bottom:12px}
.ac-tiles button{background:none;border:0;font-size:13px;color:#111;display:flex;flex-direction:column;align-items:center;gap:6px;width:auto;margin:0}
.ac-tiles svg{width:26px;height:26px;fill:none;stroke:#8a6a1f;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.ac-list{background:#fff;border-radius:10px;margin-bottom:12px;overflow:hidden}
.ac-list>*{display:flex;width:100%;justify-content:space-between;align-items:center;background:#fff;border:0;border-bottom:1px solid #eee;padding:15px 14px;font-size:15px;color:#111;text-align:left;margin:0;text-decoration:none;cursor:pointer}
.ac-list>*:last-child{border-bottom:0}
.ac-list>*::after{content:"\\203A";color:#999;font-size:20px}
.ac-card{background:#fff;border-radius:10px;padding:14px;margin-bottom:12px;font-size:15px;line-height:1.5}
.ac-f label{font-size:13px;color:#555;display:block;margin:8px 0 4px}
.ac-f input,.ac-f select,.ac-f textarea{width:100%;padding:12px;border:1px solid #ccc;border-radius:8px;font:inherit;font-size:16px;background:#fff;margin-bottom:4px}
.ac-f input:disabled{background:#eee;color:#666}
.ac-f .ac-chk{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:14px;color:#111}
.ac-f .ac-chk input{width:20px;height:20px;margin:0}
.ac-btn{width:100%;padding:13px;background:#111;color:#f3d27a;border:0;border-radius:8px;font-weight:700;font-size:16px;margin-top:10px}
.ac-sec{width:100%;padding:12px;background:#eee;color:#111;border:0;border-radius:8px;font-weight:700;margin-top:10px}
.ac-danger{width:100%;padding:12px;background:#fff;color:#c62828;border:1px solid #c62828;border-radius:8px;font-weight:700;margin-top:10px}
.ac-tabs{display:flex;gap:6px;margin-bottom:12px}
.ac-tabs button{flex:1;padding:10px;border:1px solid #111;background:#fff;color:#111;border-radius:8px;font-weight:700;width:auto;margin:0}
.ac-tabs button.on{background:#111;color:#f3d27a}
.ac-err{color:#c62828;font-size:14px;margin-top:6px;min-height:18px}
.ac-ord{border-bottom:1px solid #eee;padding:10px 0;font-size:14px}
.ac-ord:last-child{border-bottom:0}
.ac-ord button{margin-top:6px;padding:8px 12px;border:1px solid #111;background:#fff;color:#111;border-radius:6px;font-weight:700;width:auto}
.ac-addr{border-bottom:1px solid #eee;padding:12px 0;font-size:14px;line-height:1.45}
.ac-addr:last-child{border-bottom:0}
.ac-addr button{margin:8px 6px 0 0;padding:7px 12px;border:1px solid #111;background:#fff;color:#111;border-radius:6px;font-weight:700;font-size:13px;width:auto}
.ac-addr button.d{border-color:#c62828;color:#c62828}
.ac-badge{display:inline-block;background:#111;color:#f3d27a;border-radius:6px;padding:1px 8px;font-size:11px;font-weight:700;margin-left:6px}
.ac-muted{color:#666;font-size:13px}`;

let P = null, view = "home", curOrders = [], editAddr = null;

const getTok = () => { try { return localStorage.getItem(TK) || ""; } catch (e) { return ""; } };
const setTok = t => { try { t ? localStorage.setItem(TK, t) : localStorage.removeItem(TK); } catch (e) {} };
// shop.js uses this so the server knows the customer is signed in (needed for the first order discount).
window.getMaxToken = getTok;
const dateTxt = t => new Date(t).toLocaleString("en-GB", { timeZone: "Asia/Colombo" });

function post(body) {
  return fetch("/api/account", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    .then(async r => ({ ok: r.ok, status: r.status, d: await r.json().catch(() => ({})) }))
    .catch(() => ({ ok: false, status: 0, d: { error: "Network error. Please try again." } }));
}
async function loadProfile() {
  const t = getTok(); P = null;
  if (!t) return;
  try {
    const r = await fetch("/api/account", { headers: { authorization: "Bearer " + t } });
    if (r.ok) { const d = await r.json(); P = d.profile; P.orders = d.orders || []; P.addresses = d.addresses || []; }
    else if (r.status === 401) setTok("");
  } catch (e) {}
}

// ---- Checkout: saved addresses ----
const defAddr = () => P && P.addresses && (P.addresses.find(a => a.is_default) || P.addresses[0]);
function addrLine(a) { return a.address + (a.city ? ", " + a.city : "") + (a.postal ? " " + a.postal : ""); }
function setField(id, val) {
  const e = document.getElementById(id); if (!e) return;
  e.value = val || "";
  e.dispatchEvent(new Event("input", { bubbles: true }));
}
// Put one saved address into the checkout form.
function applyAddr(a) {
  if (!a) return;
  if (window.msApplyAddr) return window.msApplyAddr(a);
  setField("name", a.name); setField("phone", a.phone); setField("phone2", a.phone2);
  setField("district", a.district); setField("addr", addrLine(a));
}
// Drop-down at the top of the delivery details page: choose a saved address, or type a different one.
function refreshPicker() {
  const co = document.querySelector("#checkout .co"); if (!co) return;
  let sel = document.getElementById("addrPick");
  if (!P || !P.addresses || !P.addresses.length) { if (sel) sel.remove(); return; }
  if (!sel) {
    sel = document.createElement("select"); sel.id = "addrPick";
    sel.style.cssText = "width:100%;padding:12px;border:1px solid var(--line);border-radius:6px;margin-bottom:10px;font:inherit;font-size:15px";
    sel.addEventListener("change", () => {
      if (!P) return;
      const a = P.addresses.find(x => String(x.id) === sel.value);
      if (a) applyAddr(a);
      else ["name", "phone", "phone2", "addr", "district"].forEach(id => setField(id, ""));
    });
    co.insertBefore(sel, co.firstChild);
  }
  const d = defAddr();
  sel.innerHTML = P.addresses.map(a => '<option value="' + a.id + '">' + esc(a.name + " · " + (a.city || a.district)) + (a.is_default ? " ★" : "") + '</option>').join("")
    + '<option value="">+ Enter a different address</option>';
  if (d) sel.value = String(d.id);
}
// Fill the checkout form with the default saved address (only when the form is empty).
function fillCheckout() {
  refreshPicker();
  if (window.msFill) return window.msFill();
  if (!P) return;
  const nm = document.getElementById("name");
  if (!nm || nm.value) return;
  const d = defAddr();
  if (d) applyAddr(d);
  else { setField("name", P.name); setField("phone", P.phone); setField("phone2", P.phone2); setField("addr", P.address); setField("district", P.district); }
}
function serverBills() {
  return (P && P.orders || []).map(o => ({
    code: o.code, created: o.created, name: o.name, phone1: o.phone1, phone2: o.phone2,
    district: o.district, address: o.address, status: o.status, total: o.total,
    items: (o.items || []).map(i => ({ name: i.name, size: i.size, color: i.color, qty: i.qty, amount: (Number(i.price) || 0) * i.qty }))
  }));
}

function homeHtml() {
  const guest = !P;
  return '<h3 class="ac-hi">Hi, ' + esc(guest ? "Guest" : P.name) + '!</h3>'
    + (guest ? '<button class="ac-gold" data-act="goSignin">Sign Up or Sign in</button>' : '')
    + '<div class="ac-tiles">'
    +   '<button data-act="purchases">' + ICON_BOX + '<span>Purchases</span></button>'
    +   '<button data-act="lists">' + ICON_HEART + '<span>My Lists</span></button>'
    +   '<button data-act="addresses">' + ICON_PIN + '<span>Addresses</span></button>'
    + '</div>'
    + '<div class="ac-list">'
    +   '<button data-act="settings">Settings</button>'
    +   '<a href="https://wa.me/' + WHATSAPP + '" target="_blank" rel="noopener">Contact Us</a>'
    +   '<button data-act="faq">FAQs</button>'
    +   '<button data-act="about">About Us</button>'
    +   (guest ? '' : '<button data-act="logout">Log out</button>')
    + '</div>';
}
function authHtml() {
  const up = view === "signup";
  return '<div class="ac-tabs"><button data-act="tabIn" class="' + (up ? '' : 'on') + '">Sign in</button>'
    + '<button data-act="tabUp" class="' + (up ? 'on' : '') + '">Sign up</button></div>'
    + '<div class="ac-card ac-f">'
    + (up ? '<label>Name</label><input id="aN" autocomplete="name">' : '')
    + '<label>Phone number</label><input id="aP" inputmode="tel" placeholder="07XXXXXXXX">'
    + '<label>4-digit PIN</label><input id="aPin" type="password" inputmode="numeric" maxlength="4">'
    + (up ? '<label>Second phone (optional)</label><input id="aP2" inputmode="tel">'
      + '<label>District</label><select id="aD"><option value="">Select district</option>' + DISTRICTS.map(d => '<option value="' + d + '">' + d + '</option>').join("") + '</select>'
      + '<label>Delivery address</label><textarea id="aA" rows="3"></textarea>' : '')
    + (up ? '<div id="aCodeRow" style="display:none"><label>SMS code (sent to your phone)</label><input id="aCode" inputmode="numeric" maxlength="6" autocomplete="one-time-code"><a href="#" data-act="resendCode" style="display:block;margin-top:6px;color:#1a7f37;font-weight:600">Send the code again</a></div>' : '')
    + '<button class="ac-btn" id="aGo" data-act="' + (up ? 'doSignup' : 'doLogin') + '">' + (up ? 'Create account' : 'Sign in') + '</button>'
    + '<div class="ac-err" id="aErr"></div>'
    + (up ? '' : '<a href="#" data-act="goReset" style="display:block;text-align:center;margin-top:12px;color:#1a7f37;font-weight:600;text-decoration:none">Forgot your PIN? Get an SMS code</a><a href="https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent("Hi Max Style, I forgot my PIN. Please reset it for me. My phone number: ") + '" onclick="var i=document.getElementById(\'aP\');this.href=\'https://wa.me/' + WHATSAPP + '?text=\'+encodeURIComponent(\'Hi Max Style, I forgot my PIN. Please reset it for me. My phone number: \'+(i?i.value.trim():\'\'))" target="_blank" rel="noopener" style="display:block;text-align:center;margin-top:12px;color:#1a7f37;font-weight:600;text-decoration:none">Forgot your PIN? Message us on WhatsApp</a>')
    + '</div>';
}
function resetHtml() {
  return '<div class="ac-card ac-f"><p style="margin:0 0 8px;font-size:14px">Enter your phone number. We will send you a code by SMS, then you choose a new PIN.</p>'
    + '<label>Phone number</label><input id="aP" inputmode="tel" placeholder="07XXXXXXXX">'
    + '<button class="ac-btn" data-act="sendReset" style="margin-top:8px">Send SMS code</button>'
    + '<div id="aRst" style="display:none"><label>SMS code</label><input id="aCode" inputmode="numeric" maxlength="6" autocomplete="one-time-code">'
    + '<label>New 4-digit PIN</label><input id="aPin" type="password" inputmode="numeric" maxlength="4">'
    + '<button class="ac-btn" data-act="doReset" style="margin-top:8px">Save new PIN</button></div>'
    + '<div class="ac-err" id="aErr"></div>'
    + '<a href="https://wa.me/' + WHATSAPP + '" target="_blank" rel="noopener" style="display:block;text-align:center;margin-top:12px;color:#1a7f37;font-weight:600;text-decoration:none">No SMS? Message us on WhatsApp</a></div>';
}
function purchases() {
  curOrders = P ? serverBills() : loadMyOrders();
  if (!curOrders.length) {
    return '<div class="ac-card">No orders yet.</div>' + (P ? '' : '<button class="ac-gold" data-act="goSignin">Sign in to see orders from any phone</button>');
  }
  return '<div class="ac-card">' + curOrders.map((b, i) =>
    '<div class="ac-ord"><b>' + esc(b.code) + '</b> · Rs. ' + fmt(b.total) + (b.status ? ' · ' + esc(STL[b.status] || b.status) : '')
    + '<br><span class="ac-muted">' + esc(dateTxt(b.created)) + '</span><br>'
    + '<span class="ac-muted">Delivery within 5 working days, by ' + esc(deliveryText(b.created)) + '</span><br>'
    + '<button data-bill="' + i + '">Download bill</button>'
    + ((P && b.status === 'out') ? ' <button data-confirm="' + i + '">I received my order</button>' : '')
    + '</div>').join("") + '</div>';
}

// ---- Addresses page (list) and the add/edit form ----
function addressesHtml() {
  if (!P) return '<div class="ac-card">Sign in to save addresses.</div><button class="ac-gold" data-act="goSignin">Sign Up or Sign in</button>';
  const list = P.addresses || [];
  return '<button class="ac-gold" data-act="addrNew">+ Add new address</button>'
    + (list.length ? '<div class="ac-card">' + list.map(a =>
        '<div class="ac-addr"><b>' + esc(a.name) + '</b>' + (a.is_default ? '<span class="ac-badge">Default</span>' : '')
        + '<br>' + esc(a.address) + '<br>' + esc([a.city, a.district].filter(Boolean).join(", ")) + (a.postal ? ' · ' + esc(a.postal) : '')
        + '<br><span class="ac-muted">' + esc(a.phone) + (a.phone2 ? ' / ' + esc(a.phone2) : '') + '</span><br>'
        + '<button data-ae="' + a.id + '">Edit</button>'
        + (a.is_default ? '' : '<button data-adef="' + a.id + '">Set as default</button>')
        + '<button class="d" data-ad="' + a.id + '">Delete</button></div>').join("") + '</div>'
      : '<div class="ac-card">No saved addresses yet. Tap "Add new address".</div>');
}
function cityOptions(district, selected) {
  const list = CITIES[district] || [];
  const inList = list.includes(selected);
  return '<option value="">Select city</option>'
    + list.map(c => '<option value="' + esc(c) + '"' + (c === selected ? ' selected' : '') + '>' + esc(c) + '</option>').join("")
    + '<option value="__other"' + (selected && !inList ? ' selected' : '') + '>Other</option>';
}
function addrFormHtml() {
  const a = editAddr || {};
  const isNew = !a.id;
  const dist = a.district || "";
  const cityOther = a.city && !(CITIES[dist] || []).includes(a.city);
  return '<div class="ac-card ac-f">'
    + '<label>Name</label><input id="fN" autocomplete="name" value="' + esc(isNew ? (P ? P.name : "") : a.name) + '">'
    + '<label>District</label><select id="fD"><option value="">Select district</option>'
    + DISTRICTS.map(d => '<option value="' + d + '"' + (d === dist ? ' selected' : '') + '>' + d + '</option>').join("") + '</select>'
    + '<label>City</label><select id="fC">' + cityOptions(dist, a.city) + '</select>'
    + '<input id="fCo" placeholder="Type your city" style="display:' + (cityOther ? 'block' : 'none') + '" value="' + esc(cityOther ? a.city : "") + '">'
    + '<label>Postal code</label><input id="fPo" inputmode="numeric" maxlength="10" value="' + esc(a.postal || "") + '">'
    + '<label>Address</label><textarea id="fA" rows="3">' + esc(a.address || "") + '</textarea>'
    + '<label>Phone number</label><input id="fP" inputmode="tel" value="' + esc(isNew ? (P ? P.phone : "") : a.phone) + '">'
    + '<label>Second phone number (optional)</label><input id="fP2" inputmode="tel" value="' + esc(a.phone2 || "") + '">'
    + (isNew || !a.is_default ? '<label class="ac-chk"><input type="checkbox" id="fDef"' + (isNew && !(P.addresses || []).length ? ' checked disabled' : '') + '> Make this my default address</label>' : '')
    + '<button class="ac-btn" data-act="addrSave">Save address</button><div class="ac-err" id="fErr"></div></div>';
}

function settingsHtml() {
  if (!P) return '<div class="ac-card">Sign in to manage your details.</div><button class="ac-gold" data-act="goSignin">Sign Up or Sign in</button>';
  return '<div class="ac-card ac-f"><label>Name</label><input id="sN" value="' + esc(P.name) + '">'
    + '<label>Phone</label><input value="' + esc(P.phone) + '" disabled>'
    + '<button class="ac-btn" data-act="save">Save details</button><div class="ac-err" id="sMsg"></div></div>'
    + '<div class="ac-card ac-f"><b>Change PIN</b>'
    + '<label>Current PIN</label><input id="sOld" type="password" inputmode="numeric" maxlength="4">'
    + '<label>New PIN</label><input id="sNew" type="password" inputmode="numeric" maxlength="4">'
    + '<button class="ac-sec" data-act="pin">Change PIN</button><div class="ac-err" id="pMsg"></div></div>'
    + '<button class="ac-sec" data-act="logout">Log out</button>'
    + '<button class="ac-danger" data-act="delAcc">Delete my account</button><div class="ac-err" id="dMsg"></div>';
}
function infoHtml(html) { return '<div class="ac-card">' + html + '</div>'; }

const TITLES = {home:"My Account",signin:"Sign in",signup:"Sign up",reset:"Reset PIN",purchases:"My orders / Bills",settings:"Settings",about:"About Us",faq:"FAQs",addresses:"My Addresses",addrform:"Address"};
function render() {
  const m = ensure();
  // Keep the browser history entry in sync with the page being shown.
  if (history.state && history.state.ac) history.replaceState({ ac: 1, d: history.state.d || 0, v: view }, "");
  let body = "";
  if (view === "home") body = homeHtml();
  else if (view === "signin" || view === "signup") body = authHtml();
  else if (view === "reset") body = resetHtml();
  else if (view === "purchases") body = purchases();
  else if (view === "addresses") body = addressesHtml();
  else if (view === "addrform") body = addrFormHtml();
  else if (view === "settings") body = settingsHtml();
  else if (view === "about") body = infoHtml("<p><b>Max Style</b><br>Style without limits.</p><p>Delivery within 5 working days.</p><p>Order on WhatsApp for fast help: 0722555929</p>");
  else if (view === "faq") body = infoHtml("<p><b>How long does delivery take?</b><br>Within 5 working days from the order date.</p><p><b>Where can I see my orders?</b><br>Open My Account, then Purchases.</p><p><b>Need help?</b><br>Message us on WhatsApp.</p>");
  const title = view === "addrform" ? (editAddr && editAddr.id ? "Edit address" : "New address") : TITLES[view];
  m.innerHTML = '<div class="ac-top"><button data-act="back">' + (view === "home" ? "✕" : "← Back") + '</button><h2>' + title + '</h2><span></span></div><div class="ac-body">' + body + '</div>';
}

function ensure() {
  if (!document.getElementById("accStyle")) {
    const s = document.createElement("style"); s.id = "accStyle"; s.textContent = CSS; document.head.appendChild(s);
  }
  let m = document.getElementById("accModal");
  if (!m) {
    m = document.createElement("div"); m.id = "accModal"; document.body.appendChild(m);
    m.addEventListener("click", e => {
      const b = e.target.closest("[data-act],[data-bill],[data-confirm],[data-ae],[data-ad],[data-adef]");
      if (!b || !m.contains(b)) return;
      if (b.tagName === "A") e.preventDefault();
      if (b.hasAttribute("data-bill")) { const bill = curOrders[+b.getAttribute("data-bill")]; if (bill) downloadBill(bill); return; }
      if (b.hasAttribute("data-confirm")) { const o = curOrders[+b.getAttribute("data-confirm")]; if (o) confirmOrder(o.code); return; }
      if (b.hasAttribute("data-ae")) { editAddr = (P.addresses || []).find(a => String(a.id) === b.getAttribute("data-ae")) || null; if (editAddr) goView("addrform"); return; }
      if (b.hasAttribute("data-adef")) { addrDefault(b.getAttribute("data-adef")); return; }
      if (b.hasAttribute("data-ad")) { addrDelete(b.getAttribute("data-ad")); return; }
      act(b.getAttribute("data-act"));
    });
    // District -> city list; "Other" city shows a text box.
    m.addEventListener("change", e => {
      if (e.target.id === "fD") {
        const c = document.getElementById("fC"), o = document.getElementById("fCo");
        if (c) c.innerHTML = cityOptions(e.target.value, "");
        if (o) { o.style.display = "none"; o.value = ""; }
      }
      if (e.target.id === "fC") {
        const o = document.getElementById("fCo");
        if (o) o.style.display = e.target.value === "__other" ? "block" : "none";
      }
    });
  }
  return m;
}

// Customer marks an order as received.
async function confirmOrder(code) {
  const r = await post({ action: "confirm", token: getTok(), code: code });
  if (!r.ok) { alert(r.d.error || "Could not confirm the order"); return; }
  await loadProfile(); view = "purchases"; render();
}
async function addrDefault(id) {
  const r = await post({ action: "addrDefault", token: getTok(), id: Number(id) });
  if (!r.ok) { alert(r.d.error || "Could not change the default address"); return; }
  await loadProfile(); refreshPicker(); render();
}
async function addrDelete(id) {
  if (!confirm("Delete this address?")) return;
  const r = await post({ action: "addrDelete", token: getTok(), id: Number(id) });
  if (!r.ok) { alert(r.d.error || "Could not delete the address"); return; }
  await loadProfile(); refreshPicker(); render();
}

// Moving to a sub-page adds a history entry, so the phone back button returns to the previous page.
function goView(next) {
  view = next;
  const d = (history.state && history.state.ac ? history.state.d || 0 : 0) + 1;
  history.pushState({ ac: 1, d: d, v: next }, "");
  return render();
}

async function act(a) {
  const v = id => { const e = document.getElementById(id); return e ? e.value.trim() : ""; };
  const err = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
  if (a === "back") { if (view === "home") return closeAccount(); return history.back(); }
  if (a === "goSignin" || a === "tabIn") return goView("signin");
  if (a === "tabUp") return goView("signup");
  if (a === "purchases" || a === "settings" || a === "about" || a === "faq" || a === "addresses") return goView(a);
  if (a === "addrNew") {
    if ((P.addresses || []).length >= 10) return alert("You can save up to 10 addresses");
    editAddr = null; return goView("addrform");
  }
  if (a === "lists") { closeAccount(); const w = document.getElementById("wishBtn"); if (w) w.click(); return; }
  if (a === "doLogin") {
    const r = await post({ action: "login", phone: v("aP"), pin: v("aPin") });
    if (!r.ok) return err("aErr", r.d.error || "Could not sign in");
    setTok(r.d.token); await loadProfile(); fillCheckout(); view = "home"; return render();
  }
  if (a === "goReset") return goView("reset");
  if (a === "sendReset") {
    const r = await post({ action: "sendCode", purpose: "reset", phone: v("aP") });
    if (!r.ok) return err("aErr", r.d.error || "Could not send the code");
    if (r.d.sms === false) return err("aErr", "SMS reset is not available right now. Please message us on WhatsApp.");
    const box = document.getElementById("aRst"); if (box) box.style.display = "block";
    return err("aErr", "If this number has an account, a code was sent by SMS.");
  }
  if (a === "doReset") {
    const r = await post({ action: "resetPin", phone: v("aP"), code: v("aCode"), new_pin: v("aPin") });
    if (!r.ok) return err("aErr", r.d.error || "Could not reset the PIN");
    setTok(r.d.token); await loadProfile(); fillCheckout(); view = "home"; return render();
  }
  if (a === "resendCode") {
    const r = await post({ action: "sendCode", purpose: "signup", phone: v("aP") });
    return err("aErr", r.ok ? "Code sent." : (r.d.error || "Could not send the code"));
  }
  if (a === "doSignup") {
    // Step 1: when SMS is set up, send a code and wait for it. Step 2: create the account with the code.
    const row = document.getElementById("aCodeRow");
    if (row && row.style.display === "none") {
      if (!v("aN")) return err("aErr", "Enter your name");
      if (v("aP").replace(/\D/g, "").length < 9) return err("aErr", "Enter a valid phone number");
      if (!/^\d{4}$/.test(v("aPin"))) return err("aErr", "PIN must be 4 digits");
      const c = await post({ action: "sendCode", purpose: "signup", phone: v("aP") });
      if (!c.ok) return err("aErr", c.d.error || "Could not send the code");
      if (c.d.sms !== false) {
        row.style.display = "block";
        const g = document.getElementById("aGo"); if (g) g.textContent = "Verify & create account";
        return err("aErr", "We sent a 6-digit code by SMS.");
      }
    }
    const r = await post({ action: "signup", name: v("aN"), phone: v("aP"), pin: v("aPin"), code: v("aCode"), phone2: v("aP2"), district: v("aD"), address: v("aA") });
    if (!r.ok) return err("aErr", r.d.error || "Could not create account");
    setTok(r.d.token); await loadProfile(); fillCheckout(); view = "home"; return render();
  }
  if (a === "addrSave") {
    const cityVal = v("fC") === "__other" ? v("fCo") : v("fC");
    const defBox = document.getElementById("fDef");
    const r = await post({
      action: "addrSave", token: getTok(), id: editAddr && editAddr.id ? editAddr.id : 0,
      name: v("fN"), district: v("fD"), city: cityVal, postal: v("fPo"), address: v("fA"),
      phone: v("fP"), phone2: v("fP2"), makeDefault: !!(defBox && defBox.checked)
    });
    if (!r.ok) return err("fErr", r.d.error || "Could not save the address");
    await loadProfile();
    const nm = document.getElementById("name");   // refresh the checkout drop-down and form
    if (nm) nm.value = "";
    fillCheckout();
    editAddr = null;
    return history.back();
  }
  if (a === "save") {
    // Only the name is changed here; the other saved details stay as they are.
    const r = await post({ action: "update", token: getTok(), name: v("sN"), phone2: P.phone2 || "", district: P.district || "", address: P.address || "" });
    if (!r.ok) return err("sMsg", r.d.error || "Could not save");
    await loadProfile(); render(); return err("sMsg", "Saved ✓");
  }
  if (a === "pin") {
    const r = await post({ action: "pin", token: getTok(), old_pin: v("sOld"), new_pin: v("sNew") });
    if (!r.ok) return err("pMsg", r.d.error || "Could not change PIN");
    render(); return err("pMsg", "PIN changed ✓");
  }
  if (a === "delAcc") {
    if (!confirm("Delete your account? Your saved addresses will be removed. This cannot be undone.")) return;
    const pin = prompt("Enter your 4-digit PIN to delete the account:");
    if (pin === null) return;
    const r = await post({ action: "deleteAccount", token: getTok(), pin: String(pin).trim() });
    if (!r.ok) return err("dMsg", r.d.error || "Could not delete the account");
    setTok(""); P = null; refreshPicker(); view = "home"; return render();
  }
  if (a === "logout") {
    await post({ action: "logout", token: getTok() });
    setTok(""); P = null; refreshPicker(); view = "home"; return render();
  }
}

// The My Account page uses browser history, so the phone back button closes it.
function openAccount() {
  hideDrawers();
  view = "home";
  ensure();
  if (!(history.state && history.state.ac)) {
    if (history.state && history.state.dr) history.replaceState({ ac: 1, d: 0, v: "home" }, "");
    else history.pushState({ ac: 1, d: 1, v: "home" }, "");
  }
  render();
  loadProfile().then(() => { fillCheckout(); if (document.getElementById("accModal")) render(); });
}
// Close the page and remove every history entry it added (sub-pages included).
function closeAccount() {
  const m = document.getElementById("accModal"); if (m) m.remove();
  const d = (history.state && history.state.ac) ? (history.state.d || 0) : 0;
  if (d > 0) history.go(-d);
}
window.addEventListener("popstate", () => {
  const m = document.getElementById("accModal");
  if (!m) return;
  if (history.state && history.state.ac) { view = history.state.v || "home"; render(); }
  else m.remove();
});

const accBtn = document.getElementById("accBtn");
if (accBtn) accBtn.addEventListener("click", openAccount);
// When the delivery details page opens, make sure the saved address is filled in.
const nextBtn = document.getElementById("toCheckout");
if (nextBtn) nextBtn.addEventListener("click", () => setTimeout(fillCheckout, 0));
loadProfile().then(fillCheckout);
window.MSAcc = { CITIES: CITIES, getP: () => P, defAddr: () => defAddr(), getTok: getTok };
})();
