import { D as q, S as getSetting, k as setSetting } from "./auth.js";
import { i as aiJSON, n as aiEnabled } from "./ai.js";
import crypto from "node:crypto";
// src/lib/server/freshness.js
var _globalThis;
var _globalThis$__gjlFres;
var KEY = "content_seen";
var MAX_PER_POOL = 4e3;
/**
* pool -> Map(itemId -> stamp). Higher stamp = seen more recently. Kept on globalThis because the
* game server and the website's routes load separate copies of this module in production.
*/
var G = (_globalThis$__gjlFres = (_globalThis = globalThis).__gjlFresh) !== null && _globalThis$__gjlFres !== void 0 ? _globalThis$__gjlFres : _globalThis.__gjlFresh = {
	pools: null,
	clock: 0,
	saveT: null
};
function load() {
	if (G.pools) return;
	G.pools = /* @__PURE__ */ new Map();
	try {
		const raw = getSetting(KEY, null);
		if (raw && typeof raw === "object") {
			G.clock = Number(raw.clock) || 0;
			for (const [pool, entries] of Object.entries(raw.pools || {})) G.pools.set(pool, new Map(entries));
		}
	} catch {}
}
function save() {
	var _G$saveT$unref, _G$saveT;
	clearTimeout(G.saveT);
	G.saveT = setTimeout(() => {
		try {
			const out = {};
			for (const [pool, m] of G.pools) out[pool] = [...m.entries()];
			setSetting(KEY, {
				clock: G.clock,
				pools: out
			});
		} catch (err) {
			console.error("[freshness] save failed", err === null || err === void 0 ? void 0 : err.message);
		}
	}, 2e3);
	(_G$saveT$unref = (_G$saveT = G.saveT).unref) === null || _G$saveT$unref === void 0 || _G$saveT$unref.call(_G$saveT);
}
/** A stable short id for any question / card shape. */
function itemId(it) {
	var _ref, _ref2, _ref3, _ref4, _it$q;
	const text = typeof it === "string" ? it : (_ref = (_ref2 = (_ref3 = (_ref4 = (_it$q = it === null || it === void 0 ? void 0 : it.q) !== null && _it$q !== void 0 ? _it$q : it === null || it === void 0 ? void 0 : it.text) !== null && _ref4 !== void 0 ? _ref4 : it === null || it === void 0 ? void 0 : it.word) !== null && _ref3 !== void 0 ? _ref3 : (it === null || it === void 0 ? void 0 : it.a) != null ? `${it.a}||${it.b}` : null) !== null && _ref2 !== void 0 ? _ref2 : it === null || it === void 0 ? void 0 : it.name) !== null && _ref !== void 0 ? _ref : JSON.stringify(it);
	return crypto.createHash("sha1").update(String(text).toLowerCase().trim()).digest("base64url").slice(0, 10);
}
/**
* Order `items` for a new game: never-seen first (random order), then oldest-seen first.
* Marks the first `markN` as seen now (use for "these N will be played").
*/
function freshOrder(pool, items, markN = 0, shuffle) {
	var _G$pools$get;
	load();
	const seen = (_G$pools$get = G.pools.get(pool)) !== null && _G$pools$get !== void 0 ? _G$pools$get : /* @__PURE__ */ new Map();
	const mixed = shuffle([...items]);
	const jitter = Math.max(1, Math.round(items.length / 6));
	const score = new Map(mixed.map((it, i) => [it, seen.has(itemId(it)) ? seen.get(itemId(it)) + Math.random() * jitter : -1e9 + i]));
	const ordered = mixed.sort((x, y) => score.get(x) - score.get(y));
	if (markN > 0) markSeen(pool, ordered.slice(0, markN));
	return ordered;
}
/** How many of `items` this pool hasn't shown yet. */
function unseenCount(pool, items) {
	load();
	const seen = G.pools.get(pool);
	if (!seen) return items.length;
	let n = 0;
	for (const it of items) if (!seen.has(itemId(it))) n++;
	return n;
}
/** Remember that these items were just shown. */
function markSeen(pool, items) {
	load();
	let seen = G.pools.get(pool);
	if (!seen) G.pools.set(pool, seen = /* @__PURE__ */ new Map());
	for (const it of [].concat(items)) {
		const id = itemId(it);
		seen.delete(id);
		seen.set(id, ++G.clock);
	}
	while (seen.size > MAX_PER_POOL) seen.delete(seen.keys().next().value);
	save();
}
// src/lib/games/content/trivia-more.js
var MORE_TRIVIA = {
	general: `
How many days are in a leap year?|366|365|364|367
What is the smallest prime number?|2|1|3|0
What do you call a word that reads the same backward and forward?|Palindrome|Anagram|Acronym|Homophone
What is the currency of Japan?|Yen|Won|Yuan|Baht
How many sides does an octagon have?|8|6|10|12
How many zeros are in one million?|6|5|7|9
How many weeks are in a year?|52|48|50|56
What color are emeralds?|Green|Blue|Red|Purple
Which language has the most native speakers?|Mandarin Chinese|English|Spanish|Hindi
What is a group of lions called?|Pride|Pack|Herd|Flock
In which country did the ancient Olympic Games begin?|Greece|Italy|Egypt|Turkey
Which metal is liquid at room temperature?|Mercury|Lead|Tin|Aluminum
What shape is a standard U.S. stop sign?|Octagon|Hexagon|Circle|Triangle
How many years are in a millennium?|1,000|100|10,000|500
What is the nickname of the great bell in London's famous clock tower?|Big Ben|Old Tom|Great Paul|Liberty Bell
How many cards are in a standard deck without jokers?|52|54|48|56
Which detective lives at 221B Baker Street?|Sherlock Holmes|Hercule Poirot|Miss Marple|Inspector Gadget
What is the largest bone in the human body?|Femur|Tibia|Humerus|Pelvis
How many states are in the USA?|50|48|51|52
Who wrote "Romeo and Juliet"?|William Shakespeare|Charles Dickens|Jane Austen|Mark Twain
What is the plural of "mouse" (the animal)?|Mice|Mouses|Meese|Mousen
Which planet is famous for its Great Red Spot?|Jupiter|Mars|Saturn|Neptune
What is the square root of 144?|12|14|11|16
What color is a typical North American school bus?|Yellow|Orange|White|Red
How many minutes are in an hour and a half?|90|60|100|120
What is the opposite of "maximum"?|Minimum|Medium|Optimum|Maximal
Which ship carried the Pilgrims to America in 1620?|Mayflower|Santa María|Endeavour|Beagle
What is the capital of Italy?|Rome|Milan|Venice|Naples
How many colors are in a standard rainbow?|7|6|5|8
What is the twisty puzzle cube with colored squares called?|Rubik's Cube|Tetris|Jenga|Simon
Which day of the week is named after the god Thor?|Thursday|Tuesday|Friday|Saturday
How many sides does a pentagon have?|5|4|6|7
Which bird is a common symbol of peace?|Dove|Eagle|Swan|Owl
What is the freezing point of water in Celsius?|0°C|32°C|100°C|4°C
Which scientist developed the theory of relativity?|Albert Einstein|Isaac Newton|Galileo Galilei|Niels Bohr
What does "www" stand for in a web address?|World Wide Web|Wide World Web|Web World Wide|World Web Wire
How many hours are in two days?|48|36|24|72
How many players are on a volleyball team on court?|6|5|7|4
`,
	science: `
What is the chemical symbol for sodium?|Na|So|Sd|S
What is the chemical symbol for iron?|Fe|Ir|In|I
Which planet is the hottest in our solar system?|Venus|Mercury|Mars|Jupiter
Which gas makes up most of the Sun?|Hydrogen|Helium|Oxygen|Carbon
Which part of the cell is known as its "powerhouse"?|Mitochondria|Nucleus|Ribosome|Golgi apparatus
How many chambers does the human heart have?|4|2|3|5
What is the pH of pure water?|7|0|14|5
What type of energy is stored in a stretched rubber band?|Elastic potential energy|Kinetic energy|Thermal energy|Nuclear energy
Which planet is often called the "Morning Star"?|Venus|Mars|Mercury|Jupiter
Which gas do plants release during photosynthesis?|Oxygen|Carbon dioxide|Nitrogen|Methane
Which part of a plant does most of the photosynthesis?|Leaves|Roots|Stem|Flowers
How many planets are in our solar system?|8|9|7|10
What is the unit of electrical resistance?|Ohm|Volt|Watt|Ampere
What is the unit of force?|Newton|Joule|Pascal|Watt
Who described the three laws of motion?|Isaac Newton|Albert Einstein|Galileo Galilei|Johannes Kepler
What is the smallest unit of life?|Cell|Atom|Molecule|Organ
What does DNA stand for?|Deoxyribonucleic acid|Dinitrogen acid|Dynamic nucleic acid|Deoxyribose nitrate
Which element has the chemical symbol "C"?|Carbon|Calcium|Copper|Chlorine
What kind of rock forms when lava cools?|Igneous|Sedimentary|Metamorphic|Limestone
How many bones does a shark have?|None (its skeleton is cartilage)|206|About 100|About 500
Which organs filter blood to make urine?|Kidneys|Liver|Spleen|Bladder
What is the name of our galaxy?|The Milky Way|Andromeda|Whirlpool|Sombrero
Which planet rotates on its side?|Uranus|Neptune|Saturn|Venus
Which travels faster?|Light|Sound|They're equal|Depends on the weather
What is normal human body temperature, roughly?|37°C|35°C|39°C|40°C
Which metal conducts electricity best?|Silver|Copper|Gold|Aluminum
What is the chemical formula for table salt?|NaCl|KCl|NaOH|CaCO3
What do bees collect from flowers to make honey?|Nectar|Sap|Dew|Resin
What is the outermost layer of the Earth called?|Crust|Mantle|Outer core|Inner core
What do we call animals that are active at night?|Nocturnal|Diurnal|Arboreal|Migratory
Who is famous for the theory of evolution by natural selection?|Charles Darwin|Gregor Mendel|Louis Pasteur|Alfred Nobel
What is the largest internal organ of the human body?|Liver|Lungs|Brain|Stomach
Which vitamin are citrus fruits famous for?|Vitamin C|Vitamin D|Vitamin B12|Vitamin K
What is the study of weather called?|Meteorology|Astronomy|Geology|Ecology
Which planet has the most known moons (2020s)?|Saturn|Jupiter|Uranus|Neptune
What does a thermometer measure?|Temperature|Pressure|Humidity|Wind speed
Which blood cells fight infection?|White blood cells|Red blood cells|Platelets|Plasma
Sound cannot travel through which of these?|A vacuum|Water|Steel|Air
What is the most common element in the universe?|Hydrogen|Helium|Oxygen|Carbon
Which part of the eye controls how much light gets in?|Iris|Retina|Lens|Optic nerve
`,
	history: `
Who was the first emperor of Rome?|Augustus|Julius Caesar|Nero|Caligula
Which war was fought between the northern and southern United States?|The American Civil War|The War of 1812|The Revolutionary War|The Spanish–American War
In which year did World War I begin?|1914|1918|1939|1905
Who was Britain's prime minister for most of World War II?|Winston Churchill|Neville Chamberlain|Clement Attlee|Margaret Thatcher
Which Roman city was buried by Mount Vesuvius in 79 AD?|Pompeii|Athens|Carthage|Troy
Who was the first female prime minister of the United Kingdom?|Margaret Thatcher|Theresa May|Elizabeth II|Liz Truss
In which year did the United States declare independence?|1776|1789|1812|1607
Who was the first human in space?|Yuri Gagarin|Neil Armstrong|John Glenn|Alan Shepard
Which French leader was defeated at Waterloo?|Napoleon Bonaparte|Louis XIV|Charles de Gaulle|Louis XVI
Which civilization built the pyramids at Giza?|Ancient Egyptians|Romans|Maya|Greeks
Who was known as the "Maid of Orléans"?|Joan of Arc|Marie Antoinette|Catherine de' Medici|Eleanor of Aquitaine
Which empire was founded by Genghis Khan?|Mongol Empire|Ottoman Empire|Persian Empire|Mughal Empire
Which charter did King John agree to in 1215?|Magna Carta|Declaration of Independence|Bill of Rights|Domesday Book
Who was the 16th President of the United States?|Abraham Lincoln|George Washington|Ulysses S. Grant|Andrew Johnson
From which country did the USA buy Alaska?|Russia|Canada|United Kingdom|Spain
Which ancient Greek city-state was famous for its warriors?|Sparta|Athens|Corinth|Delphi
Who discovered penicillin?|Alexander Fleming|Louis Pasteur|Marie Curie|Edward Jenner
Which wall did the Romans build across northern England?|Hadrian's Wall|Antonine Wall|Offa's Dyke|The Great Wall
What was the name of the ship Charles Darwin sailed on?|HMS Beagle|HMS Victory|Endeavour|Mayflower
In which country did the Industrial Revolution begin?|Great Britain|Germany|United States|France
Who was the first President of independent Ghana?|Kwame Nkrumah|Jerry Rawlings|John Kufuor|Kofi Annan
Which country was the first to give all women the vote nationally (1893)?|New Zealand|Australia|Finland|United States
The Cold War was mainly a rivalry between which two powers?|USA and USSR|UK and France|China and Japan|Germany and Italy
Which queen of ancient Egypt was allied with Mark Antony?|Cleopatra|Nefertiti|Hatshepsut|Nefertari
Whose expedition was the first to sail around the world?|Ferdinand Magellan|Christopher Columbus|James Cook|Marco Polo
In which year did Nigeria gain independence?|1960|1957|1963|1970
Who introduced printing with movable type to Europe?|Johannes Gutenberg|Leonardo da Vinci|Galileo Galilei|William Caxton
Which revolution began in 1789?|The French Revolution|The Russian Revolution|The American Revolution|The Glorious Revolution
Which US President gave the Gettysburg Address?|Abraham Lincoln|Thomas Jefferson|Theodore Roosevelt|Franklin D. Roosevelt
Who performed the first human heart transplant (1967)?|Christiaan Barnard|Michael DeBakey|Denton Cooley|Norman Shumway
Which country put the first person in space?|Soviet Union|United States|China|United Kingdom
Which of the Seven Wonders of the Ancient World still stands?|Great Pyramid of Giza|Hanging Gardens of Babylon|Colossus of Rhodes|Statue of Zeus
In which country is Stonehenge?|England|Ireland|France|Scotland
Who led India's non-violent independence movement?|Mahatma Gandhi|Jawaharlal Nehru|Indira Gandhi|Subhas Chandra Bose
In which year did the Soviet Union dissolve?|1991|1989|1985|1995
Which empire ruled from Constantinople for over 1,000 years?|Byzantine Empire|Roman Republic|Persian Empire|Holy Roman Empire
Who was the first woman to fly solo across the Atlantic?|Amelia Earhart|Bessie Coleman|Amy Johnson|Harriet Quimby
Which civilization built the city of Tenochtitlan?|The Aztecs|The Maya|The Inca|The Olmec
What did Rosa Parks refuse to give up in 1955?|Her bus seat|Her job|Her vote|Her house
Which country did Mansa Musa, one of history's richest people, rule?|Mali Empire|Ghana Empire|Songhai Empire|Kingdom of Kush
`,
	geography: `
What is the capital of France?|Paris|Lyon|Marseille|Nice
What is the capital of Brazil?|Brasília|Rio de Janeiro|São Paulo|Salvador
What is the capital of Turkey?|Ankara|Istanbul|Izmir|Antalya
What is the capital of Argentina?|Buenos Aires|Córdoba|Rosario|Montevideo
Which South African city is home to its Parliament?|Cape Town|Pretoria|Johannesburg|Durban
What is the capital of Morocco?|Rabat|Casablanca|Marrakech|Fez
What is the capital of Ethiopia?|Addis Ababa|Nairobi|Asmara|Khartoum
What is the capital of India?|New Delhi|Mumbai|Kolkata|Bengaluru
What is the capital of Mexico?|Mexico City|Guadalajara|Cancún|Monterrey
What is the capital of New Zealand?|Wellington|Auckland|Christchurch|Queenstown
What is the capital of Portugal?|Lisbon|Porto|Madrid|Faro
What is the capital of Thailand?|Bangkok|Phuket|Chiang Mai|Hanoi
What is the capital of Norway?|Oslo|Bergen|Stockholm|Copenhagen
What is the capital of Jamaica?|Kingston|Montego Bay|Ocho Rios|Nassau
What is the longest river in Europe?|Volga|Danube|Rhine|Thames
Which mountain range is a traditional border between Europe and Asia?|Ural Mountains|Himalayas|Andes|Rockies
Which country is home to the Great Barrier Reef?|Australia|Indonesia|Philippines|Fiji
What is the smallest continent by area?|Australia|Europe|Antarctica|South America
Which continent has the most countries?|Africa|Europe|Asia|South America
Which country spans Europe and Asia and contains Istanbul?|Turkey|Greece|Iran|Georgia
What is the capital of Ireland?|Dublin|Cork|Belfast|Galway
Victoria Falls lies on the border of Zambia and which country?|Zimbabwe|Botswana|Mozambique|Malawi
Which U.S. state is the largest by area?|Alaska|Texas|California|Montana
Which African country has the largest population?|Nigeria|Ethiopia|Egypt|DR Congo
In which country is Mount Fuji?|Japan|China|South Korea|Nepal
What is the deepest ocean trench on Earth?|Mariana Trench|Puerto Rico Trench|Java Trench|Tonga Trench
In which country is the ancient city of Petra?|Jordan|Egypt|Israel|Saudi Arabia
Which sea lies between Europe and Africa?|Mediterranean Sea|Red Sea|Black Sea|Caspian Sea
Most of the Amazon rainforest is in which country?|Brazil|Peru|Colombia|Venezuela
Reykjavík is the capital of which country?|Iceland|Norway|Finland|Denmark
What is the capital of Senegal?|Dakar|Bamako|Conakry|Accra
Which strait separates Spain and Morocco?|Strait of Gibraltar|Bosporus|Strait of Hormuz|Strait of Malacca
What is the highest waterfall in the world?|Angel Falls|Niagara Falls|Victoria Falls|Iguazu Falls
Which African country was once called Abyssinia?|Ethiopia|Eritrea|Somalia|Sudan
Which city is nicknamed the "Big Apple"?|New York City|Chicago|Los Angeles|Boston
What is the capital of Vietnam?|Hanoi|Ho Chi Minh City|Da Nang|Hue
In which country is the Taj Mahal?|India|Pakistan|Bangladesh|Iran
What is the coldest continent?|Antarctica|Europe|Asia|North America
What is the capital of Uganda?|Kampala|Entebbe|Kigali|Dodoma
Which country has the most active volcanoes?|Indonesia|Japan|Iceland|Italy
`,
	flags: `
🇫🇷 Which country does this flag belong to?|France|Netherlands|Russia|Luxembourg
🇩🇪 Which country does this flag belong to?|Germany|Belgium|Austria|Netherlands
🇮🇹 Which country does this flag belong to?|Italy|Ireland|Mexico|Hungary
🇪🇸 Which country does this flag belong to?|Spain|Portugal|Colombia|Andorra
🇬🇧 Which country does this flag belong to?|United Kingdom|Australia|New Zealand|Iceland
🇺🇸 Which country does this flag belong to?|United States|Liberia|Malaysia|Cuba
🇦🇺 Which country does this flag belong to?|Australia|New Zealand|United Kingdom|Fiji
🇨🇳 Which country does this flag belong to?|China|Vietnam|Turkey|Morocco
🇬🇭 Which country does this flag belong to?|Ghana|Bolivia|Ethiopia|Senegal
🇪🇹 Which country does this flag belong to?|Ethiopia|Ghana|Bolivia|Guinea
🇮🇪 Which country does this flag belong to?|Ireland|Côte d'Ivoire|Italy|India
🇨🇮 Which country does this flag belong to?|Côte d'Ivoire|Ireland|Italy|Niger
🇳🇱 Which country does this flag belong to?|Netherlands|Luxembourg|France|Russia
🇧🇪 Which country does this flag belong to?|Belgium|Germany|Romania|Chad
🇷🇺 Which country does this flag belong to?|Russia|Serbia|Slovakia|Netherlands
🇺🇦 Which country does this flag belong to?|Ukraine|Sweden|Kazakhstan|Romania
🇵🇰 Which country does this flag belong to?|Pakistan|Algeria|Turkey|Saudi Arabia
🇸🇦 Which country does this flag belong to?|Saudi Arabia|Pakistan|Algeria|Iran
🇨🇴 Which country does this flag belong to?|Colombia|Ecuador|Venezuela|Bolivia
🇮🇸 Which country does this flag belong to?|Iceland|Norway|Finland|Denmark
🇩🇰 Which country does this flag belong to?|Denmark|Switzerland|Norway|Austria
🇨🇭 Which country does this flag belong to?|Switzerland|Denmark|Austria|Georgia
🇻🇳 Which country does this flag belong to?|Vietnam|China|Morocco|Turkey
🇸🇳 Which country does this flag belong to?|Senegal|Mali|Guinea|Cameroon
🇨🇲 Which country does this flag belong to?|Cameroon|Senegal|Mali|Ghana
`,
	popculture: `
Which movie series features Captain Jack Sparrow?|Pirates of the Caribbean|Peter Pan|Treasure Planet|Hook
In Harry Potter, which Quidditch position does Harry play?|Seeker|Keeper|Chaser|Beater
Which hobbit carries the One Ring to Mordor?|Frodo Baggins|Bilbo Baggins|Samwise Gamgee|Pippin Took
Which superhero is Tony Stark?|Iron Man|Captain America|Thor|Hulk
Which Pixar movie takes place inside a girl's mind?|Inside Out|Soul|Coco|Up
Who sang "Shape of You"?|Ed Sheeran|Justin Bieber|Shawn Mendes|Harry Styles
Who is SpongeBob's best friend?|Patrick Star|Squidward|Sandy Cheeks|Mr. Krabs
Which fictional country does Black Panther rule?|Wakanda|Genovia|Zamunda|Latveria
Which video game series stars Master Chief?|Halo|Call of Duty|Gears of War|Destiny
Which yellow Pokémon is Ash's partner?|Pikachu|Raichu|Jigglypuff|Psyduck
Which TV show is set at the Dunder Mifflin paper company?|The Office|Parks and Recreation|Superstore|Brooklyn Nine-Nine
Which cartoon family lives in Springfield with a son named Bart?|The Simpsons|The Griffins|The Belchers|The Smiths
Who played Jack in the 1997 film "Titanic"?|Leonardo DiCaprio|Brad Pitt|Matt Damon|Johnny Depp
Which TV series is about the fight for the Iron Throne?|Game of Thrones|The Witcher|Vikings|The Last Kingdom
What is the name of Harry Potter's owl?|Hedwig|Errol|Pigwidgeon|Fawkes
Which Disney princess has a pet tiger named Rajah?|Jasmine|Mulan|Pocahontas|Moana
Which Netflix show is about a deadly Korean survival game?|Squid Game|Alice in Borderland|Kingdom|Sweet Home
In Star Wars, who is Luke Skywalker's father?|Darth Vader|Obi-Wan Kenobi|Emperor Palpatine|Han Solo
What is the name of the snowman in "Frozen"?|Olaf|Sven|Kristoff|Hans
Which artist is known for "Purple Rain"?|Prince|Michael Jackson|David Bowie|Stevie Wonder
Which sitcom features roommates Sheldon and Leonard?|The Big Bang Theory|Friends|How I Met Your Mother|New Girl
Which wizard is known as "the Grey" in The Lord of the Rings?|Gandalf|Saruman|Radagast|Elrond
Which video game series stars a fast blue hedgehog?|Sonic the Hedgehog|Crash Bandicoot|Spyro|Mega Man
Which film series uses the line "May the Force be with you"?|Star Wars|Star Trek|Guardians of the Galaxy|Dune
Who directed "Jaws" and "E.T."?|Steven Spielberg|George Lucas|James Cameron|Ridley Scott
Who sang "Single Ladies (Put a Ring on It)"?|Beyoncé|Rihanna|Alicia Keys|Shakira
What is the name of the space ranger toy in "Toy Story"?|Buzz Lightyear|Woody|Zurg|Rex
In the 1939 film "The Wizard of Oz", what color are Dorothy's slippers?|Ruby red|Silver|Gold|Emerald green
Which superhero wields the hammer Mjölnir?|Thor|Loki|Odin|Hercules
Which series follows the Shelby crime family in Birmingham?|Peaky Blinders|Ozark|Narcos|Boardwalk Empire
Which band released "Smells Like Teen Spirit"?|Nirvana|Pearl Jam|Foo Fighters|Soundgarden
Which Nigerian star released "Essence" featuring Tems?|Wizkid|Burna Boy|Davido|Rema
Which game has players hunting an impostor aboard a spaceship?|Among Us|Fall Guys|Rocket League|Valorant
Which wizard school house is Harry Potter sorted into?|Gryffindor|Slytherin|Ravenclaw|Hufflepuff
Which animated series follows a boy named Ash who wants to "catch 'em all"?|Pokémon|Digimon|Yu-Gi-Oh!|Beyblade
`,
	sports: `
Which country won the 2022 FIFA World Cup?|Argentina|France|Brazil|Croatia
Which man has won the most Grand Slam singles titles (as of 2025)?|Novak Djokovic|Rafael Nadal|Roger Federer|Pete Sampras
Who has won the most Olympic gold medals ever?|Michael Phelps|Usain Bolt|Carl Lewis|Larisa Latynina
Usain Bolt represents which country?|Jamaica|USA|Trinidad and Tobago|Bahamas
In which sport is the Ryder Cup contested?|Golf|Tennis|Sailing|Polo
How many players does a rugby union team have on the field?|15|13|11|12
In baseball, how many strikes make an out?|3|4|2|5
How many periods are in an ice hockey game?|3|4|2|5
Which country hosts the Tour de France?|France|Italy|Spain|Belgium
Which boxer called himself "The Greatest"?|Muhammad Ali|Mike Tyson|Floyd Mayweather|Joe Frazier
In which sport do you score a "birdie" or an "eagle"?|Golf|Badminton|Archery|Cricket
How long is a regulation soccer match?|90 minutes|80 minutes|100 minutes|60 minutes
Which city hosted the 2012 Summer Olympics?|London|Beijing|Rio de Janeiro|Tokyo
Which sport is Serena Williams famous for?|Tennis|Golf|Basketball|Athletics
Which NBA player is nicknamed "King James"?|LeBron James|James Harden|Kevin Durant|Stephen Curry
What is the maximum number of clubs allowed in a golf bag?|14|12|16|10
How many players does a baseball team have on the field?|9|10|11|8
Which country has won the most men's Cricket World Cups?|Australia|India|West Indies|England
How long is an Olympic swimming pool?|50 m|25 m|100 m|75 m
Which sport uses a puck?|Ice hockey|Lacrosse|Curling|Polo
Which sport is played with a bat, a ball and two wickets?|Cricket|Baseball|Rounders|Lacrosse
Which country won the first FIFA World Cup in 1930?|Uruguay|Brazil|Italy|Argentina
How many Grand Slam tennis tournaments are there each year?|4|3|5|6
Which footballer is known as "CR7"?|Cristiano Ronaldo|Carlos Ruiz|Cesc Fàbregas|Clarence Seedorf
What is the highest score possible with three darts?|180|150|170|200
Which national rugby team performs the haka before matches?|New Zealand|Australia|Fiji|South Africa
What color jersey does the Tour de France leader wear?|Yellow|Green|Polka dot|White
How many players does a netball team have on court?|7|5|6|9
Which sport uses the terms "spike", "set" and "dig"?|Volleyball|Basketball|Tennis|Badminton
What is the NFL's championship game called?|Super Bowl|World Series|Stanley Cup|Grey Cup
Which country hosted the 2010 FIFA World Cup?|South Africa|Brazil|Germany|Nigeria
Which NBA star is nicknamed "The Greek Freak"?|Giannis Antetokounmpo|Luka Dončić|Nikola Jokić|Joel Embiid
In chess, which piece moves only diagonally?|Bishop|Rook|Knight|King
What is a perfect score in ten-pin bowling?|300|250|200|350
In which sport would you compete in the "pommel horse"?|Gymnastics|Equestrian|Polo|Rodeo
`,
	food: `
Which country do tacos come from?|Mexico|Spain|Peru|USA
What is the main herb in traditional pesto?|Basil|Spinach|Parsley|Mint
Which fruit is dried to make raisins?|Grapes|Plums|Figs|Dates
Which fruit is dried to make prunes?|Plums|Grapes|Apricots|Cherries
Falafel is traditionally made from what?|Chickpeas or fava beans|Lentils|Potatoes|Rice
Pad thai comes from which country?|Thailand|Vietnam|Malaysia|Indonesia
Fufu is most commonly made from which root?|Cassava|Rice|Wheat|Corn
True Champagne must come from which country?|France|Italy|Spain|Germany
Sake is brewed from which grain?|Rice|Barley|Wheat|Corn
Which pasta's name means "little ears"?|Orecchiette|Farfalle|Rigatoni|Gnocchi
Which spice gives most curry powders their yellow color?|Turmeric|Paprika|Cumin|Cinnamon
What is the main ingredient of baba ganoush?|Eggplant|Chickpeas|Zucchini|Yogurt
Which nut is used in Nutella?|Hazelnut|Almond|Walnut|Peanut
Sushi rice is seasoned mainly with what?|Rice vinegar|Soy sauce|Lemon juice|Fish sauce
Feta cheese comes from which country?|Greece|Italy|Turkey|France
Which vegetable is fermented to make sauerkraut?|Cabbage|Cucumber|Carrot|Turnip
What is the base of tzatziki?|Yogurt|Mayonnaise|Cream cheese|Sour cream
Which spiky fruit is called the "king of fruits" in Southeast Asia?|Durian|Mango|Jackfruit|Pineapple
Which drink is made from roasted beans?|Coffee|Tea|Lemonade|Kombucha
Which lettuce is used in a classic Caesar salad?|Romaine|Iceberg|Spinach|Kale
In which country was pizza as we know it born?|Italy|Greece|USA|France
What does BLT stand for?|Bacon, lettuce, tomato|Beef, lettuce, tomato|Bacon, leek, turkey|Bread, lettuce, tuna
Which sauce is made from egg yolks, butter and lemon?|Hollandaise|Béchamel|Marinara|Pesto
Suya, spicy grilled meat skewers, is popular in which country?|Nigeria|Kenya|Morocco|Brazil
What gives borscht its deep red color?|Beetroot|Tomato|Red pepper|Red cabbage
Which country is famous for baklava?|Turkey|Spain|Japan|Brazil
What do you call sliced raw fish served without rice?|Sashimi|Sushi|Tempura|Ramen
Plantain is a close relative of which fruit?|Banana|Mango|Papaya|Pineapple
What is gnocchi traditionally made from?|Potato|Rice|Corn|Chickpeas
Which compound makes chili peppers hot?|Capsaicin|Caffeine|Menthol|Tannin
Jerk chicken comes from which country?|Jamaica|Mexico|India|Cuba
In many languages, what drink is "chai"?|Tea|Coffee|Milk|Juice
What kind of food is a Granny Smith?|Apple|Pear|Potato|Plum
Which country produces the most coffee?|Brazil|Colombia|Vietnam|Ethiopia
What is the main ingredient of injera, the Ethiopian flatbread?|Teff|Wheat|Corn|Rice
`,
	music: `
What does "piano" mean as a musical direction?|Soft|Loud|Fast|Slow
How many strings does a standard violin have?|4|5|6|3
Who composed "The Four Seasons"?|Antonio Vivaldi|Johann Sebastian Bach|Wolfgang Amadeus Mozart|George Frideric Handel
Samba comes from which country?|Brazil|Cuba|Argentina|Spain
Which band recorded "Stairway to Heaven"?|Led Zeppelin|Pink Floyd|The Eagles|Deep Purple
Which rapper's real name is Marshall Mathers?|Eminem|Jay-Z|Drake|Kanye West
Who is known as the "Queen of Soul"?|Aretha Franklin|Whitney Houston|Diana Ross|Tina Turner
What is the lowest male singing voice?|Bass|Baritone|Tenor|Alto
The didgeridoo is a traditional instrument from which country?|Australia|New Zealand|Peru|Kenya
Which Mozart opera features the Queen of the Night?|The Magic Flute|Don Giovanni|The Marriage of Figaro|Così fan tutte
Which genre is Bob Marley most famous for?|Reggae|Blues|Calypso|Soul
Who released the 2015 hit "Hello"?|Adele|Lionel Richie|Sia|Sam Smith
How many musicians perform a duet?|2|3|4|1
What does "tempo" describe in music?|Speed|Volume|Pitch|Key
Which instrument family does the clarinet belong to?|Woodwind|Brass|Strings|Percussion
Which group was Beyoncé in before going solo?|Destiny's Child|TLC|The Pussycat Dolls|En Vogue
What is the name of Taylor Swift's record-breaking 2023–2024 tour?|The Eras Tour|The Red Tour|The Reputation Tour|The Lover Tour
Who released "God's Plan"?|Drake|Kendrick Lamar|J. Cole|Travis Scott
Which famous composer kept writing music after going deaf?|Ludwig van Beethoven|Wolfgang Amadeus Mozart|Johann Sebastian Bach|Pyotr Tchaikovsky
Which genre was born in the Bronx in the 1970s?|Hip-hop|Disco|Punk|House
Which singer is nicknamed "The Boss"?|Bruce Springsteen|Bob Dylan|Billy Joel|Jon Bon Jovi
Which instrument did Jimi Hendrix play?|Electric guitar|Drums|Saxophone|Keyboard
Which musical features the song "Memory"?|Cats|Les Misérables|The Phantom of the Opera|Evita
Which group sang "Dancing Queen"?|ABBA|Bee Gees|Boney M.|The Carpenters
Which Ghanaian genre blends highlife with hip-hop?|Hiplife|Afrobeat|Kwaito|Gqom
Who sang "Gangnam Style"?|PSY|BTS|Big Bang|EXO
What does it mean to sing "a cappella"?|Without instruments|Very loudly|In Italian|In a round
Which is the largest instrument in the string family?|Double bass|Cello|Viola|Violin
Luis Fonsi's "Despacito" featured which artist?|Daddy Yankee|Bad Bunny|J Balvin|Ozuna
Who sang "Like a Prayer"?|Madonna|Cyndi Lauper|Whitney Houston|Janet Jackson
How many different notes are in a major scale (not counting the octave)?|7|8|5|12
Which famous 1969 music festival took place on a New York farm?|Woodstock|Coachella|Glastonbury|Lollapalooza
Justin Bieber's fans are known as what?|Beliebers|Biebs|Swifties|Arianators
Which Nigerian artist sang "Last Last"?|Burna Boy|Wizkid|Davido|Tiwa Savage
Which instrument has a slide instead of valves?|Trombone|Trumpet|Tuba|French horn
`,
	emoji: `
🧙‍♂️⚡👓 Which movie series is this?|Harry Potter|The Hobbit|Percy Jackson|Narnia
🦸‍♂️🛡️🇺🇸 Which superhero is this?|Captain America|Superman|Iron Man|Thor
🧞‍♂️🪔🐒 Which movie is this?|Aladdin|The Jungle Book|Sinbad|Tarzan
🏴‍☠️💀🦜 Which movie series is this?|Pirates of the Caribbean|Hook|Peter Pan|Treasure Island
🍝🐶❤️ Which movie is this?|Lady and the Tramp|101 Dalmatians|Bolt|Oliver & Company
👠🕛🎃 Which movie is this?|Cinderella|Sleeping Beauty|Snow White|Tangled
🦍🏙️✈️ Which movie is this?|King Kong|Godzilla|Rampage|Mighty Joe Young
🚀👨‍🚀🌽⏳ Which movie is this?|Interstellar|Gravity|The Martian|Apollo 13
🐻🍯🎈 Which character is this?|Winnie the Pooh|Paddington|Baloo|Yogi Bear
🕶️💊🐇 Which movie is this?|The Matrix|Alice in Wonderland|Inception|Blade Runner
🦈🏖️🚤 Which movie is this?|Jaws|The Meg|Finding Nemo|Deep Blue Sea
🤠🐍🏺 Which movie hero is this?|Indiana Jones|Lara Croft|Han Solo|Zorro
👨‍🔬⏰🚗 Which movie is this?|Back to the Future|Time Bandits|Bill & Ted|Looper
🧪👨‍🏫💰 Which TV show is this?|Breaking Bad|Ozark|Better Call Saul|Narcos
❄️🐺👑 Which TV show is this?|Game of Thrones|The Witcher|Vikings|Merlin
🧛‍♂️🏰🦇 Which character is this?|Dracula|Batman|Frankenstein|The Wolf Man
🌹🕯️🏰 Which movie is this?|Beauty and the Beast|Tangled|Cinderella|Brave
⛵🌺🐔🌊 Which movie is this?|Moana|Lilo & Stitch|Luca|The Little Mermaid
🐢🍕🥷 Which heroes are these?|Teenage Mutant Ninja Turtles|Power Rangers|Kung Fu Panda|The Incredibles
👨‍👩‍👧‍👦🦸 Which movie is this?|The Incredibles|Fantastic Four|Big Hero 6|Sky High
🐒👑🌴 Which movie is this?|The Jungle Book|Tarzan|The Lion King|George of the Jungle
👸🏾🐸💋 Which movie is this?|The Princess and the Frog|Shrek|Enchanted|Tangled
🍫🐰🥚 Which holiday is this?|Easter|Halloween|Christmas|Valentine's Day
`,
	animals: `
Which is the largest animal on Earth?|🐋 Blue whale|🐘 Elephant|🦒 Giraffe|🦈 Shark
Which animal is called the "king of the jungle"?|🦁 Lion|🐯 Tiger|🐘 Elephant|🦍 Gorilla
Which animal carries its shell home on its back?|🐌 Snail|🐇 Rabbit|🐿️ Squirrel|🐦 Bird
Which animal can change color to blend in?|🦎 Chameleon|🐊 Crocodile|🐍 Snake|🐸 Frog
Which bird cannot fly?|🐧 Penguin|🦅 Eagle|🦜 Parrot|🕊️ Dove
Which animal has a pouch for its baby?|🦘 Kangaroo|🐻 Bear|🐺 Wolf|🦊 Fox
Which animal sleeps hanging upside down?|🦇 Bat|🦉 Owl|🐒 Monkey|🐿️ Squirrel
Which animal has a horn on its nose?|🦏 Rhino|🦛 Hippo|🐘 Elephant|🐃 Buffalo
Which animal has humps on its back?|🐪 Camel|🐴 Horse|🦙 Llama|🐄 Cow
Which animal is black and white and loves bamboo?|🐼 Panda|🦓 Zebra|🐧 Penguin|🦨 Skunk
Which baby animal is called a "calf"?|🐄 Cow|🐑 Sheep|🐖 Pig|🐔 Chicken
Which baby animal is called a "puppy"?|🐶 Dog|🐱 Cat|🐴 Horse|🐻 Bear
Which animal spins a web?|🕷️ Spider|🐜 Ant|🐝 Bee|🦗 Cricket
Which animal is covered in spikes?|🦔 Hedgehog|🐹 Hamster|🐰 Rabbit|🦫 Beaver
Which animal builds dams in rivers?|🦫 Beaver|🦦 Otter|🐻 Bear|🦆 Duck
Which animal lives in a hive?|🐝 Bee|🐜 Ant|🦋 Butterfly|🐞 Ladybug
Which sea creature is shaped like a star?|⭐ Starfish|🐙 Octopus|🦀 Crab|🐡 Pufferfish
Which big cat has stripes?|🐯 Tiger|🦁 Lion|🐆 Leopard|🐱 House cat
Which fish puffs up into a spiky ball?|🐡 Pufferfish|🐠 Clownfish|🦈 Shark|🐬 Dolphin
Which bird can copy words people say?|🦜 Parrot|🦉 Owl|🦆 Duck|🐦 Sparrow
Which pink bird often stands on one leg?|🦩 Flamingo|🦢 Swan|🦆 Duck|🐦 Robin
Which animal walks sideways on the beach?|🦀 Crab|🐢 Turtle|🦞 Lobster|🐌 Snail
What is a baby frog called?|Tadpole|Kit|Cub|Chick
Which animal has a black mask and ringed tail?|🦝 Raccoon|🦨 Skunk|🦡 Badger|🐺 Wolf
Which animal sprays a stinky smell?|🦨 Skunk|🦝 Raccoon|🐇 Rabbit|🐿️ Squirrel
Which is the biggest bird in the world?|Ostrich|Emu|Eagle|Albatross
Which mammal can really fly?|🦇 Bat|🐿️ Flying squirrel|🦅 Eagle|🐧 Penguin
Which of these usually lives the longest?|🐢 Tortoise|🐶 Dog|🐹 Hamster|🐰 Rabbit
Which animal has a long sticky tongue to catch flies?|🐸 Frog|🐶 Dog|🐴 Horse|🐟 Fish
Which animal is the fastest swimmer of these?|🐬 Dolphin|🐢 Turtle|🦆 Duck|🐸 Frog
`
};
var MORE_SPELLING = {
	easy: [
		"bread|Butter the bread.",
		"cloud|A fluffy white cloud.",
		"green|Grass is green.",
		"house|We live in a house.",
		"jelly|Peanut butter and jelly.",
		"lemon|A sour lemon.",
		"money|Save your money.",
		"night|Stars come out at night.",
		"pizza|We ordered pizza.",
		"queen|The queen wore a crown.",
		"river|Fish swim in the river.",
		"sleep|Time to sleep.",
		"tiger|The tiger has stripes.",
		"under|The cat is under the bed.",
		"zebra|A zebra has stripes.",
		"candle|Light the candle.",
		"basket|A basket of apples.",
		"dragon|The dragon breathes fire.",
		"flower|Smell the flower.",
		"winter|Snow falls in winter."
	],
	medium: [
		"believe|I believe in you.",
		"business|She runs a business.",
		"definitely|I will definitely come.",
		"environment|Protect the environment.",
		"government|The government passed a law.",
		"immediately|Come here immediately.",
		"interesting|What an interesting book.",
		"because|I smiled because I was happy.",
		"occasion|A special occasion.",
		"probably|It will probably rain.",
		"receive|Did you receive my letter?",
		"recommend|I recommend this movie.",
		"sentence|Write a sentence.",
		"tomato|A ripe tomato.",
		"weird|That was weird.",
		"argument|They had an argument.",
		"beginning|In the beginning.",
		"address|What is your address?",
		"island|A tropical island.",
		"height|What is your height?"
	],
	hard: [
		"bourgeois|The bourgeois lifestyle.",
		"camaraderie|The team's camaraderie.",
		"connoisseur|A wine connoisseur.",
		"dilemma|A tough dilemma.",
		"fluorescent|Fluorescent lights.",
		"handkerchief|A silk handkerchief.",
		"idiosyncrasy|A strange idiosyncrasy.",
		"maneuver|A tricky maneuver.",
		"miscellaneous|Miscellaneous items.",
		"pharaoh|The pharaoh's tomb.",
		"playwright|A famous playwright.",
		"rendezvous|A secret rendezvous.",
		"sacrilegious|A sacrilegious act.",
		"supersede|New rules supersede old ones.",
		"vacuum|Vacuum the floor.",
		"zucchini|Grilled zucchini.",
		"harass|Do not harass others.",
		"threshold|Cross the threshold.",
		"guarantee|I guarantee it.",
		"hemorrhage|A brain hemorrhage."
	]
};
// src/lib/games/content/trivia.js
var pack = (s) => s.trim().split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
	const [q, ...choices] = l.split("|").map((x) => x.trim());
	return {
		q,
		choices,
		answer: 0
	};
});
var TRIVIA = {
	general: pack(`
How many continents are there?|7|5|6|8
What is the largest ocean on Earth?|Pacific|Atlantic|Indian|Arctic
How many sides does a hexagon have?|6|5|7|8
What color do you get by mixing blue and yellow?|Green|Purple|Orange|Brown
How many minutes are in a full day?|1,440|1,200|1,560|2,400
Which planet is known as the Red Planet?|Mars|Venus|Jupiter|Mercury
What is the hardest natural substance?|Diamond|Gold|Iron|Quartz
How many strings does a standard guitar have?|6|4|5|7
In which country would you find the Great Pyramid of Giza?|Egypt|Mexico|Peru|Sudan
What is the main language spoken in Brazil?|Portuguese|Spanish|French|English
How many bones are in the adult human body?|206|186|212|250
What is the freezing point of water in Fahrenheit?|32°F|0°F|10°F|100°F
Which is the tallest animal in the world?|Giraffe|Elephant|Ostrich|Moose
What do bees make?|Honey|Silk|Wax only|Nectar
How many hours are in a week?|168|144|172|120
Which shape has three sides?|Triangle|Square|Pentagon|Circle
What is the capital of Japan?|Tokyo|Kyoto|Osaka|Seoul
What is the largest planet in our solar system?|Jupiter|Saturn|Neptune|Earth
Which month has the fewest days?|February|April|June|November
What is a baby kangaroo called?|Joey|Kit|Cub|Calf
How many players are on a soccer team on the field?|11|9|10|12
What instrument has 88 keys?|Piano|Organ|Accordion|Harp
Which gas do plants absorb from the air?|Carbon dioxide|Oxygen|Nitrogen|Helium
What is the opposite of "ancient"?|Modern|Old|Antique|Historic
In which direction does the sun rise?|East|West|North|South
`),
	science: pack(`
What is the chemical symbol for gold?|Au|Ag|Gd|Go
What planet is closest to the sun?|Mercury|Venus|Mars|Earth
What is H2O commonly known as?|Water|Salt|Hydrogen peroxide|Oxygen
What part of the cell contains DNA?|Nucleus|Membrane|Ribosome|Cytoplasm
What force keeps us on the ground?|Gravity|Magnetism|Friction|Inertia
How many legs does a spider have?|8|6|10|12
What is the speed of light, roughly?|300,000 km/s|30,000 km/s|3,000 km/s|3 million km/s
Which organ pumps blood around the body?|Heart|Lungs|Liver|Kidneys
What is the largest organ of the human body?|Skin|Liver|Brain|Lungs
Which planet has the most prominent rings?|Saturn|Jupiter|Uranus|Neptune
What is the boiling point of water at sea level in Celsius?|100°C|90°C|110°C|212°C
What type of animal is a dolphin?|Mammal|Fish|Reptile|Amphibian
What gas do humans exhale?|Carbon dioxide|Oxygen|Nitrogen|Hydrogen
What is the center of an atom called?|Nucleus|Electron|Proton shell|Core
Which blood type is the universal donor?|O negative|AB positive|A positive|B negative
What do caterpillars turn into?|Butterflies or moths|Beetles|Bees|Dragonflies
What is the closest star to Earth?|The Sun|Proxima Centauri|Sirius|Polaris
How many teeth does an adult human usually have?|32|28|30|36
Which element does "O" represent?|Oxygen|Osmium|Gold|Oganesson
What do we call animals that eat only plants?|Herbivores|Carnivores|Omnivores|Insectivores
What is the fastest land animal?|Cheetah|Lion|Pronghorn|Greyhound
What is the study of earthquakes called?|Seismology|Geology|Volcanology|Meteorology
Which vitamin does sunlight help your body make?|Vitamin D|Vitamin C|Vitamin A|Vitamin K
What is the most abundant gas in Earth's air?|Nitrogen|Oxygen|Carbon dioxide|Argon
How long does Earth take to orbit the sun?|About 365 days|About 30 days|About 24 hours|About 1,000 days
`),
	history: pack(`
Who was the first person to walk on the Moon?|Neil Armstrong|Buzz Aldrin|Yuri Gagarin|Michael Collins
In which year did World War II end?|1945|1939|1950|1918
Which ancient civilization built Machu Picchu?|The Inca|The Aztecs|The Maya|The Olmec
Who painted the Mona Lisa?|Leonardo da Vinci|Michelangelo|Raphael|Van Gogh
The Great Wall was built mainly to protect which country?|China|Mongolia|Japan|Korea
Which ship famously sank in 1912?|Titanic|Lusitania|Britannic|Mayflower
Who was the first President of the United States?|George Washington|Thomas Jefferson|Abraham Lincoln|John Adams
In which city was the Berlin Wall?|Berlin|Munich|Vienna|Warsaw
In what year did the Berlin Wall fall?|1989|1991|1985|1979
Which empire was ruled by Julius Caesar?|Roman|Greek|Ottoman|Persian
Who wrote the "I Have a Dream" speech?|Martin Luther King Jr.|Malcolm X|Rosa Parks|Barack Obama
Which country gifted the Statue of Liberty to the USA?|France|England|Spain|Italy
What were ancient Egyptian kings called?|Pharaohs|Emperors|Sultans|Czars
Who was the first woman to win a Nobel Prize?|Marie Curie|Rosalind Franklin|Ada Lovelace|Florence Nightingale
Which explorer reached the Americas in 1492?|Christopher Columbus|Vasco da Gama|Magellan|Leif Erikson
Who was the South African president released after 27 years in prison?|Nelson Mandela|Desmond Tutu|Thabo Mbeki|Jacob Zuma
What was the name of the first artificial satellite?|Sputnik 1|Explorer 1|Vostok|Apollo 1
The Renaissance began in which country?|Italy|France|England|Greece
Which queen ruled Britain for over 70 years?|Elizabeth II|Victoria|Mary I|Anne
In which year did humans first land on the Moon?|1969|1965|1972|1959
What did the Wright brothers invent?|The first powered airplane|The car|The telephone|The radio
Which wall divided a city in Germany for 28 years?|Berlin Wall|Hadrian's Wall|Great Wall|Western Wall
Which ancient wonder stood in Alexandria?|The Lighthouse|The Colossus|The Hanging Gardens|The Temple of Artemis
Who invented the telephone (commonly credited)?|Alexander Graham Bell|Thomas Edison|Nikola Tesla|Samuel Morse
`),
	geography: pack(`
What is the capital of Australia?|Canberra|Sydney|Melbourne|Perth
What is the longest river in the world (by most measures)?|The Nile|The Amazon|The Yangtze|The Mississippi
What is the largest country by area?|Russia|Canada|China|USA
Mount Everest is on the border of Nepal and which country?|China|India|Bhutan|Pakistan
What is the capital of Canada?|Ottawa|Toronto|Vancouver|Montreal
Which desert is the largest hot desert?|Sahara|Gobi|Kalahari|Arabian
What is the smallest country in the world?|Vatican City|Monaco|San Marino|Malta
Which country has the most people (2020s)?|India|China|USA|Indonesia
What is the capital of Nigeria?|Abuja|Lagos|Kano|Ibadan
Which river flows through Paris?|Seine|Thames|Danube|Rhine
What is the capital of Kenya?|Nairobi|Mombasa|Kampala|Addis Ababa
Which continent is Argentina in?|South America|Africa|Europe|North America
The Alps are mainly in which continent?|Europe|Asia|South America|Africa
What is the capital of Egypt?|Cairo|Alexandria|Giza|Luxor
Which ocean lies between Africa and Australia?|Indian|Atlantic|Pacific|Southern
Which country is shaped like a boot?|Italy|Greece|Spain|Portugal
What is the capital of Spain?|Madrid|Barcelona|Seville|Lisbon
Which is the largest island in the world?|Greenland|Australia|Madagascar|Borneo
What is the capital of South Korea?|Seoul|Busan|Pyongyang|Tokyo
Lake Victoria is on which continent?|Africa|Asia|South America|Europe
Which country has the city of Marrakech?|Morocco|Egypt|Tunisia|Algeria
What is the capital of Ghana?|Accra|Kumasi|Lagos|Dakar
Which US state is made of islands in the Pacific?|Hawaii|Alaska|Florida|California
What is the capital of Germany?|Berlin|Munich|Frankfurt|Hamburg
Which is the tallest mountain in Africa?|Kilimanjaro|Mount Kenya|Atlas|Rwenzori
`),
	flags: pack(`
Which country's flag is red with a white cross?|Switzerland|Denmark|Japan|Austria
🇯🇵 Which country does this flag belong to?|Japan|South Korea|China|Bangladesh
🇧🇷 Which country does this flag belong to?|Brazil|Portugal|Argentina|Colombia
🇨🇦 Which country does this flag belong to?|Canada|Peru|Austria|Denmark
🇳🇬 Which country does this flag belong to?|Nigeria|Ireland|Italy|Pakistan
🇮🇳 Which country does this flag belong to?|India|Ireland|Niger|Italy
🇿🇦 Which country does this flag belong to?|South Africa|Kenya|Jamaica|Zimbabwe
🇲🇽 Which country does this flag belong to?|Mexico|Italy|Ireland|Hungary
🇰🇷 Which country does this flag belong to?|South Korea|Japan|Taiwan|Mongolia
🇸🇪 Which country does this flag belong to?|Sweden|Norway|Finland|Denmark
🇬🇷 Which country does this flag belong to?|Greece|Israel|Finland|Argentina
🇹🇷 Which country does this flag belong to?|Turkey|Tunisia|Pakistan|Morocco
🇰🇪 Which country does this flag belong to?|Kenya|Ghana|Uganda|Tanzania
🇦🇷 Which country does this flag belong to?|Argentina|Uruguay|Greece|Honduras
🇪🇬 Which country does this flag belong to?|Egypt|Yemen|Syria|Iraq
🇳🇴 Which country does this flag belong to?|Norway|Iceland|Denmark|Sweden
🇯🇲 Which country does this flag belong to?|Jamaica|Brazil|Tanzania|Grenada
🇵🇹 Which country does this flag belong to?|Portugal|Spain|Brazil|Morocco
🇳🇿 Which country does this flag belong to?|New Zealand|Australia|Fiji|UK
🇫🇮 Which country does this flag belong to?|Finland|Iceland|Sweden|Greece
`),
	popculture: pack(`
Which wizard school does a famous boy wizard attend?|Hogwarts|Brakebills|Durmstrang|Beauxbatons
What is the name of the toy cowboy in a hit 1995 animated film?|Woody|Buzz|Jessie|Bo
Which superhero is known as the "Man of Steel"?|Superman|Iron Man|Batman|Captain America
What color is the famous video-game plumber's hat?|Red|Green|Blue|Yellow
Which streaming show features kids, a monster and the "Upside Down"?|Stranger Things|Dark|The OA|Wednesday
What is the name of the fairy in Peter Pan?|Tinker Bell|Cinderella|Fauna|Merryweather
Which band sang "Hey Jude"?|The Beatles|The Rolling Stones|Queen|The Who
In which city does a famous web-slinging superhero live?|New York|Chicago|Los Angeles|Gotham
What do you call a fan of a big boy band from Korea named BTS?|ARMY|Navy|Bees|Blinks
Which animated film features a snow queen named Elsa?|Frozen|Tangled|Moana|Brave
Which movie features the line "I'll be back"?|The Terminator|Rocky|Die Hard|Predator
What is the name of the green ogre in a 2001 animated film?|Shrek|Fiona|Donkey|Farquaad
What is the highest-grossing film franchise of all time (2020s)?|Marvel Cinematic Universe|Star Wars|Harry Potter|James Bond
Which social media app is known for short vertical videos and dances?|TikTok|LinkedIn|Pinterest|Reddit
Who is Batman's butler?|Alfred|Jarvis|Jeeves|Lucius
What is the name of the coffee shop in the sitcom "Friends"?|Central Perk|Java Joe's|The Grind|Monk's
Which singer is nicknamed the "Queen of Pop"?|Madonna|Beyoncé|Lady Gaga|Britney Spears
What is Mickey Mouse's girlfriend called?|Minnie|Daisy|Clarabelle|Molly
Which movie is about a clownfish searching for his son?|Finding Nemo|Shark Tale|The Little Mermaid|Luca
In which game do players build with blocks and fight creepers?|Minecraft|Fortnite|Roblox|Terraria
What is the name of the princess in the Legend of Zelda series?|Zelda|Peach|Daisy|Rosalina
Which TV chef shouts at cooks in hell-themed kitchens?|Gordon Ramsay|Jamie Oliver|Bobby Flay|Guy Fieri
What is the name of the lion cub in a 1994 animated classic?|Simba|Mufasa|Nala|Kovu
Which artist released the album "1989"?|Taylor Swift|Katy Perry|Adele|Ariana Grande
`),
	sports: pack(`
How many players are on a basketball team on court?|5|6|7|4
In which sport would you perform a slam dunk?|Basketball|Volleyball|Tennis|Rugby
How often are the Summer Olympics held?|Every 4 years|Every 2 years|Every 3 years|Every 5 years
What sport is played at Wimbledon?|Tennis|Golf|Cricket|Polo
How many holes are on a standard golf course?|18|9|12|21
Which country has won the most FIFA World Cups?|Brazil|Germany|Italy|Argentina
In bowling, what is it called when you knock down all pins on the first throw?|Strike|Spare|Split|Turkey
What is the maximum score in a single frame of snooker (break)?|147|155|100|180
Which sport uses a shuttlecock?|Badminton|Squash|Table tennis|Lacrosse
How long is a marathon (approx.)?|42.2 km|26.2 km|50 km|35 km
In which sport do teams compete for the Stanley Cup?|Ice hockey|Baseball|American football|Basketball
How many rings are on the Olympic flag?|5|4|6|7
What do you call a score of zero in tennis?|Love|Nil|Duck|Blank
Which martial art originated in Japan and means "gentle way"?|Judo|Karate|Kung fu|Taekwondo
What color is the center of an archery target?|Gold/Yellow|Red|Blue|Black
Which sport is known as "the beautiful game"?|Soccer/Football|Basketball|Cricket|Tennis
How many points is a touchdown worth in American football?|6|7|3|5
In cricket, how many balls are in an over?|6|5|8|10
Which country hosted the 2016 Summer Olympics?|Brazil|China|UK|Japan
In which sport would you see a "hat-trick"?|Soccer (and others)|Swimming|Golf|Bowling only
`),
	food: pack(`
What is the main ingredient in guacamole?|Avocado|Pea|Cucumber|Spinach
Which country is famous for sushi?|Japan|China|Thailand|Korea
What is the main ingredient in hummus?|Chickpeas|Lentils|Black beans|Peanuts
Which nut is used to make marzipan?|Almond|Cashew|Walnut|Hazelnut
What type of food is brie?|Cheese|Bread|Wine|Sausage
Jollof rice is a famous dish from which region?|West Africa|South Asia|The Caribbean|Middle East
What is the most consumed beverage in the world after water?|Tea|Coffee|Soda|Beer
Which fruit has its seeds on the outside?|Strawberry|Raspberry|Kiwi|Fig
Paella is a dish from which country?|Spain|Italy|Mexico|Portugal
What gives bread its rise?|Yeast|Salt|Sugar|Butter
Which spice is the most expensive by weight?|Saffron|Vanilla|Cardamom|Cinnamon
What is tofu made from?|Soybeans|Rice|Wheat|Chickpeas
What is a Margherita pizza topped with?|Tomato, mozzarella, basil|Ham and pineapple|Pepperoni|Mushrooms and olives
Which country invented croissants as we know them (popularized)?|France|Austria|Belgium|Switzerland
What is the main ingredient in a traditional omelette?|Eggs|Milk|Flour|Potatoes
Kimchi is a fermented dish from which country?|Korea|Japan|Vietnam|China
What color are pistachio nuts inside?|Green|Brown|White|Purple
Which vegetable makes people cry when cut?|Onion|Garlic|Leek|Pepper
What is the Italian word for "little strings" pasta?|Spaghetti|Penne|Fusilli|Rigatoni
Which drink is made from fermented grapes?|Wine|Beer|Cider|Sake
`),
	music: pack(`
How many lines are on a standard music staff?|5|4|6|7
Which instrument is Yo-Yo Ma famous for?|Cello|Violin|Piano|Flute
What does "forte" mean in music?|Loud|Soft|Fast|Slow
Which singer is known as the "King of Pop"?|Michael Jackson|Elvis Presley|Prince|Justin Timberlake
Which band's members are John, Paul, George and Ringo?|The Beatles|The Monkees|The Kinks|The Who
Which instrument family does the trumpet belong to?|Brass|Woodwind|Percussion|Strings
How many keys does a standard piano have?|88|76|92|64
Which composer wrote "Für Elise"?|Beethoven|Mozart|Bach|Chopin
Afrobeat pioneer Fela Kuti was from which country?|Nigeria|Ghana|Senegal|Kenya
Which singer is known as "Queen B"?|Beyoncé|Rihanna|Mariah Carey|Whitney Houston
What is the highest female singing voice?|Soprano|Alto|Mezzo|Contralto
What genre of music originated in Jamaica in the late 1960s?|Reggae|Salsa|Samba|Ska only
Which musical instrument has pedals and strings and is plucked?|Harp|Guitar|Cello|Banjo
"Bohemian Rhapsody" is by which band?|Queen|Led Zeppelin|Pink Floyd|The Doors
How many beats are in a whole note (in 4/4)?|4|2|1|8
Which country does K-pop come from?|South Korea|Japan|China|Thailand
What does a metronome do?|Keeps tempo|Tunes strings|Amplifies sound|Records music
Which singer released "Rolling in the Deep"?|Adele|Amy Winehouse|Duffy|Florence Welch
Which instrument has black and white keys?|Piano|Xylophone|Accordion only|Drum
What is a group of four musicians called?|Quartet|Trio|Quintet|Octet
`),
	emoji: pack(`
🦁👑 Which movie is this?|The Lion King|Madagascar|Jungle Book|Zootopia
🧊❄️👸 Which movie is this?|Frozen|Snow White|Ice Age|Narnia
🕷️🧑 Which superhero is this?|Spider-Man|Ant-Man|Batman|Venom
🚢🧊💔 Which movie is this?|Titanic|Jaws|Poseidon|Waterworld
🦖🏝️ Which movie is this?|Jurassic Park|King Kong|Godzilla|Land Before Time
👻🚫 Which movie is this?|Ghostbusters|Casper|Beetlejuice|Poltergeist
🧙‍♂️💍🌋 Which movie is this?|The Lord of the Rings|Harry Potter|The Hobbit only|Willow
🐠🔍 Which movie is this?|Finding Nemo|Shark Tale|Moana|Luca
👽📞🏠 Which movie is this?|E.T.|Alien|Men in Black|Signs
🍫🏭🎫 Which movie is this?|Charlie and the Chocolate Factory|Matilda|Big Fish|Hugo
🐀👨‍🍳 Which movie is this?|Ratatouille|Stuart Little|Flushed Away|Chef
⭐⚔️ Which movie series is this?|Star Wars|Star Trek|Dune|Avatar
🦇🧑 Which superhero is this?|Batman|Dracula|Daredevil|Nightwing
🎈🏠👴 Which movie is this?|Up|Coco|Inside Out|Soul
🐼🥋 Which movie is this?|Kung Fu Panda|Karate Kid|Big Hero 6|Mulan
🧜‍♀️🌊 Which movie is this?|The Little Mermaid|Moana|Aquaman|Splash
🤖🌱💚 Which movie is this?|WALL·E|Robots|Iron Giant|Big Hero 6
💀🎸🌼 Which movie is this?|Coco|Corpse Bride|Book of Life|Encanto
🐉🏠🦷 Which movie is this?|How to Train Your Dragon|Shrek|Mulan|Pete's Dragon
🏎️⚡ Which movie is this?|Cars|Speed Racer|Turbo|Fast & Furious
🌧️🍔 Which movie is this?|Cloudy with a Chance of Meatballs|Twister|Ratatouille|Hotel Transylvania
🧸🤠🚀 Which movie is this?|Toy Story|Night at the Museum|Bolt|Ted
`),
	animals: pack(`
Which animal says "Moo"?|🐮 Cow|🐷 Pig|🐑 Sheep|🐴 Horse
Which animal says "Oink"?|🐷 Pig|🐶 Dog|🐮 Cow|🐔 Chicken
Which animal says "Baa"?|🐑 Sheep|🐐 Goat|🐮 Cow|🦆 Duck
Which animal says "Quack"?|🦆 Duck|🐸 Frog|🐔 Chicken|🦉 Owl
Which animal says "Woof"?|🐶 Dog|🐱 Cat|🦊 Fox|🐺 Wolf
Which animal says "Meow"?|🐱 Cat|🐶 Dog|🐭 Mouse|🐰 Rabbit
Which animal says "Neigh"?|🐴 Horse|🐮 Cow|🦓 Zebra|🐷 Pig
Which animal says "Ribbit"?|🐸 Frog|🦆 Duck|🐍 Snake|🐢 Turtle
Which animal says "Hoot hoot"?|🦉 Owl|🐦 Bird|🦇 Bat|🐔 Chicken
Which animal ROARS?|🦁 Lion|🐑 Sheep|🐰 Rabbit|🐟 Fish
Which animal says "Hiss"?|🐍 Snake|🐸 Frog|🐶 Dog|🐴 Horse
Which animal says "Cock-a-doodle-doo"?|🐓 Rooster|🦆 Duck|🦉 Owl|🐦 Sparrow
Which animal says "Squeak"?|🐭 Mouse|🐘 Elephant|🐻 Bear|🐮 Cow
Which animal goes "Buzz"?|🐝 Bee|🦋 Butterfly|🐞 Ladybug|🐜 Ant
Which animal trumpets with its trunk?|🐘 Elephant|🦒 Giraffe|🦛 Hippo|🐊 Crocodile
Which animal says "Gobble gobble"?|🦃 Turkey|🐔 Chicken|🦆 Duck|🦢 Swan
Which animal howls at the moon?|🐺 Wolf|🐱 Cat|🐮 Cow|🐑 Sheep
Which animal hops and has long ears?|🐰 Rabbit|🐭 Mouse|🐶 Dog|🐢 Turtle
Which animal has black and white stripes?|🦓 Zebra|🐼 Panda|🐄 Cow|🐯 Tiger
Which animal lives in the sea and has 8 arms?|🐙 Octopus|🦀 Crab|🐬 Dolphin|🐠 Fish
`)
};
var SPELLING = {
	easy: [
		"apple|I ate an apple.",
		"happy|She feels happy today.",
		"friend|He is my best friend.",
		"school|We walk to school.",
		"water|Drink some water.",
		"little|A little puppy.",
		"yellow|The sun is yellow.",
		"garden|Flowers grow in the garden.",
		"pencil|Write with a pencil.",
		"monkey|The monkey climbs trees.",
		"jumped|The frog jumped.",
		"orange|An orange is a fruit.",
		"window|Look out the window.",
		"family|I love my family.",
		"birthday|Happy birthday to you!",
		"rabbit|The rabbit hops.",
		"rainbow|A rainbow has seven colors.",
		"turtle|The turtle is slow.",
		"kitchen|Cook in the kitchen.",
		"button|Press the button."
	],
	medium: [
		"beautiful|What a beautiful day.",
		"library|Borrow a book from the library.",
		"necessary|Is that really necessary?",
		"calendar|Check the calendar.",
		"separate|Keep them separate.",
		"favorite|Pizza is my favorite.",
		"surprise|It was a surprise party.",
		"February|My birthday is in February.",
		"Wednesday|See you on Wednesday.",
		"restaurant|We ate at a restaurant.",
		"chocolate|I love chocolate.",
		"dinosaur|The dinosaur was huge.",
		"adventure|Let's go on an adventure.",
		"tomorrow|See you tomorrow.",
		"question|Ask a question.",
		"different|Every snowflake is different.",
		"vegetable|Eat your vegetables.",
		"knowledge|Knowledge is power.",
		"scissors|Cut with scissors.",
		"neighbor|Our neighbor is kind."
	],
	hard: [
		"rhythm|Dance to the rhythm.",
		"conscience|Listen to your conscience.",
		"accommodate|The hotel can accommodate us.",
		"embarrass|Don't embarrass me.",
		"millennium|A new millennium began.",
		"occurrence|A rare occurrence.",
		"mischievous|A mischievous kitten.",
		"pronunciation|Practice your pronunciation.",
		"questionnaire|Fill in the questionnaire.",
		"onomatopoeia|Buzz is an onomatopoeia.",
		"bureaucracy|Too much bureaucracy.",
		"entrepreneur|She is an entrepreneur.",
		"silhouette|A silhouette against the sky.",
		"liaison|He is the liaison.",
		"Mediterranean|The Mediterranean Sea.",
		"chrysanthemum|A chrysanthemum blooms.",
		"surveillance|Under surveillance.",
		"conscientious|A conscientious worker.",
		"perseverance|Perseverance pays off.",
		"acquaintance|An old acquaintance."
	]
};
var qKey = (s) => String(s).toLowerCase().replace(/[\s\p{P}]+/gu, " ").trim();
for (const [cat, text] of Object.entries(MORE_TRIVIA)) {
	var _TRIVIA$cat;
	const list = (_TRIVIA$cat = TRIVIA[cat]) !== null && _TRIVIA$cat !== void 0 ? _TRIVIA$cat : TRIVIA[cat] = [];
	const have = new Set(list.map((q) => qKey(q.q)));
	for (const q of pack(text)) if (q.choices.length === 4 && !have.has(qKey(q.q))) have.add(qKey(q.q)), list.push(q);
}
for (const [level, words] of Object.entries(MORE_SPELLING)) {
	var _SPELLING$level;
	const list = (_SPELLING$level = SPELLING[level]) !== null && _SPELLING$level !== void 0 ? _SPELLING$level : SPELLING[level] = [];
	const have = new Set(list.map((w) => w.split("|")[0].toLowerCase()));
	for (const w of words) if (!have.has(w.split("|")[0].toLowerCase())) have.add(w.split("|")[0].toLowerCase()), list.push(w);
}
// src/lib/games/content/decks-more.js
var MORE_DECKS = {
	"never-ever": `
1|Never have I ever eaten an entire pizza by myself.
1|Never have I ever fallen asleep on public transport and missed my stop.
1|Never have I ever pretended to laugh at a joke I didn't get.
1|Never have I ever said "you too" when a waiter told me to enjoy my meal.
1|Never have I ever Googled myself.
1|Never have I ever waved back at someone who wasn't waving at me.
1|Never have I ever practiced an argument in the shower.
1|Never have I ever looked for my phone while holding it.
1|Never have I ever worn the same outfit two days in a row.
1|Never have I ever hidden from a neighbor.
1|Never have I ever lied about reading a book.
1|Never have I ever sung in the car and been caught by another driver.
1|Never have I ever eaten cereal for dinner.
1|Never have I ever named a car, plant or other object.
1|Never have I ever been stuck in an elevator.
1|Never have I ever sent a voice note by accident.
1|Never have I ever tried a viral recipe that went horribly wrong.
1|Never have I ever forgotten a close friend's birthday.
1|Never have I ever taken a selfie with a celebrity.
1|Never have I ever gotten a haircut I regretted immediately.
1|Never have I ever been chased by an animal.
1|Never have I ever stayed up all night playing a video game.
1|Never have I ever laughed at a funeral or other serious moment.
1|Never have I ever eaten something that fell on the floor in public.
1|Never have I ever pretended my phone died to avoid replying.
2|Never have I ever read someone else's messages without asking.
2|Never have I ever lied to get out of a date.
2|Never have I ever rated a date out of ten to my friends.
2|Never have I ever been dumped by text.
2|Never have I ever re-downloaded a dating app the same week I deleted it.
2|Never have I ever been jealous of a friend's partner.
2|Never have I ever pretended to be busy to dodge plans I'd agreed to.
2|Never have I ever sent a risky text and then turned my phone off.
2|Never have I ever been the third wheel on purpose.
2|Never have I ever flirted my way out of trouble.
3|Never have I ever kissed someone and regretted it immediately.
3|Never have I ever had a crush on a friend's sibling.
3|Never have I ever gone home with someone on a first date.
3|Never have I ever hooked up with an ex after the breakup.
3|Never have I ever sent a flirty text to the wrong person.
`,
	"most-likely": `
1|Who is most likely to become a famous chef?
1|Who is most likely to cry during an animated movie?
1|Who is most likely to forget where they parked?
1|Who is most likely to have a secret talent nobody knows about?
1|Who is most likely to win a dance battle?
1|Who is most likely to get a pet they can't look after?
1|Who is most likely to become a meme?
1|Who is most likely to show up an hour early?
1|Who is most likely to start a podcast?
1|Who is most likely to go viral by accident?
1|Who is most likely to be on a game show?
1|Who is most likely to pick up a very strange hobby?
1|Who is most likely to fall for an obvious prank?
1|Who is most likely to spend all their money on shoes?
1|Who is most likely to live to 100?
1|Who is most likely to write a best-selling book?
1|Who is most likely to burn water while cooking?
1|Who is most likely to talk to animals like they're people?
1|Who is most likely to win an argument even when they're wrong?
1|Who is most likely to sleep through an earthquake?
1|Who is most likely to plan the perfect surprise party?
1|Who is most likely to travel to space?
1|Who is most likely to become a politician?
1|Who is most likely to cry when their team loses?
1|Who is most likely to get lost in a supermarket?
2|Who is most likely to fall in love on vacation?
2|Who is most likely to have a secret social media account?
2|Who is most likely to get back with an ex?
2|Who is most likely to forget their partner's birthday?
2|Who is most likely to elope?
2|Who is most likely to marry someone they just met?
2|Who is most likely to have the most dramatic breakup story?
2|Who is most likely to start drama in the group chat?
2|Who is most likely to get kicked out of a party?
2|Who is most likely to lie about their age on a dating app?
3|Who is most likely to have a secret crush on someone here?
3|Who is most likely to send a risky photo by mistake?
3|Who is most likely to hook up at a wedding?
3|Who is most likely to have the wildest weekend story?
3|Who is most likely to kiss a stranger at midnight on New Year's?
`,
	"hot-seat": `
1|What's the best gift you've ever received?
1|What's a food you refuse to eat?
1|If you could live anywhere, where would it be?
1|What's your most-used emoji?
1|What's the weirdest dream you remember?
1|What's your hidden talent?
1|What's the last thing you searched on your phone?
1|What's a movie you could watch over and over?
1|Who was your childhood celebrity crush?
1|What's the most useless thing you own?
1|What's the best advice you've ever gotten?
1|What would your last meal be?
1|What's your signature dance move?
1|What's a hill you'll die on?
1|Which fictional character are you most like?
2|What's the most embarrassing thing you've done in front of a crush?
2|What's a secret you kept from your parents as a kid?
2|What's the worst date you've ever been on?
2|What's the pettiest thing you've ever done?
2|What's the biggest lie you've told to get out of something?
2|What's a red flag you chose to ignore?
2|What's a text you regret sending?
2|What's your most irrational fear?
2|Who here would you trust with your unlocked phone?
2|What's the most trouble you've ever been in?
3|What's the boldest move you've made on a crush?
3|Who was your most regrettable kiss?
3|What's a secret about you nobody here knows?
3|What's the wildest thing you've done at a party?
3|What's the most daring thing you've done for love?
`,
	"wyr-party": `
1|Have a rewind button for your life || a pause button
1|Only eat sweet food forever || only eat salty food forever
1|Always be 10 minutes late || always be 20 minutes early
1|Live without music || live without movies
1|Be the funniest person in the room || the smartest person in the room
1|Have a personal chef || a personal driver
1|Speak every language || play every instrument
1|Live in a treehouse || live on a houseboat
1|Never have to sleep || never have to eat
1|Have unlimited free flights || unlimited free food
1|Be famous for something embarrassing || never be famous at all
1|Always have to whisper || always have to shout
1|Fight one horse-sized duck || 100 duck-sized horses
1|Have a pet dragon || be a dragon
1|Relive the same day for a year || skip ahead five years
1|Give up your phone for a month || give up hot showers for a month
1|Be stranded on an island alone || with someone who never stops talking
1|Have no internet for a year || no friends nearby for a year
1|Only wear one color forever || never wear the same outfit twice
1|Talk to animals || read people's minds
1|Be a famous singer || a famous athlete
1|Explore the deep ocean || explore outer space
2|Read your partner's texts || have them read yours
2|Have your search history made public || your bank statements made public
2|Date someone with no sense of humor || someone with no ambition
2|Go on a blind date picked by your mom || picked by your best friend
2|Lose all your photos || lose all your messages
2|Have your ex as your boss || your boss as your ex
2|Accidentally like your crush's oldest photo || accidentally send them a voice note
3|Have your browser history shown on the TV || your last 10 DMs read aloud
`,
	"this-or-that": `
1|Beach || mountains
1|Pancakes || waffles
1|Bubble bath || hot shower
1|Board games || video games
1|Sneakers || sandals
1|Rainy day in || sunny day out
1|Popcorn || nachos
1|Handwritten letter || voice note
1|Morning person || night owl
1|Sweet || savory
1|Books || movies
1|Cats || dogs
1|Summer || winter
1|Pizza || burgers
1|Texting || calling
1|Netflix || YouTube
1|Sneakers || sandals
1|City || countryside
1|Pancakes || waffles
1|Window seat || aisle seat
1|Comedy || horror
1|Early flight || late flight
1|Chocolate || vanilla
1|Road trip || flight
1|Sunrise || sunset
1|Spicy || mild
1|Hot shower || cold shower
1|Fries || onion rings
1|Android || iPhone
1|Board games || video games
1|Plan everything || go with the flow
1|Cook at home || eat out
1|Rain || snow
1|Big party || small dinner
1|Save money || spend on experiences
1|Karaoke || dance floor
1|Cereal first || milk first
`,
	"get-to-know": `
1|What's a skill you'd love to master?
1|What's the best concert or show you've ever been to?
1|What's your favorite way to spend a Sunday?
1|What's a small thing that makes your day better?
1|What's the most interesting place you've visited?
1|What's your comfort food?
1|What job would you do if money didn't matter?
1|What's a book or show that changed how you think?
1|What's your earliest memory?
1|What's something you're weirdly good at?
1|Who's someone you look up to, and why?
1|What's the best meal you've ever had?
1|What's on your bucket list for this year?
1|What's your favorite holiday tradition?
1|What would your perfect day look like?
1|What's a smell that instantly takes you back?
1|What's a trend you never understood?
1|If you could have dinner with anyone, who would it be?
1|What's your favorite thing about where you grew up?
1|What's an app you couldn't live without?
1|What's the last thing that made you laugh out loud?
1|What's your favorite season, and why?
1|What were you obsessed with as a kid?
1|What's a goal you're working on right now?
1|What's your go-to coffee shop order?
1|What's the most spontaneous thing you've ever done?
1|What would you name a boat?
1|What's the best compliment you've ever received?
1|Which decade would you live in if you could?
1|What's a skill you learned from a parent or grandparent?
`,
	"deep-talk": `
1|What's something you've changed your mind about in the last few years?
1|When do you feel most like yourself?
1|What's a fear you've overcome?
1|What does a good life look like to you?
1|What's a lesson you learned the hard way?
1|Who has had the biggest influence on who you are?
1|What do you want to be remembered for?
1|What's something you wish more people knew about you?
1|When did you last feel truly proud of yourself?
1|What's a dream you gave up on, and would you go back to it?
1|What does friendship mean to you?
1|What's something you're still learning to let go of?
1|What would you tell your younger self?
1|What's a belief you grew up with that you've questioned?
1|What makes you feel loved?
1|What's the bravest thing you've ever done?
1|What are you most grateful for right now?
1|What's a risk you're glad you took?
1|What always gives you hope?
1|How do you handle disappointment?
1|What would you do if you knew you couldn't fail?
1|What moment changed the direction of your life?
1|Which part of your personality took you longest to accept?
1|What's something you need to forgive yourself for?
1|What does success mean to you now compared with five years ago?
`,
	superlatives: `
1|🏆 Most likely to start a dance circle
1|🏆 Best laugh
1|🏆 Biggest foodie
1|🏆 Best storyteller
1|🏆 Most competitive
1|🏆 Best playlist
1|🏆 Most likely to be late
1|🏆 Best hugger
1|🏆 Most dramatic
1|🏆 Best road-trip buddy
1|🏆 Most likely to win a game show
1|🏆 Best advice giver
1|🏆 Most adventurous
1|🏆 Best cook
1|🏆 Most likely to adopt every pet
1|🏆 Best smile
1|🏆 Most likely to go viral
1|🏆 Best at keeping secrets
1|🏆 Calmest under pressure
1|🏆 Best plus-one
`,
	"sip-spill": `
1|T|What's the most money you've spent on one night out?
1|T|What's your most embarrassing drunk text?
1|T|Who in this room would you call to bail you out?
1|T|What's the worst hangover you've ever had?
1|T|What's a lie you've told on a first date?
1|D|Let the group read your last three search queries.
1|D|Do an impression of someone here until someone guesses who.
1|D|Speak in a fake accent until your next turn.
1|D|Let the person on your right post an emoji to your story.
1|D|Call a friend and sing them "Happy Birthday".
2|T|Who was your worst kiss?
2|T|What's the shadiest thing you've done to an ex?
2|T|Who here would you swipe right on?
2|T|What's the longest you've left a crush on read on purpose?
2|T|What's a secret you've kept from your best friend?
2|D|Text your last ex "thinking of you", or take two sips.
2|D|Let the group scroll your camera roll for 10 seconds.
2|D|Show your most recent DM conversation.
2|D|Let someone else write your next text to anyone.
2|D|Give a dramatic reading of your last text conversation.
3|T|What's the wildest place you've hooked up?
3|T|Who in this room have you thought about kissing?
3|T|What's your biggest turn-on?
3|T|What's the most scandalous thing you've done on a night out?
3|T|Have you ever hooked up with someone whose name you didn't know?
3|D|Whisper your best pickup line to the person on your left.
3|D|Let the group pick someone for you to text "you up?"
3|D|Show the last flirty message you sent.
3|D|Show off your sexiest dance move for 15 seconds.
3|D|Swap an item of clothing with the person on your right.
`,
	"never-after-dark": `
1|Never have I ever ordered a drink I couldn't pronounce.
1|Never have I ever lost my phone on a night out.
1|Never have I ever fallen asleep in a bathroom at a party.
1|Never have I ever eaten fast food at 3 a.m.
1|Never have I ever claimed it was my birthday for a free drink.
1|Never have I ever left a party without saying goodbye.
1|Never have I ever danced on a table.
1|Never have I ever cried at a club.
1|Never have I ever lost a shoe on a night out.
1|Never have I ever started a conga line.
2|Never have I ever made out with someone on a dance floor.
2|Never have I ever given someone a fake number.
2|Never have I ever woken up with a bruise I couldn't explain.
2|Never have I ever drunk-called someone I really shouldn't have.
2|Never have I ever been kicked out of a taxi or rideshare.
2|Never have I ever kissed someone to make someone else jealous.
2|Never have I ever gotten a tattoo or piercing on a whim.
2|Never have I ever crashed a party I wasn't invited to.
2|Never have I ever pretended to be someone else at a bar.
2|Never have I ever deleted a message before they could read it.
3|Never have I ever hooked up in a bathroom.
3|Never have I ever been caught sneaking someone in or out.
3|Never have I ever kissed two people at the same party.
3|Never have I ever had a vacation fling.
3|Never have I ever sexted someone in this room.
3|Never have I ever woken up next to someone and forgotten their name.
3|Never have I ever hooked up with a coworker after drinks.
3|Never have I ever sent a spicy photo to the wrong person.
3|Never have I ever made out with someone in a taxi.
3|Never have I ever had a friends-with-benefits thing end in drama.
`,
	receipts: `
1|Who in this room is most likely to cry after two drinks?
1|Who in this room is the worst at hiding a hangover?
1|Who in this room would order the most expensive drink?
1|Who in this room is the best wingperson?
1|Who in this room would talk to a stranger at the bar for an hour?
1|Who in this room is most likely to lose their keys tonight?
1|Who in this room is most likely to start karaoke?
1|Who in this room will be first to leave tonight?
1|Who in this room would last the longest on a night out?
1|Who in this room is most likely to order food at 2 a.m.?
2|Who in this room has the messiest dating history?
2|Who in this room is most likely to slide into a celebrity's DMs?
2|Who in this room has the most exes?
2|Who in this room would read their partner's texts?
2|Who in this room is most likely to have a secret dating profile?
2|Who in this room is the biggest flirt?
2|Who in this room is most likely to ghost someone after a great date?
2|Who in this room gives the worst dating advice?
3|Who in this room is most likely to hook up tonight?
3|Who in this room has the wildest story they've never told?
3|Who in this room is most likely to kiss someone here before the night ends?
3|Who in this room has the most surprising type?
3|Who in this room would be wildest on a bachelor or bachelorette trip?
3|Who in this room is most likely to be in a secret situationship?
3|Who in this room sends the spiciest texts?
`,
	poison: `
1|Only drink water for the rest of the night || only drink the group's mystery mix
1|Pick everyone's drinks tonight || let everyone pick yours
1|Sip every time you laugh || sip every time you say "like"
1|Lose your phone tonight || lose your wallet tonight
1|Sing one song at karaoke || dance alone for a whole song
1|Pay for the next round || buy everyone late-night food
1|Wear sunglasses indoors all night || wear your clothes inside out
1|Be designated driver every weekend for a month || stay in every weekend for a month
1|Only speak in questions for 10 minutes || only speak in rhymes for 10 minutes
1|Drink your next drink through a straw || drink it without using your hands
2|Have your mom see your last night out || have your boss see it
2|Text your ex "I miss you" || text your boss "I love you"
2|Let the group post on your Instagram || let them reply to your next three texts
2|Tell the group your worst kiss || your most embarrassing hookup story
2|Go on a date with someone here || set up two people here on a date
2|Have your crush see your drunk dancing || hear your drunk singing
2|Read your last DM out loud || show your recent search history
3|Kiss someone here on the cheek || let someone here kiss you on the cheek
3|Reveal your celebrity hall pass || reveal your type in this room
3|Take a body shot || give a body shot
3|Spend 7 minutes in a closet with someone the group picks || tell the group your wildest fantasy
3|Show your last flirty text || let someone send one from your phone
3|Slow dance with the person on your left || serenade the person on your right
3|Reveal who here you'd date || who here you'd never date
3|Swap shirts with someone here || go shirtless for one round
`,
	"hot-seat-dark": `
1|What's your most chaotic night-out story?
1|What's your go-to drink order, and what does it say about you?
1|What's the dumbest thing you've done drunk?
1|What's the worst pickup line anyone has used on you?
1|What's your biggest dating red flag?
1|What's the strangest place you've woken up?
1|Who here would you want as your wingperson?
1|What's your worst habit when you've had a few?
2|What's the longest you've been single?
2|What's the most embarrassing moment in your dating history?
2|Who was your worst ex, and why?
2|What's a lie you've told a partner?
2|What's your guilty-pleasure type?
2|What's the most awkward way you've been caught flirting?
2|Have you ever been the "other person"?
2|What's something about your love life you'd never tell your parents?
3|What's your wildest hookup story?
3|What's your secret turn-on?
3|Who in this room would you kiss if you had to?
3|What's the most daring thing you've done in bed?
3|What's a fantasy you've never acted on?
3|Have you ever hooked up with someone in this friend group?
3|What's the fastest you've gone from meeting someone to kissing them?
3|What's the riskiest place you've hooked up?
3|What's a rumor about you that's actually true?
`
};
// src/lib/games/content/decks-xxx.js
/** Extra cards for decks that already exist. */
var XXX_MORE = {
	spark: `
4|Strip each other completely, slowly, one piece at a time. No touching until the last piece hits the floor.
4|Go down on {other} for two minutes. They're only allowed to say "more" or "slower".
4|Touch yourself while {other} watches from across the room. They can't touch you until the timer's done.
4|Tell {other}, in filthy detail, exactly how you want to be fucked tonight.
4|69 for three minutes. First one to stop gets to pick the next card.
4|Kiss your way down {other}'s body and stop just before the good part. Hold it for ten seconds. Then don't stop.
4|Get on your knees. {other} decides what happens next.
4|Use only your tongue for the next three minutes. Anywhere they point.
4|Ride {other} as slowly as you possibly can for two minutes.
4|Pin {other}'s wrists above their head and take what you want (with their green light).
4|Pick a toy. Use it on {other} until they beg — then make them beg again.
4|Shower together. Nobody leaves until somebody has come.
4|Lie back. {other} gets five minutes to do anything on your yes list.
4|Edge {other} three times. On the fourth, let them finish.
4|Describe the dirtiest dream you've had about {other}. Then act out the first part.
4|Mirror time: have sex where you can both watch.
4|Blindfold {other}, tie their hands with something soft, and tease them for five minutes.
4|Make {other} come using only your hands. Take your time.
4|Bend over the nearest piece of furniture. {other} has free rein for three minutes.
4|Whisper the filthiest word you know into {other}'s ear while touching them where it counts.
4|Sit on {other}'s face — or invite them to sit on yours.
4|Take turns: one minute each going down on the other, five rounds.
4|Lick something sweet off {other}'s body. They choose where.
4|Fuck in a room of the house you've never used for it.
4|Spank {other} five times, harder each time, until they say stop or "again".
4|Say "please" every time you want something for the next ten minutes. {other} decides whether you get it.
4|Lube up and give {other} a slippery full-body massage that ends exactly where they want.
4|Quickie: three minutes on the clock, clothes optional, finish optional.
4|Choose your favourite position and stay in it until someone can't take it any more.
4|Set your phone camera to selfie mode and watch yourselves — nothing saved, nothing sent.
`,
	"sensual-tod": `
4|T|What's the dirtiest thing you've ever wanted me to do to you but never asked for?
4|T|Describe, step by step, the best orgasm I've ever given you.
4|T|What's your favourite thing to think about when you touch yourself?
4|T|Which position do you secretly want more of?
4|T|What's the filthiest thing you'd let me say to you in bed?
4|T|Spit or swallow — and why?
4|T|What's one kink you've Googled but never admitted to?
4|T|Where's the riskiest place you'd want us to have sex?
4|T|What sound do I make that turns you on the most? Imitate it.
4|T|What would you do if I tied you up right now?
4|T|What's the best porn category, honestly?
4|T|Top, bottom or switch tonight — and why?
4|T|What's a toy you'd want us to buy together?
4|T|What would you want me to wear (or not wear) to drive you wild?
4|T|What's the most times you've come in one night?
4|T|Rate my oral skills out of ten. Then tell me how to make it an eleven.
4|T|Have you ever faked it with me? Be honest — no penalty.
4|T|What's one thing you'd like me to do harder?
4|D|Take off everything you're wearing and stay that way for the rest of the game.
4|D|Go down on me for one minute, then stop and ask nicely if you can continue.
4|D|Touch yourself for 60 seconds while maintaining eye contact with me.
4|D|Let me use any toy I like on you for two minutes.
4|D|Talk dirty to me for one full minute without stopping.
4|D|Give me a lap dance — finish with whatever you think I deserve.
4|D|Kiss and lick from my knee to my inner thigh — stop one inch short.
4|D|Let me tie your hands for the next three cards.
4|D|Spank me five times. I'll count.
4|D|Put my fingers in your mouth and show me what you'd rather be doing.
4|D|Get me as close to coming as you can — then stop for 30 seconds.
4|D|Sit on my lap facing me and grind for one song.
4|D|Choose a position and hold it for two minutes, whatever happens.
4|D|Undress me with your teeth (at least one item).
4|D|Moan the way you do when it's really good — right in my ear.
4|D|Let me draw on your body where I want to touch you next.
4|D|Do the one thing you know drives me crazy. Now.
4|D|Pick the next five minutes: anything from our yes list, no talking.
`,
	"wheel-pleasure": `
4|Oral — 2 minutes
4|69
4|Toy of their choice
4|Edge them once
4|Spanking round
4|Ride slowly
4|Dirty talk only
4|Tied hands
4|Mutual touching
4|Shower sex
4|Lap dance & more
4|Bend over
4|Their favourite position
4|Make them beg
4|Watch in the mirror
4|Lick anything
`
};
/** Brand-new decks: [format, lines]. */
var XXX_NEW = {
	positions: ["deck", `
1|Spooning — lie on your sides, one behind the other. Slow, close, hands free to wander.
1|Lazy cowgirl — one partner sits back against pillows, the other straddles and sets the pace.
1|Missionary with a pillow under the hips — the classic, with a better angle.
1|Face to face, sitting — wrap your legs around each other and rock.
1|Lotus — one sits cross-legged, the other sits in their lap facing them.
2|Doggy — on all fours, partner behind. Reach back and grab whatever you like.
2|Reverse cowgirl — straddle facing away. The one underneath gets the view.
2|Legs up — on your back, ankles on their shoulders.
2|Standing from behind — hands on the wall, they do the work.
2|Edge of the bed — lie back at the edge, partner stands between your legs.
2|Butterfly — hips at the edge of the table or counter, legs up on their chest.
2|Lap dance finale — they sit on a chair, you ride it out facing them.
3|Prone bone — lie flat on your stomach, partner on top from behind. Deep and slow.
3|Wheelbarrow-lite — hands on the bed, they hold your hips up from behind.
3|Standing carry — wrap your legs around them, back against the wall.
3|Pretzel — you on your side, they straddle your bottom leg and hug the top one.
3|Shower wall — face the tiles, warm water, one hand on the wall.
3|Bridge — on your back, hips lifted, they kneel between your legs.
3|Mirror doggy — doggy facing a mirror, eyes on each other the whole time.
3|Couch arm — bend over the arm of the sofa, they stand behind.
4|69 — top or side by side. Nobody finishes first.
4|Face-sitting — they lie back, you lower yourself onto their mouth and steer.
4|Oral on the edge — you sit on the edge of the bed, they kneel and take their time.
4|Toy-assisted cowgirl — ride them with a vibrator pressed where it counts.
4|Tied missionary — wrists bound with something soft, they set every pace.
4|Doggy with a spank — every fifth stroke earns one. Count out loud.
4|Edge-and-switch — change position every time someone gets close. Five switches, then finish.
4|Standing 69 — only if you're strong and very trusting. Do it on the bed.
4|Slow anal (if it's a yes) — lots of lube, spooning, they move only when you say.
4|Pegging or strap-on (if it's a yes) — you choose the position, they choose the pace.
4|Blindfolded cowgirl — rider is blindfolded and goes entirely by feel.
4|Kitchen counter — pick a sturdy one, then pick a pace.
4|Mutual watch — sit facing each other and touch yourselves. First to come picks the next card.
4|Hair pull doggy — a gentle fist of hair, a firm grip on the hips, green light first.
4|Shower 69 alternative — take turns kneeling under the water.
4|Car seat recline — at home in the garage or driveway only. Fogged windows mandatory.
`],
	"filthy-mouth": ["deck", `
2|Tell {other} three things you love about their body — use the dirtiest words you're comfortable with.
2|Finish the sentence, out loud, slowly: "Tonight I want you to…"
2|Read {other} the last flirty text you sent them — in your sexiest voice.
2|Describe how {other} looks right now as if you're narrating porn.
2|Whisper one word that makes you think of sex with {other}.
2|Say {other}'s name the way you'd say it in bed.
3|Tell {other} exactly what you were thinking the last time you wanted them in public.
3|Text {other} (they're right here) the dirtiest message you can write. They read it out loud.
3|Moan for {other}. No words — just make them know what you want.
3|Describe your favourite part of {other}'s body without naming it. They guess.
3|Tell {other} what you'll do to them later, using only food words.
3|Give {other} a list of instructions as if they're your sex toy for five minutes.
4|Talk {other} through how you'd make them come — every step, every word filthy.
4|Tell {other} the nastiest thing you've ever fantasised about doing with them.
4|Beg {other} for something. Mean it. They decide if it was good enough.
4|Narrate what you're doing while you touch {other} — no stopping for 60 seconds.
4|Tell {other} what they taste like.
4|Call {other} the name they secretly want to be called in bed (ask first if you don't know).
4|Describe the best sex you've had together as if you're telling it to them for the first time.
4|Say "fuck me" in five different ways: sweet, desperate, bossy, whispered, laughing.
4|Tell {other} where you want them to finish.
4|Order {other} to do one thing to you, using the filthiest words you know.
4|Give {other} a dirty review of their oral skills, five stars or otherwise.
4|Tell {other} the exact moment today you wanted to rip their clothes off — and what you'd have done.
4|Describe a fantasy where you're both strangers who meet at a bar — filthiest ending you can think of.
4|Tell {other} what you want to see them do to themselves. They decide whether to show you.
4|Whisper the most shameless thing you'd let {other} do to you.
4|Dirty-talk duel: take turns saying one filthy line each. First to laugh or blush loses a piece of clothing.
4|Record a filthy voice note for {other} — they listen to it right now with headphones while you watch.
4|Describe yourself coming. In detail. To their face.
`],
	"tease-deny": ["deck", `
2|Kiss {other} everywhere except their lips for two minutes.
2|Trace one fingertip over {other}'s body for 60 seconds. They're not allowed to move.
2|Undress {other} as slowly as possible. Every piece takes at least 20 seconds.
2|Breathe on {other}'s neck and ears without touching them for one minute.
3|Run an ice cube along {other}'s body, then warm the same spot with your mouth.
3|Touch {other} over their underwear for two minutes. Nothing goes under.
3|Grind against {other} fully clothed for one song.
3|Blindfold {other}. Touch them in five places; they guess what you used.
3|Get {other} worked up for three minutes, then make them wait two before you continue.
4|Edge {other} with your hand: bring them right to the edge, then stop. Repeat three times.
4|Edge {other} with your mouth: as close as they can get, then stop for 30 seconds. Twice.
4|{other} isn't allowed to come until you say so. You decide when — make them ask.
4|Use a vibrator on {other} at the lowest setting for two minutes. Then turn it up one notch for one more.
4|Tie {other}'s hands. Tease for five minutes. They may only say "please" or "stop".
4|Touch yourself in front of {other} but don't let them touch you. Three minutes.
4|Ruin it: get {other} to the edge four times. On the fifth, they choose whether to finish.
4|Countdown: {other} may only come when you count down from ten — and you can restart any time.
4|Lick {other} slowly while they count out loud. Stop at random numbers.
4|Ride {other} and stop moving completely every time they get close.
4|Lie still for five minutes while {other} does anything on your yes list. If you move, the timer restarts.
4|Tease {other} with a toy through their underwear. They're not allowed to take them off.
4|Mutual edging: both of you touch yourselves, stopping on the edge. Last one to give in wins.
4|Spend three minutes on {other}'s nipples and inner thighs only.
4|Make {other} beg in a full sentence before you give them what they want.
4|Final card energy: whoever has been denied the most gets to finish however they like.
`],
	"power-play": ["deck", `
2|You're in charge: tell {other} where to sit and what to take off.
2|Command {other} to kiss you exactly the way you describe.
2|{other} must call you "Sir", "Ma'am" or a title of your choice for the rest of the game.
2|Order {other} to give you a massage. Critique their technique.
3|Tell {other} to strip for you, slowly. You don't lift a finger.
3|Make {other} kneel in front of you and wait for your next order.
3|{other} may only touch you where you allow — tell them, one spot at a time.
3|Blindfold {other}. Give them three orders in a row without explaining why.
3|Tell {other} to hold a position for two minutes while you look at them.
4|Order {other} to pleasure you with their mouth. You set the speed with your hand in their hair.
4|Tie {other}'s wrists. For the next five minutes, they belong to you.
4|Make {other} touch themselves for you. They stop the instant you say stop.
4|Spank {other} ten times. They count and thank you after each one.
4|Tell {other} they're not allowed to come tonight unless they earn it. Decide how.
4|Put {other} on their knees and make them ask for what they want — in detail.
4|Use {other} however you like for five minutes, within their yes list.
4|Make {other} hold a toy in place on themselves while you watch.
4|Order {other} to lick a spot of your choice until you tell them to stop.
4|Switch! {other} is now in charge. Make them pay for everything you just did.
4|Order {other} to describe what you'll do to them — then do something different.
4|Bend {other} over and make them wait. Touch when you feel like it.
4|Praise or degrade — {other} chooses which they want, you deliver it for one minute.
4|Pin {other} down. They can try to get free; you decide if they succeed.
4|Make {other} watch you touch yourself. They may not touch you or themselves.
4|Aftercare card: the one who led takes care of the other — water, blanket, cuddles, kind words.
`],
	"kink-menu": ["deck", `
4|Oral, giving
4|Oral, receiving
4|69
4|Face-sitting
4|Rimming
4|Fingers, anal play
4|Butt plug
4|Anal sex
4|Pegging / strap-on
4|Vibrator during sex
4|Wand on the highest setting
4|Remote-control toy in public (you two only know)
4|Cock ring
4|Nipple clamps
4|Blindfold
4|Hands tied with something soft
4|Full rope bondage (learn it first)
4|Light spanking
4|Hard spanking / paddle
4|Hair pulling
4|Scratching and biting
4|Dirty talk, lots of it
4|Name-calling (agreed words only)
4|Praise kink: "good girl / good boy / good one"
4|Being told what to do
4|Telling them what to do
4|Edging / orgasm denial
4|Multiple rounds in one night
4|Mutual masturbation, watching each other
4|Watching porn together
4|Making our own (private, delete-on-request)
4|Sexting and nudes (just us, never shared)
4|Sex in the shower
4|Sex somewhere new in the house
4|Morning sex
4|Quickies
4|Role-play: strangers at a bar
4|Role-play: massage that goes too far
4|Costumes or lingerie
4|Wax or ice play
4|Food play
4|Mirror sex
4|Lights fully on
4|Swallowing
4|Finishing on the body
4|Talking through a threesome fantasy (just talk)
4|Visiting a sex shop together
4|Shaving / grooming each other
4|Sensory deprivation (blindfold + headphones)
4|Aftercare cuddles and snacks
`],
	"never-filthy": ["deck", `
2|Never have I ever sent a nude.
2|Never have I ever had sex on a first date.
2|Never have I ever been walked in on.
2|Never have I ever had a sex dream about someone in this room.
2|Never have I ever faked an orgasm.
2|Never have I ever bought a sex toy.
2|Never have I ever watched porn with someone else.
2|Never have I ever had a one-night stand.
2|Never have I ever had sex in a car.
2|Never have I ever had sex outdoors.
3|Never have I ever had a threesome.
3|Never have I ever been tied up.
3|Never have I ever tied someone up.
3|Never have I ever had sex with a coworker.
3|Never have I ever made a sex tape.
3|Never have I ever tried anal.
3|Never have I ever had sex in a public bathroom.
3|Never have I ever joined the mile-high club.
3|Never have I ever used a sex toy on someone else.
3|Never have I ever had sex more than four times in one day.
3|Never have I ever been spanked in bed — and liked it.
3|Never have I ever gone to a sex shop with a partner.
3|Never have I ever had sex with an ex after breaking up.
3|Never have I ever role-played in bed.
3|Never have I ever been caught having sex.
3|Never have I ever had phone or video sex.
3|Never have I ever hooked up with someone whose name I didn't know.
3|Never have I ever slept with two people in the same week.
3|Never have I ever had sex at a party while it was still going.
3|Never have I ever given or received a lap dance that turned into more.
3|Never have I ever been to a strip club.
3|Never have I ever swallowed.
3|Never have I ever had sex in my parents' house.
3|Never have I ever used food in bed.
3|Never have I ever done it in a hotel and left the curtains open.
3|Never have I ever sent a dirty text to the wrong person.
3|Never have I ever had sex in the shower.
3|Never have I ever been dominated in bed.
3|Never have I ever been the dominant one.
3|Never have I ever had a friend with benefits.
3|Never have I ever kissed someone of the same sex.
3|Never have I ever had sex in a tent.
3|Never have I ever worn a costume in bed.
3|Never have I ever had an orgasm from oral alone.
3|Never have I ever masturbated somewhere I really shouldn't have.
3|Never have I ever left a hickey somewhere hidden.
3|Never have I ever been on a sex swing or seen one in person.
3|Never have I ever hooked up at a wedding.
3|Never have I ever had sex so loud the neighbours complained.
3|Never have I ever had a sex playlist.
`],
	"most-likely-filthy": ["deck", `
2|Who's most likely to have a secret OnlyFans?
2|Who's most likely to have sex on a first date?
2|Who's most likely to send a nude to the wrong person?
2|Who's most likely to own the biggest toy collection?
2|Who's most likely to have been caught in the act?
3|Who's most likely to have had a threesome?
3|Who's most likely to be the loudest in bed?
3|Who's most likely to be secretly kinky?
3|Who's most likely to be the dominant one?
3|Who's most likely to beg?
3|Who's most likely to have had sex in a plane bathroom?
3|Who's most likely to have a sex dungeon in ten years?
3|Who's most likely to go home with a stranger tonight?
3|Who's most likely to have the wildest search history?
3|Who's most likely to fake it?
3|Who's most likely to last the longest?
3|Who's most likely to have sex in a dressing room?
3|Who's most likely to have a friend with benefits right now?
3|Who's most likely to have slept with someone famous?
3|Who's most likely to be into role-play?
3|Who's most likely to have a sex tape out there somewhere?
3|Who's most likely to try anything once?
3|Who's most likely to have done it in their parents' bed?
3|Who's most likely to get handcuffed — and not by the police?
3|Who's most likely to have had the most partners?
3|Who's most likely to have a dirty-talk voice that ruins people?
3|Who's most likely to have broken a bed?
3|Who's most likely to hook up at this party?
3|Who's most likely to be a screamer?
3|Who's most likely to still be having the best sex at 80?
`],
	"wyr-filthy": ["choice", `
2|Always have to moan loudly || never be allowed to make a sound
2|Sex only in the morning || sex only at 3 a.m.
2|Your partner reads your search history || your partner reads your sexts with exes
2|Lights always on || lights always off
3|Be tied up || do the tying
3|Only oral for a year || no oral for a year
3|Sex where you might get caught || sex that's guaranteed private but a bit boring
3|Get spanked || do the spanking
3|One amazing hour-long session a month || a quick average one every day
3|Be caught by your neighbour || be caught by your boss on video call
3|Dirty talk constantly || total silence, eyes locked
3|Always be on top || always be on the bottom
3|Have a threesome with two strangers || watch your partner flirt all night
3|Sex in a car || sex in a tent
3|Only toys for a month || no toys ever
3|Your partner is too loud || your partner is too quiet
3|Be blindfolded the whole time || wear noise-cancelling headphones the whole time
3|Fulfil your partner's wildest fantasy || have them fulfil yours
3|Shower sex every day || bed sex once a week
3|Sex on a beach (sand everywhere) || sex in snow (cold everywhere)
3|Know every sexual thought your partner has || they know all of yours
3|Be the dominant one forever || be the submissive one forever
3|Edge for an hour || finish in 60 seconds
3|Get walked in on by your parents || walk in on your parents
3|Sext someone by accident in the family group chat || have your browser history read out at dinner
`]
};
// src/lib/games/content/decks.js
var HEATS = {
	1: "mild",
	2: "medium",
	3: "hot",
	4: "xxx"
};
function deck(lines, extra = {}) {
	return lines.trim().split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
		const parts = l.split("|");
		return {
			heat: HEATS[parts[0]] || "mild",
			text: parts.slice(1).join("|").trim(),
			...extra
		};
	});
}
function tod(lines) {
	return lines.trim().split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
		const [h, t, ...rest] = l.split("|");
		return {
			heat: HEATS[h] || "mild",
			type: t === "D" ? "dare" : "truth",
			text: rest.join("|").trim()
		};
	});
}
function choice(lines) {
	return lines.trim().split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
		const [h, ...rest] = l.split("|");
		const [a, b] = rest.join("|").split("||").map((s) => s.trim());
		return {
			heat: HEATS[h] || "mild",
			a,
			b
		};
	});
}
function levels(...groups) {
	return groups.flatMap((g, i) => deck(g, { level: i + 1 }));
}
var DECKS = {
	"never-ever": deck(`
1|Never have I ever fallen asleep in a movie theater.
1|Never have I ever sent a text to the wrong person.
1|Never have I ever pretended to know a song and mumbled the words.
1|Never have I ever stalked an ex on social media.
1|Never have I ever lied about my age.
1|Never have I ever eaten food off the floor.
1|Never have I ever cried at a commercial.
1|Never have I ever called a teacher "Mom" or "Dad".
1|Never have I ever been on TV or the radio.
1|Never have I ever broken a bone.
1|Never have I ever gotten lost in my own city.
1|Never have I ever re-gifted a present.
1|Never have I ever laughed so hard I snorted.
1|Never have I ever binge-watched an entire season in one day.
1|Never have I ever faked being sick to skip something.
1|Never have I ever forgotten someone's name right after they told me.
1|Never have I ever talked my way out of a ticket.
1|Never have I ever had a crush on a cartoon character.
1|Never have I ever sung karaoke in public.
1|Never have I ever walked into a glass door.
1|Never have I ever gone a whole day without my phone.
1|Never have I ever accidentally liked an old photo while scrolling.
1|Never have I ever been kicked out of a store, bar or club.
1|Never have I ever cut my own hair (badly).
1|Never have I ever pretended to be on the phone to avoid someone.
2|Never have I ever ghosted someone.
2|Never have I ever been on a blind date.
2|Never have I ever kissed someone in this room.
2|Never have I ever had a crush on a friend's partner.
2|Never have I ever drunk-texted an ex.
2|Never have I ever lied in this game already.
2|Never have I ever snooped through someone's phone.
2|Never have I ever been in a fight (an actual one).
2|Never have I ever used a fake name at a coffee shop or bar.
2|Never have I ever sent a screenshot of a chat to the wrong group.
2|Never have I ever been caught talking about someone behind their back.
2|Never have I ever dated two people at the same time.
2|Never have I ever had a one-day relationship.
2|Never have I ever cried to get out of trouble.
2|Never have I ever made out in a car.
2|Never have I ever had a crush on a coworker.
2|Never have I ever stolen something from a hotel.
2|Never have I ever woken up somewhere with no idea how I got there.
2|Never have I ever been on a dating app while in a relationship.
2|Never have I ever slid into someone's DMs and been left on read.
3|Never have I ever skinny-dipped.
3|Never have I ever had a friends-with-benefits situation.
3|Never have I ever kissed a stranger.
3|Never have I ever sent a spicy photo.
3|Never have I ever been walked in on at the worst moment.
3|Never have I ever had a crush on someone in this room.
3|Never have I ever hooked up at a wedding.
3|Never have I ever role-played in the bedroom.
3|Never have I ever kissed more than one person in one night.
3|Never have I ever left a party with someone I'd just met.
3|Never have I ever had a secret relationship.
3|Never have I ever fantasized about someone I shouldn't.
3|Never have I ever gotten a tattoo I regret.
3|Never have I ever done the walk of shame.
`),
	"most-likely": deck(`
1|Who is most likely to become famous?
1|Who is most likely to survive a zombie apocalypse?
1|Who is most likely to cry at a wedding?
1|Who is most likely to forget their own birthday?
1|Who is most likely to win the lottery and lose the ticket?
1|Who is most likely to adopt ten cats?
1|Who is most likely to get lost with GPS on?
1|Who is most likely to become a millionaire?
1|Who is most likely to laugh at the wrong moment?
1|Who is most likely to start a business?
1|Who is most likely to trip over nothing?
1|Who is most likely to talk their way into a VIP section?
1|Who is most likely to fall asleep at a party?
1|Who is most likely to become a reality TV star?
1|Who is most likely to eat something off the floor?
1|Who is most likely to move to another country on a whim?
1|Who is most likely to be late to their own wedding?
1|Who is most likely to befriend a stranger on a plane?
1|Who is most likely to win a hot-dog eating contest?
1|Who is most likely to argue with a referee?
2|Who is most likely to text their ex tonight?
2|Who is most likely to get arrested for something silly?
2|Who is most likely to have a secret social media account?
2|Who is most likely to ghost a date?
2|Who is most likely to marry someone they just met?
2|Who is most likely to start drama in a group chat?
2|Who is most likely to lie about where they are?
2|Who is most likely to fake an accent for a whole night?
2|Who is most likely to cry after two drinks?
2|Who is most likely to end up dancing on a table?
2|Who is most likely to lose their phone tonight?
2|Who is most likely to get a spontaneous tattoo?
2|Who is most likely to fall for a scam?
2|Who is most likely to sing karaoke uninvited?
2|Who is most likely to have the most embarrassing search history?
3|Who is most likely to have a secret crush in this room?
3|Who is most likely to kiss a stranger tonight?
3|Who is most likely to have the wildest dating story?
3|Who is most likely to slide into a celebrity's DMs?
3|Who is most likely to leave the party with someone new?
3|Who is most likely to have the biggest "body count" of bad dates?
3|Who is most likely to skinny-dip tonight?
3|Who is most likely to be the best kisser?
3|Who is most likely to get back with an ex?
3|Who is most likely to have a dating-app streak going right now?
`),
	"bottle": deck(`
1|{player} and {target}: staring contest. Loser takes the forfeit.
1|{target}, give {player} a sincere compliment.
1|{player}, do your best impression of {target}.
1|{target}, tell everyone your first impression of {player}.
1|{player} and {target}: rock-paper-scissors, best of three. Loser drinks.
1|{target}, swap one item of accessories with {player} for three rounds.
1|{player}, let {target} pick your next song.
1|{target}, tell {player} an embarrassing story you've never told.
1|{player} and {target}: thumb war. Winner hands out two sips.
1|{target}, describe {player} using only three emojis — show the group.
1|{player} and {target}: each name a country; the slower one drinks.
1|{target}, give {player} a new nickname for the rest of the night.
2|{player} and {target} must link arms for the next round.
2|{target}, reveal the most recent person you texted, then {player} guesses what it said.
2|{player}, tell {target} the most attractive thing about them.
2|{target}, let {player} post one tasteful story on your social media.
2|{player} and {target}: slow dance for 30 seconds.
2|{target}, whisper a secret to {player}. {player} decides whether it's "spicy enough" — if not, drink.
2|{player}, serenade {target} with one line of a love song.
2|{target}, read {player}'s palm and predict their love life.
2|{player} and {target}: hold hands until the next spin.
3|{player} and {target}: kiss on the cheek, or both drink.
3|{target}, sit on {player}'s lap for one round, or drink twice.
3|{player}, give {target} a 20-second shoulder massage.
3|{target}, tell {player} your type in three words.
3|{player} and {target}: seven seconds of eye contact, no laughing.
3|{target}, show {player} your most-used emoji and explain it.
3|{player} and {target}: kiss, or each take two sips. Your choice — no pressure.
3|{target}, rate {player}'s flirting skills out of 10 and explain.
`),
	"hot-seat": deck(`
1|What's your guilty-pleasure song?
1|What's the last lie you told?
1|Who here would you call to help hide a body?
1|What's your most useless talent?
1|What's the worst gift you've ever received?
1|What food could you eat every day forever?
1|Cats or dogs — and defend it in five seconds.
1|What's your most irrational fear?
1|What would your autobiography be called?
1|Which celebrity would you trade lives with?
1|What's the weirdest thing you've Googled?
1|What's your hidden talent?
1|Who in this room has the best style?
1|What's one thing you'd never do, even for a million dollars?
1|Morning person or night owl?
1|What's the most childish thing you still do?
1|Pick a superpower — go.
1|What's your worst habit?
1|What's the dumbest way you've hurt yourself?
1|Last thing you bought online?
2|Who here would you trust least with a secret?
2|What's the most embarrassing thing in your camera roll?
2|What's your biggest red flag?
2|Who was your first crush?
2|What's the pettiest thing you've ever done?
2|Have you ever been dumped by text?
2|What's a secret you've kept from your parents?
2|What's the worst date you've been on?
2|What's your most toxic trait?
2|Who here would you go on a road trip with?
3|Who in this room would you date?
3|What's your biggest turn-on?
3|What's the most daring thing you've done for love?
3|Kiss, marry, avoid: three people in this room.
3|What's your ideal first date that ends at your place?
3|Describe your last kiss in three words.
3|What's a fantasy you've never told anyone?
3|What's the boldest thing you've done on a dating app?
`),
	"roulette": deck(`
1|Waterfall! Everyone drinks until the spinner stops.
1|Social! Everyone takes a sip.
1|Make a rule that lasts until the next rule.
1|Pick a drinking buddy — when you drink, they drink.
1|Question master: anyone who answers your questions drinks.
1|Categories: name things in a category until someone fails.
1|Rhyme time: say a word, go around rhyming. First to fail drinks.
1|Guys drink.
1|Girls drink.
1|Everyone born in an odd month drinks.
1|Spinner drinks twice.
1|Give out three sips however you like.
1|Thumb master: put your thumb on the table any time; last to copy drinks.
1|Heaven: point to the sky! Last one drinks.
1|Floor is lava: lift your feet — last one drinks.
1|Never have I ever — three fingers, go around.
1|Story time: everyone adds one word to a story. Whoever breaks it drinks.
1|Accent round: speak in an accent until your next turn or drink.
1|Water break! Everyone drinks a glass of water. 💧
1|Shortest player drinks.
1|Person on your left drinks.
1|Person on your right drinks.
1|Truth: answer any question from the group or drink twice.
1|Mini dance-off: worst dancer (group vote) drinks.
`),
	"wyr-party": choice(`
1|Always have to sing instead of speak || always have to dance when you walk
1|Fight one horse-sized duck || a hundred duck-sized horses
1|Have free Wi-Fi everywhere || free coffee everywhere
1|Be able to talk to animals || speak every human language
1|Always be 10 minutes late || always be 20 minutes early
1|Lose your phone || lose your wallet
1|Live without music || live without movies
1|Be famous but broke || rich but unknown
1|Have a rewind button for your life || a pause button
1|Only eat pizza forever || never eat pizza again
1|Be the funniest person in the room || the smartest
1|Live in a treehouse || live on a houseboat
1|Know when you'll die || know how you'll die
1|Have hiccups forever || feel like you need to sneeze forever
1|Be invisible || be able to fly
1|Give up social media || give up streaming
1|Never get stuck in traffic again || never get a cold again
1|Have a personal chef || a personal driver
1|Explore space || explore the deep ocean
1|Have unlimited money || unlimited time
2|Read your partner's mind || have them read yours
2|Have your search history made public || your text messages made public
2|Accidentally like your ex's old photo || your boss's old photo
2|Date someone with no sense of humor || no sense of style
2|Have your parents see your dating profile || your camera roll
2|Go on a date with your celebrity crush in public || be friends with them in secret
2|Know every thought your ex had about you || never know anything again
3|Kiss someone in this room || drink three times
3|Have a wild one-night stand || a slow-burn romance
3|Only be able to flirt with words || only with eye contact
3|Have your love life narrated by a documentary voice || scored with dramatic music
`),
	"wyr-couples": choice(`
1|Cozy night in || night out on the town
1|Beach holiday || mountain cabin
1|Cook together || order in and watch a movie
1|Surprise trip || a carefully planned one
1|Breakfast in bed || dinner by candlelight
1|Slow dance in the kitchen || karaoke duet in public
1|Write each other love letters || make each other playlists
1|Road trip with no plan || resort with everything booked
1|A pet together || a plant together (start small)
1|Big wedding || tiny elopement
1|Live in the city || live in the countryside
1|Morning cuddles || late-night talks
1|Always win arguments || always know the right thing to say
1|Relive our first date || skip ahead to our 10th anniversary
1|Matching outfits for a day || matching tattoos (tiny ones)
1|Board game night || video game night
1|Learn a dance together || learn a language together
1|Celebrate every month-iversary || one huge yearly celebration
2|Be the big spoon || the little spoon
2|Partner who's always early || partner who's always spontaneous
2|Know everything about my past || start fresh with no stories
2|PDA everywhere || totally private couple
2|Read my texts out loud to me || let me read yours out loud
3|Kiss in the rain || kiss under the stars
3|Lingerie surprise || massage surprise
3|Lights on || lights off
3|Morning romance || midnight romance
3|Spontaneous moment || long, slow build-up
`),
	"this-or-that": choice(`
1|Coffee || tea
1|Sunrise || sunset
1|Books || movies
1|Summer || winter
1|Sweet || salty
1|Text || call
1|Cats || dogs
1|City || nature
1|Pizza || burgers
1|Netflix || YouTube
1|Early bird || night owl
1|Mountains || beach
1|Comedy || horror
1|Pancakes || waffles
1|Window seat || aisle seat
1|Board games || video games
1|Plan everything || go with the flow
1|Socks with sandals || no socks with sneakers
1|Chocolate || vanilla
1|Rain || sunshine
1|Introvert night || extrovert night
1|Spicy || mild
1|Paper books || e-books
1|Theme park || museum
1|Fries || onion rings
1|Hot shower || cold shower
1|Car trip || train trip
1|Superhero movies || romcoms
1|Dancing || singing
1|Phone call || voice note
`),
	"thirty-six": levels(`
1|If you could have dinner with anyone, living or dead, who would it be and why?
1|What does a perfect ordinary day look like for you?
1|When did you last sing to yourself, and what was it?
1|If you could keep one quality of a 90-year-old's mind or body for the rest of your life, which would you keep?
1|What's something you're secretly proud of that nobody asks about?
1|Name three things you think we have in common.
1|What are you most grateful for right now?
1|If you could change one thing about how you were raised, what would it be?
1|Tell your life story in four minutes, as fast as you can.
1|If you woke up tomorrow with one new skill, what would you choose?
1|What would you want to know about your future if a crystal ball could tell you?
1|Is there something you've dreamed of doing for a long time? Why haven't you yet?
`, `
2|What's the greatest accomplishment of your life so far?
2|What do you value most in a friendship?
2|What's your most treasured memory?
2|What's your most painful memory, if you're comfortable sharing?
2|If you knew you'd die in a year, what would you change about how you live?
2|What does friendship mean to you?
2|What roles do love and affection play in your life?
2|Take turns sharing something you consider a positive trait of the other person — five each.
2|How close is your family? Do you feel your childhood was happier than most?
2|How do you feel about your relationship with your parents?
2|What's something you used to believe strongly but changed your mind about?
2|When do you feel most like yourself?
`, `
2|Make three true "we" statements, like "We are both in this room feeling…"
2|Complete this: "I wish I had someone with whom I could share…"
2|If you were going to become close friends, what would they need to know about you?
2|Tell the other person what you like about them — be honest, say things you wouldn't usually.
2|Share an embarrassing moment in your life.
2|When did you last cry in front of someone? By yourself?
2|Tell the other person something you already like about them.
2|What, if anything, is too serious to be joked about?
2|If you disappeared tonight without talking to anyone, what would you regret not having said?
2|Your house catches fire. After loved ones and pets, what one item do you save?
2|Whose death in your family would you find most disturbing, and why?
2|Share a personal problem and ask how the other would handle it. Then ask how they think you feel about it.
`),
	"memory-lane": deck(`
1|What was your very first impression of me?
1|What do you remember about our first date (or first hangout)?
1|What's a moment you knew you really liked me?
1|What's our funniest memory together?
1|What's a trip or outing you'd love to relive?
1|What song reminds you of us, and why?
1|What's the best meal we've shared?
1|Which photo of us is your favorite?
1|What's a small thing I did that you still remember?
1|What's a time I made you proud?
1|What's the hardest thing we've gotten through together?
1|What's an inside joke only we understand?
1|What did you think of my friends or family the first time you met them?
1|When did you first say (or want to say) "I love you"?
1|What's a gift from me you treasure?
1|What's the most spontaneous thing we've done?
1|What's a time we laughed until we cried?
1|Which holiday or birthday together stands out most?
1|What's a habit of mine you found weird at first but love now?
1|What's a day with me you'd happily repeat forever?
`),
	"future-us": deck(`
1|Where do you see us in five years?
1|What's one trip we absolutely have to take together?
1|Describe our dream home — be specific.
1|What's a tradition you want us to start?
1|What's one skill you'd love us to learn together?
1|What does a perfect Sunday look like for us in ten years?
1|What's on your personal bucket list that I could help with?
1|If we won the lottery tomorrow, what's the first thing we'd do?
1|What's something you want us to get better at as a couple?
1|What kind of old couple do you think we'll be?
1|Where would we live if we could live anywhere for a year?
1|What would our ideal anniversary look like?
1|What's a goal you want me to hold you to this year?
1|If we wrote a book together, what would it be about?
1|What's a small daily ritual we should add?
1|What do you want our home to feel like when people visit?
1|Pets, plants, kids, or none of the above — what's the plan?
1|What's an adventure that scares you a little but you'd do with me?
1|What would you want our love story to be called?
1|What's one thing we should save up for together?
`),
	"compliments": deck(`
1|Compliment {other}'s smile — be specific.
1|Tell {other} what they do better than anyone you know.
1|Describe {other}'s best quality without using the words "nice" or "kind".
1|Tell {other} about a moment they impressed you.
1|Compliment {other}'s taste in something (music, food, style…).
1|Tell {other} what you'd miss most if they moved away.
1|Compliment {other}'s laugh.
1|Tell {other} something they taught you.
1|Describe {other} as if they were a superhero — what's their power?
1|Tell {other} what makes them a great friend or partner.
1|Name three words that describe {other} at their best.
1|Tell {other} what you noticed about them today.
1|Compliment {other} in the style of a sports commentator.
1|Compliment {other} like a dramatic movie trailer narrator.
1|Write {other} a two-line poem on the spot.
1|Tell {other} which of their habits secretly makes you happy.
1|Tell {other} the thing about them that's underrated.
1|Thank {other} for something you've never thanked them for.
`),
	"tod-couples": tod(`
1|T|What was the exact moment you knew you liked me?
1|T|What's one thing you've never told me but always wanted to?
1|T|What's my most annoying habit (be gentle)?
1|T|What's your favorite physical feature of mine?
1|T|What's the best gift I've given you?
1|T|If you could change one thing about our first date, what would it be?
1|T|What do you think I'm thinking right now?
1|T|What song makes you think of me?
1|T|What's the cheesiest thing you've done for love?
1|D|Give me your best pickup line, delivered with full confidence.
1|D|Do your best impression of me when I'm hungry.
1|D|Let me pick a song and slow dance with me to it.
1|D|Text a friend something nice about me right now.
1|D|Give me a 30-second foot or hand massage.
1|D|Draw a portrait of me in 60 seconds.
1|D|Tell me three reasons you like me in a terrible accent.
1|D|Recreate our first meeting, playing both roles.
2|T|What's your favorite memory of us being close?
2|T|What's one thing I do that makes you blush?
2|T|What's something you'd love to try together but haven't asked?
2|T|When do you find me most attractive?
2|T|Describe our perfect date night that doesn't end until morning.
2|D|Whisper something sweet in my ear.
2|D|Kiss me somewhere other than my lips.
2|D|Hold eye contact with me for 30 seconds without laughing.
2|D|Give me a slow neck and shoulder massage for one minute.
2|D|Show me how you'd flirt with me if we'd just met.
3|T|What's your favorite way for me to kiss you?
3|T|What's a fantasy you'd be willing to share tonight?
3|T|What outfit of mine drives you crazy?
3|T|What's the most memorable night we've had together?
3|D|Kiss me like it's the last scene of a movie.
3|D|Take off one item of clothing (or mine — your choice).
3|D|Give me a sensual compliment, slowly.
3|D|Blindfold me and kiss me three times — I guess where.
`),
	"spark": deck(`
1|Hold hands and tell each other your favorite thing about today.
1|Share your favorite memory of the two of you being close.
1|Give a 60-second scalp massage.
1|Slow dance to one song, no talking.
1|Describe the first time you found your partner attractive.
1|Trade three compliments each — only about the other's mind.
1|Kiss your partner's hand like you're in a period drama.
1|Whisper what you're looking forward to later.
1|Gaze into each other's eyes for one minute.
1|Name one thing your partner did recently that made you feel loved.
2|Give a slow shoulder massage for two minutes.
2|Kiss your partner's neck — slowly.
2|Tell your partner exactly how you'd like to be kissed, then demonstrate.
2|Trace a word on your partner's back; they have to guess it.
2|Feed your partner something sweet without using your hands.
2|Describe your partner's most attractive feature in loving detail.
2|Choose a song and give your partner a private dance.
2|Kiss for 30 seconds without using your hands.
2|Tell your partner the moment today you most wanted to kiss them.
2|Blindfold your partner and kiss three places — they guess where.
2|Share a romantic fantasy setting: where would you whisk them away?
2|Undress one layer — your partner chooses which.
3|Give a full back massage with oil or lotion.
3|Tell your partner something you want them to do to you tonight.
3|Kiss from wrist to shoulder, as slowly as you can.
3|Take turns removing one item of the other's clothing.
3|Describe your ideal night together, start to finish.
3|Use only your lips to show where you want to be touched.
3|Choose a "yes" from your desire list and explore it for five minutes.
3|Spend two minutes kissing anywhere except the lips.
3|Lie together and take turns saying what you love about each other's body.
3|Recreate your most memorable night together — as much as you dare.
3|Partner's choice: lead the next five minutes however they want (within your limits).
3|Turn the lights down and let your partner set the pace for the next ten minutes.
`),
	"sensual-tod": tod(`
1|T|What's the most romantic thing someone has ever done for you?
1|T|What first attracted you to me?
1|T|Where's your favorite place to be kissed?
1|D|Give me a slow, gentle forehead kiss and say something sweet.
1|D|Hold me for one full minute without saying a word.
2|T|What's a place you've always wanted to be intimate?
2|T|What's your favorite thing I wear?
2|T|What do I do that makes you weak in the knees?
2|T|What's one thing you'd like more of in our love life?
2|D|Kiss my neck for 20 seconds.
2|D|Give me a lingering kiss and stop just when it gets good.
2|D|Remove an item of clothing of your choice.
2|D|Run your fingers through my hair for one minute.
2|D|Whisper what you want to do later tonight.
3|T|What's your wildest fantasy you'd actually want to try with me?
3|T|What's the hottest moment we've shared?
3|T|What's your biggest turn-on that I might not know about?
3|T|Describe in detail how you'd seduce me right now.
3|D|Undress me one item at a time, slowly.
3|D|Give me a two-minute massage anywhere I choose.
3|D|Kiss me everywhere except the lips for one minute.
3|D|Let me blindfold you for the next two dares.
3|D|Show me your favorite way to be touched.
3|D|Take the lead for the next five minutes — within our limits.
`),
	"wheel-pleasure": deck(`
1|Slow kiss
1|Shoulder massage
1|Compliment shower
1|Slow dance
2|Neck kisses
2|Blindfold round
2|Feather-light touches
2|Undress one layer
2|Partner's choice
2|Ice cube tease
3|Full-body massage
3|Lead for 5 minutes
3|Kiss somewhere new
3|Recreate a favorite night
3|Whisper your wish
3|Lights off, hands only
`),
	"get-to-know": deck(`
1|What's your go-to karaoke song?
1|What's the best advice you've ever received?
1|If you could live in any fictional world, which one?
1|What's a hobby you'd love to pick up?
1|What's the most interesting place you've visited?
1|What's your hidden talent?
1|What was your first job?
1|What's your comfort movie?
1|What's a food you hated as a kid but love now?
1|What would your dream job be if money didn't matter?
1|What's the best concert or show you've seen?
1|Who's someone you look up to?
1|What's your favorite way to spend a rainy day?
1|What's the most useful thing you own?
1|What's on your bucket list for this year?
1|What's a smell that brings back memories?
1|What's the best book you've read recently?
1|What did you want to be when you grew up?
1|What's your most-used app?
1|What's a small thing that makes your day better?
1|Do you have any pets — or a dream pet?
1|Mountains or beaches, and why?
1|What's your favorite holiday tradition?
1|What's the last thing that made you laugh out loud?
1|What's a skill you're proud of?
1|What's your guilty-pleasure TV show?
1|If you could master one instrument instantly, which?
1|What's your favorite season and why?
1|What's the best meal you've ever had?
1|What would your perfect weekend look like?
`),
	"deep-talk": deck(`
1|What's something you believe that most people disagree with?
1|What does a meaningful life look like to you?
1|When do you feel most at peace?
1|What's a fear you've overcome?
1|What's a lesson you learned the hard way?
1|What would you do if you knew you couldn't fail?
1|How do you want to be remembered?
1|What's the kindest thing a stranger has done for you?
1|What do you think happens after we die?
1|What's a belief you held as a kid that you've let go of?
1|Is it better to be loved or respected?
1|What does home mean to you?
1|What's something you're still trying to forgive?
1|What's a risk you're glad you took?
1|What's the most important quality in a friend?
1|If you could talk to your younger self, what would you say?
1|What's something you're working on about yourself?
1|What does success mean to you — honestly?
1|What makes you feel truly understood?
1|What's a question you wish people asked you more?
1|If you could solve one world problem, which would it be?
1|What's a moment that changed the direction of your life?
1|What would you sacrifice for your dream?
1|What part of your daily routine would you never give up?
1|Who has shaped you the most, and how?
1|What's a compliment you've never forgotten?
1|What do you need more of in your life right now?
1|What scares you about the future? What excites you?
`),
	"superlatives": deck(`
1|🏆 Best dressed tonight
1|🏆 Funniest person here
1|🏆 Most likely to plan the next get-together
1|🏆 Best dance moves
1|🏆 Most competitive
1|🏆 Best storyteller
1|🏆 Biggest heart
1|🏆 Most likely to become famous
1|🏆 Best laugh
1|🏆 Biggest foodie
1|🏆 Most chaotic energy
1|🏆 Best listener
1|🏆 Most likely to survive the wild
1|🏆 Biggest night owl
1|🏆 Best hugger
1|🏆 Most likely to win this game
1|🏆 Best playlist
1|🏆 Most adventurous
1|🏆 Most likely to show up with snacks
1|🏆 MVP of the night
`),
	"checkin-prompts": deck(`
1|What's one thing that went well for us this month?
1|When did you feel most appreciated recently?
1|Is there anything you need more of from me?
1|Is there something small that's been bothering you?
1|What's a goal for the next month — for you, and for us?
1|How are you really doing — on a scale of 1 to 10?
1|What's one thing we could do to make our week easier?
1|What should we celebrate?
`),
	"holiday-christmas": deck(`
1|What's your favorite holiday movie and why?
1|What's the best gift you've ever given?
1|What's your family's weirdest holiday tradition?
1|Sing the first line of a holiday song — others guess it.
1|Describe your ideal holiday dinner plate.
1|What did you believe about Santa the longest?
1|What's the worst holiday sweater you've owned?
1|If you were an elf, what would your job be?
1|Real tree or artificial? Defend your choice.
1|What's a holiday memory that always makes you smile?
1|Do your best reindeer impression.
1|Which holiday treat could you eat a whole plate of?
1|Name three things on your wish list this year.
1|Who is the hardest person to shop for here?
1|Build a snowman with words: describe yours.
`),
	"holiday-halloween": deck(`
1|What's the scariest movie you've ever watched?
1|What's the best costume you've ever worn?
1|Tell a two-sentence horror story.
1|Which monster would you be and why?
1|What candy do you always trade away?
1|What's your biggest real-life fear?
1|Do your best spooky laugh.
1|Would you spend a night in a haunted house for $1,000?
1|What's the weirdest thing you've seen on Halloween?
1|Pick a group costume for everyone here.
1|Describe a ghost that would haunt you specifically.
1|What's your zombie-apocalypse weapon of choice?
`),
	"holiday-thanksgiving": deck(`
1|What are three things you're thankful for this year?
1|What's your favorite dish at the feast?
1|Who in your life deserves a thank-you you haven't given?
1|What's a family story that gets retold every year?
1|Stuffing or mashed potatoes — choose one forever.
1|What's a small thing you're grateful for today?
1|What's the funniest holiday mishap you remember?
1|Share a memory of someone you wish was here.
1|What's a skill someone at this table taught you?
1|If you could invite anyone to dinner, who would it be?
`),
	"holiday-eid": deck(`
1|What's your favorite Eid food or sweet?
1|What's a favorite Eid memory from childhood?
1|What's the best Eidi (gift) you ever received?
1|Who makes the best dish in the family, and what is it?
1|What's one good deed you'd like to do this year?
1|Describe your perfect Eid morning.
1|What's a tradition you want to pass on?
1|What are you most grateful for this year?
1|What's the funniest thing that's happened at a family gathering?
1|Who would you love to celebrate with this year?
`),
	"holiday-newyear": deck(`
1|What's your biggest win this year?
1|What's one thing you want to leave behind this year?
1|What's your resolution — and how likely are you to keep it (1–10)?
1|What's the best thing you ate this year?
1|What's a lesson this year taught you?
1|Predict one thing that will happen to the person on your left next year.
1|What's a new skill you want to learn?
1|What song defined your year?
1|Where do you want to be by next New Year's?
1|Who made your year better? Tell them.
1|What's a risk you want to take next year?
1|Describe this year in three words.
`),
	"holiday-birthday": deck(`
1|Share your favorite memory with the birthday person.
1|What's one wish you have for the birthday person this year?
1|Describe the birthday person in three words.
1|What's the best birthday you've ever had?
1|Predict the birthday person's year in one sentence.
1|What would the birthday person's superhero name be?
1|Sing happy birthday in a different style (opera, rap, country…).
1|What's a gift you'd give the birthday person if money were no object?
1|Tell the story of how you met the birthday person.
1|What's something the birthday person taught you?
`),
	"holiday-valentine": deck(`
1|What's the most romantic movie of all time?
1|What's the best date you've ever been on?
1|What's your love language?
1|What's the cheesiest pickup line you know?
1|Describe your ideal Valentine's Day.
1|What's a small gesture that means a lot to you?
1|What's the most romantic thing you've ever done?
1|Who was your first crush?
1|Write a two-line love poem for someone here (friendly counts!).
1|What's a love song you secretly adore?
`),
	"date-ideas": deck(`
1|Picnic in the park
1|Cook a new cuisine together
1|Stargazing with blankets
1|Museum or gallery hop
1|Board-game café
1|Sunrise hike
1|Karaoke night
1|Dessert crawl
1|Pottery or painting class
1|Movie marathon fort
1|Thrift-store challenge: buy each other outfits
1|Bike ride to somewhere new
1|Bowling or mini golf
1|Farmers market + cook what you buy
1|Arcade night
1|Bookstore date: pick a book for each other
1|Dance class
1|Beach or lake day
1|Escape room
1|Wine or tea tasting
1|Volunteer together for a morning
1|Recreate your first date
1|Night drive with a curated playlist
1|Spa night at home
1|Sunset rooftop drinks
1|Comedy show
1|Learn a TikTok dance together
1|Photo walk: shoot each other's portraits
1|Camping in the backyard or living room
1|Cook-off: same ingredients, two dishes
`),
	"date-budget": deck(`
1|💸 Free
1|💵 Under $20
1|💵 Under $50
1|💰 Splurge
1|🎁 One person pays, the other plans
`),
	"date-twist": deck(`
1|Phones off the whole time
1|Dress up fancier than necessary
1|Only speak in questions for 10 minutes
1|Each pick one surprise stop
1|Take one photo every hour
1|Swap who usually plans
1|Bring a small handwritten note
1|Try a food you've never had
1|Matching outfit colors
1|End with a slow dance at home
`),
	"travel-where": deck(`
1|A town within an hour you've never visited
1|The nearest national or state park
1|A city in a neighboring country
1|An island
1|A mountain village
1|A coastal road trip
1|A capital city on another continent
1|A destination picked by spinning a globe
1|A place famous for its food
1|Somewhere with northern lights or dark skies
1|A friend's hometown
1|A place from your favorite movie
`),
	"travel-when": deck(`
1|Today
1|This weekend
1|Next month
1|Next long weekend
1|For your birthday
1|Within a year
`),
	"travel-how": deck(`
1|By train
1|Road trip
1|Cheapest flight available
1|By bike (if close enough)
1|Bus + walking only
1|Whatever's fastest
`),
	"travel-quest": deck(`
1|Eat the most local dish you can find
1|Talk to a local and get their top tip
1|Find the best view in town
1|Send a postcard to yourself
1|Learn five words of the local language
1|Visit a market
1|Take a photo with a stranger's dog (with permission!)
1|Find a hidden spot not in the guidebooks
1|Try a local festival or event
1|Watch a sunrise or sunset
`),
	"sip-spill": tod(`
1|T|What's the most embarrassing thing in your camera roll right now?
1|T|Who in this room would you call to help hide a body?
1|T|What's the worst date you've ever been on?
1|T|What's a lie you told this week?
1|T|Who was your first celebrity crush?
1|T|What's the pettiest thing you've ever done?
1|T|What's the most money you've wasted on one night out?
1|T|Which ex would you text if you had to text one right now?
1|D|Show the last photo you took. No skipping.
1|D|Let the group read your last three texts out loud (or drink twice).
1|D|Do your best impression of someone in the room until someone guesses who.
1|D|Speak only in questions until your next turn.
2|T|What's the boldest thing you've done to get someone's attention?
2|T|Have you ever had a crush on a friend's partner?
2|T|What's your most-used emoji, and what does it really mean?
2|T|What's the worst thing you've said about someone here behind their back?
2|T|What's the wildest place you've woken up after a night out?
2|T|Rate everyone in this room's dating-app profile out of 10, out loud.
2|T|What's your biggest red flag?
2|T|What's something you've done that you'd never tell your parents?
2|T|Who here would you most like to swap lives with for a week, and why?
2|D|Text "I have something to tell you…" to the third person in your contacts. Explain later.
2|D|Let the player on your left post anything (kind!) to your story.
2|D|Call someone and sing them happy birthday. It doesn't have to be their birthday.
2|D|Show your screen time for today.
2|D|Let the group go through your search history for 10 seconds.
3|T|What's the most scandalous thing you've done at a party?
3|T|Have you ever been caught somewhere you shouldn't have been?
3|T|What's your body count of terrible decisions this year? Name the top three.
3|T|What's the most awkward hook-up story you're willing to tell?
3|T|Who in this room do you think is the best kisser? (Guessing is fine.)
3|T|What's the spiciest message you've ever sent to the wrong person?
3|T|What's something you've done on a night out that nobody here knows about?
3|D|Let the group write your next dating-app bio. Read it out loud.
3|D|Give a 30-second "seduction" speech to an inanimate object.
3|D|Swap one item of clothing with the player on your right until your next turn.
`),
	"never-after-dark": deck(`
1|Never have I ever been kicked out of a bar or club.
1|Never have I ever lied to get into somewhere.
1|Never have I ever pretended to be sick to skip a date.
1|Never have I ever ghosted someone.
1|Never have I ever drunk-texted an ex.
1|Never have I ever forgotten someone's name halfway through a date.
1|Never have I ever gone home with a different phone number than I arrived with.
1|Never have I ever cried in a club bathroom.
1|Never have I ever woken up with no idea how I got home.
1|Never have I ever lied about my job to impress someone.
1|Never have I ever been on two dates in one day.
1|Never have I ever used a fake name at a bar.
2|Never have I ever kissed someone in this room.
2|Never have I ever had a crush on a friend's sibling.
2|Never have I ever slid into someone's DMs at 3am.
2|Never have I ever been caught checking someone out.
2|Never have I ever dated two people at once.
2|Never have I ever stalked a date's ex online before meeting them.
2|Never have I ever had a holiday romance.
2|Never have I ever sent a risky photo.
2|Never have I ever kissed a stranger at midnight on New Year's.
2|Never have I ever been walked in on.
2|Never have I ever had a friends-with-benefits situation.
2|Never have I ever gone skinny-dipping.
3|Never have I ever hooked up with someone whose name I didn't know.
3|Never have I ever hooked up at a wedding.
3|Never have I ever had a one-night stand.
3|Never have I ever joined the mile-high club.
3|Never have I ever been caught in the act.
3|Never have I ever hooked up with an ex's friend.
3|Never have I ever kissed more than one person in a night.
3|Never have I ever done something on a dare that I still regret.
3|Never have I ever had a crush on someone in this room right now.
3|Never have I ever role-played.
`),
	"receipts": deck(`
1|Who in this room is most likely to text their ex tonight?
1|Who is most likely to get us kicked out of somewhere?
1|Who is most likely to fall asleep at the party?
1|Who is most likely to start a fight with a bouncer?
1|Who is most likely to lose their phone tonight?
1|Who is most likely to end up on the news?
1|Who has the worst taste in partners?
1|Who is most likely to cry at a club?
1|Who is most likely to get married first?
1|Who is most likely to go home with a stranger's number?
1|Who would survive the longest in a horror movie?
1|Who is most likely to be secretly famous online?
2|Who here has the most chaotic dating history?
2|Who is the biggest flirt in this room?
2|Who is most likely to have a secret dating-app profile right now?
2|Who would be the worst person to be stuck on a desert island with?
2|Who is most likely to date someone 15 years older?
2|Who is most likely to fall for a scam on a dating app?
2|Who is most likely to marry for money?
2|Who is the worst at keeping secrets?
2|Who is most likely to send a screenshot of this conversation?
2|Who would be the first to cheat at a board game?
3|Who here gives off the most "had a wild phase" energy?
3|Who is most likely to hook up with someone at this party?
3|Who is most likely to have a secret spicy side hustle?
3|Who is most likely to sleep with their boss?
3|Who has the most bodies… of exes still in their DMs?
3|Who is most likely to get walked in on?
3|Who is the best kisser in this room (by reputation)?
3|Who is most likely to have a "situationship" right now?
`),
	"poison": choice(`
1|Only drink shots for the rest of the night || only drink warm beer
1|Read your last 10 texts out loud || let the group scroll your photos for 30 seconds
1|Have your exes all at your wedding || have none of your friends there
1|Always say what you're thinking || never speak again at parties
1|Be the drunkest person at every party || the only sober one
1|Date someone with no sense of humour || someone who never stops joking
1|Get caught singing in the shower || get caught talking to yourself in the mirror
1|Have a hangover every Sunday || never be able to drink again
1|Lose your phone on a night out || lose your keys
1|Go on a date with your boss || with your ex's best friend
2|Have your browser history made public || your texts with your best friend
2|Kiss a stranger at midnight || kiss nobody for a year
2|Only date people your parents choose || only date people your friends choose
2|Your partner reads your DMs || your partner reads your search history
2|Have a famous ex || be someone's famous ex
2|Always have bad breath on dates || always have awkward silences
2|Get back with your worst ex || stay single for five years
2|Go to a party in your pyjamas || go to a wedding in a swimsuit
3|Have your last hook-up rate you publicly || have to rate them publicly
3|Accidentally send a spicy text to your mum || to your work group chat
3|Get walked in on by your parents || walk in on your parents
3|Only hook up with exes || never hook up with an ex's friend
3|Date someone amazing who's a terrible kisser || someone average who's an incredible kisser
3|Share a bed with your boss || share a bathroom with your ex for a month
`),
	"crowd-control": deck(`
1|Everyone wearing black drinks.
1|Everyone with a birthday this month or next gives out two sips.
1|The last person to arrive drinks twice.
1|Everyone single drinks. Everyone taken, toast them.
1|Everyone who's been to another country this year drinks.
1|Anyone with a tattoo drinks — one sip per tattoo (max three).
1|Everyone holding their phone right now drinks.
1|The tallest and shortest players cheers and drink.
1|Everyone who's sent a voice note today drinks.
1|Water round! Everyone has a glass of water. 💧
1|Everyone points at the person most likely to be hungover tomorrow. Most-pointed drinks.
1|Everyone whose name has an "a" in it drinks.
1|Thumb war tournament: losers drink.
1|Everyone who's used a dating app this month drinks.
1|Group cheers! Everyone drinks — then high-five the person on your left.
1|Everyone who has an ex at this party drinks twice. No hiding.
1|Rule time: the newest person here makes a rule for the rest of the night.
1|Silence round: the first person to speak drinks.
1|Everyone with a dead phone battery under 20% drinks.
1|The loudest person in the room (group decides) drinks.
2|Everyone who's kissed someone in this room drinks.
2|Everyone who has ghosted someone this year drinks.
2|Everyone who's ever lied about their age drinks.
2|Everyone who has a crush on someone here drinks. Don't look around.
2|Anyone who's had a situationship this year drinks.
2|Everyone who's been kicked out of a bar drinks twice.
2|Everyone who's sent a "u up?" text drinks.
2|Pair up! Partners have to link arms and drink together.
3|Everyone who's had a one-night stand drinks.
3|Everyone who's hooked up at a party like this drinks.
3|Everyone who's been caught in the act drinks twice.
3|Everyone who's been with someone in this room drinks. Mystery stays a mystery.
`),
	"last-call": deck(`
1|Take a sip. Easy.
1|Take two sips.
1|Give out three sips.
1|Everyone drinks!
1|Water break — you and the person on your left drink water. 💧
1|Pick a drinking buddy until your next spin.
1|Make a rule. Break it and drink.
1|Freebie! Nothing happens.
1|Person on your right drinks.
1|Finish your drink (or take three sips).
1|Categories: you pick, first to fail drinks.
1|Lightning round: everyone races to touch their nose. Last one drinks.
1|Spin again — double whatever comes up.
1|Swap drinks with someone for one sip.
1|Toast someone in the room. You both drink.
1|Skip the next spin's penalty — save it for later.
`),
	"hot-seat-dark": deck(`
1|First impression of the person to your left?
1|Last thing you lied about?
1|Who here would you trust with your phone unlocked?
1|Biggest turn-off on a first date?
1|Most embarrassing thing you've done for a crush?
1|What do people get wrong about you?
1|Worst pickup line you've actually used?
1|Your type, in three words?
1|Text you'd die if anyone here saw?
1|Weirdest thing you find attractive?
2|Who in this room would you go on a date with?
2|Most awkward kiss of your life?
2|Biggest dating-app ick?
2|Something you've done on a night out you'd never do sober?
2|What's your guilty-pleasure celebrity crush?
2|Would you date someone here's ex?
2|Worst breakup — who ended it?
2|What's your love language when you're drunk?
2|Who here do you think has the wildest past?
2|Longest you've ever gone without texting back on purpose?
3|Craziest place you've hooked up?
3|Biggest secret you've kept from a partner?
3|Most daring thing you've done in bed (keep it PG-13)?
3|Have you ever had a crush on someone at this party?
3|Something you want to try but haven't told anyone?
3|What's your most regrettable night-out story?
`),
	"dare-devil": deck(`
1|Do your best catwalk across the room.
1|Let the group pick a new ringtone for you for the rest of the night.
1|Talk in a news-reader voice until your next turn.
1|Do 10 squats while saying the alphabet backwards.
1|Let someone draw a tiny moustache on you (washable!).
1|Sing the chorus of the last song you listened to.
1|Hold a plank until someone else's turn ends.
1|Give a dramatic toast to the person on your left.
1|Call a friend and tell them you've joined a cult. Hang up after 10 seconds.
1|Let the group choose your profile picture for 24 hours.
1|Do your best impression of a celebrity until someone guesses.
1|Swap seats with the person furthest from you and copy their posture.
2|Serenade someone in the room with a love song of the group's choice.
2|Let the player on your right send a text from your phone (they choose who, you approve it).
2|Do a slow-motion sexy dance for 15 seconds.
2|Recreate your best dating-app photo pose right now.
2|Give someone in the room a 20-second pep talk about their love life.
2|Read the last message you sent to your crush out loud.
2|Let the group give you a new nickname — everyone must use it for the night.
2|Do a dramatic breakup scene with a pillow.
2|Whisper something flirty to the person on your left (they decide if it worked).
3|Give the room your best lap-dance… to a chair.
3|Let the group write and send a flirty message to your last match (you can veto once).
3|Act out your ideal first date with the player of the group's choice.
3|Kiss the hand of the player on your left like royalty.
3|Swap one item of clothing with someone until the end of the round.
`)
};
var keyText = (s) => String(s).toLowerCase().replace(/[\s\p{P}]+/gu, " ").trim();
var cardKey = (c) => {
	var _c$type;
	return c.a != null ? [c.a, c.b].map(keyText).sort().join("||") : `${(_c$type = c.type) !== null && _c$type !== void 0 ? _c$type : ""}|${keyText(c.text)}`;
};
for (const [key, [kind, text]] of Object.entries(XXX_NEW)) DECKS[key] = {
	deck,
	tod,
	choice
}[kind](text);
for (const [key, text] of [...Object.entries(MORE_DECKS), ...Object.entries(XXX_MORE)]) {
	const list = DECKS[key];
	if (!list) continue;
	const parse = list.some((c) => c.a != null) ? choice : list.some((c) => c.type) ? tod : deck;
	const have = new Set(list.map(cardKey));
	for (const c of parse(text)) if (!have.has(cardKey(c))) have.add(cardKey(c)), list.push(c);
}
Object.keys(DECKS);
// src/lib/games/content/party-more.js
var MORE_PARTY = {
	FACTS: `
A group of crows is called a ____.|murder
A group of owls is called a ____.|parliament
Botanically, bananas are ____.|berries
Wombat poop is shaped like ____.|cubes
The Eiffel Tower grows about 15 cm taller in ____.|summer
Octopuses have ____ blood.|blue
Sea otters hold ____ while they sleep so they don't drift apart.|hands
The dot over a lowercase "i" is called a ____.|tittle
A ____'s fingerprints are so like ours they could confuse a crime scene.|koala
A day on Venus is longer than its ____.|year
Honeybees can learn to recognize human ____.|faces
The inventor of the Pringles can had his ashes buried in a ____.|Pringles can
The national animal of Scotland is the ____.|unicorn
Butterflies taste with their ____.|feet
A shrimp's heart is in its ____.|head
In the 1830s, ketchup was sold as ____.|medicine
The longest common English word without a, e, i, o or u is ____.|rhythms
Cleopatra lived closer in time to the Moon landing than to the building of the Great ____.|Pyramid
There are more possible games of ____ than atoms in the observable universe.|chess
Sloths can hold their breath longer than ____.|dolphins
`,
	HOT_TAKES: `
Socks with sandals are a perfectly good look.
Ketchup on eggs is acceptable.
Tea is better than coffee.
Movies are better at home than in a theater.
Cold pizza is better than hot pizza.
Dogs are better than cats.
The book is always better than the movie.
Summer is the worst season.
Texting is better than calling.
Showing up early to a party is rude.
Mint chocolate chip is the best ice cream flavor.
Group projects should be banned.
Working from home beats working in an office.
Breakfast is the most overrated meal.
Sequels are often better than the original.
Water is the best drink there is.
You should always tip, whatever the service.
Christmas music in November is fine.
Reality TV is quality entertainment.
Bananas are the worst fruit.
Sleeping in is a waste of a day.
Board games are better than video games.
Paper books beat e-readers.
White chocolate isn't real chocolate.
Fireworks are overrated.
Phones should live on silent mode.
Musicals are better than regular movies.
The bill should be split evenly no matter who ordered what.
Brunch is just an expensive breakfast.
Spicy food beats sweet food.
Theme parks are overrated.
Voice notes are better than texts.
Camping is actually fun.
Mondays aren't that bad.
The beach is overrated.
Showering at night beats showering in the morning.
Online shopping beats going to the shops.
Superhero movies are all the same.
Jollof rice is the best rice dish in the world.
Early risers are more productive.
`,
	HOWWELL: `
What's my go-to comfort food?|Pizza|Ice cream|Fries|Chocolate
How do I take my coffee?|Black|With milk|Extra sweet|I don't drink coffee
What's my ideal Friday night?|Going out|Movie at home|Dinner with friends|Early night
Which superpower would I pick?|Flying|Invisibility|Mind reading|Teleportation
What's my favorite season?|Spring|Summer|Autumn|Winter
Which pet would I choose?|Dog|Cat|Fish|No pet, thanks
What's my dream job?|Running my own business|Artist|Professional traveler|Doctor
How do I deal with stress?|Talk it out|Sleep it off|Work out|Snack
What's my favorite kind of movie?|Comedy|Action|Horror|Romance
What would I rather do on vacation?|Relax on a beach|Explore a city|Hike|Party
What's my worst habit?|Running late|Always on my phone|Procrastinating|Late-night snacking
What would I order to drink?|Soda|Cocktail|Water|Juice
What's my love language?|Words of affirmation|Quality time|Gifts|Physical touch
How much sleep do I usually get?|Less than 6 hours|6–7 hours|7–8 hours|More than 8 hours
Which app do I use most?|Instagram|TikTok|X / Twitter|WhatsApp
What would I spend a surprise $1,000 on?|Travel|Clothes|Savings|Food
Which chore do I hate most?|Dishes|Laundry|Vacuuming|Taking out the trash
What's my karaoke style?|Power ballad|Rap|Group song|Hiding from the mic
Which time of day do I love most?|Sunrise|Sunset|Midnight|Midday
What's my usual breakfast?|Eggs|Cereal|Toast|I skip breakfast
How do I usually text?|Lots of emojis|One-word replies|Voice notes|Long paragraphs
What scares me most?|Spiders|Heights|Public speaking|Deep water
What kind of player am I at game night?|The competitor|The rule checker|The joker|The sore loser
What's my favorite cuisine?|Italian|Mexican|Asian|African
What do I do on a rainy day?|Read|Binge a show|Nap|Go out anyway
Which date would I pick?|Fancy dinner|Picnic|Movie night|Something adventurous
How tidy is my room right now?|Spotless|Mostly fine|Organized chaos|Disaster zone
Where would I most like to travel next?|Japan|Italy|The Caribbean|Somewhere in Africa
What are my mornings like?|Up and at it|Snooze five times|Coffee first|Scroll in bed
What's my most-used emoji?|😂|❤️|🙄|🔥
`,
	DEBATES: `
Is water wet?|Water is wet|Water is not wet
Pineapple on pizza: yes or no?|Yes, it's delicious|No, it's a crime
Is early the new on time?|Early is on time|On time is on time
Cats or dogs: which make better pets?|Team cat|Team dog
Does a straw have one hole or two?|One hole|Two holes
Is it better to shower in the morning or at night?|Morning shower|Night shower
Should toilet paper hang over or under?|Over|Under
Is it okay to wear pajamas in public?|Totally fine|Never acceptable
Are aliens out there?|They're out there|We're alone
Is it better to rent or to buy a home?|Rent|Buy
Are esports real sports?|Esports are sports|Not a real sport
Should kids have phones before age 13?|Yes|No
Is a Pop-Tart a ravioli?|It's a ravioli|It's a pastry
City life or country life?|City life|Country life
Should every meal end with dessert?|Always dessert|Dessert is for special days
Would you rather explore space or the deep ocean?|Space|The deep ocean
Is replying instantly to texts a good thing?|Fast replies are respectful|Keep them waiting
Is breakfast the most important meal of the day?|Most important meal|Totally overrated
Should you split the bill on a first date?|Split it|Whoever asked pays
Is Die Hard a Christmas movie?|It's a Christmas movie|It's just an action movie
Are New Year's resolutions worth making?|Worth it|Pointless
`,
	PARANOIA: `
mild|Who here is most likely to become a millionaire?
mild|Who here would be the worst roommate?
mild|Who here sings the loudest in the shower?
mild|Who here would win a trivia contest?
mild|Who here takes the longest to get ready?
mild|Who here would last longest without their phone?
mild|Who here is secretly the most competitive?
mild|Who here would make the best parent?
mild|Who here gives the best hugs?
mild|Who here is most likely to get lost on a hike?
medium|Who here is the biggest gossip?
medium|Who here has the worst taste in partners?
medium|Who here would you trust least with a secret?
medium|Who here is most likely to cancel plans last minute?
medium|Who here still checks their ex's profile?
medium|Who here would crack first under interrogation?
medium|Who here has the most embarrassing search history?
medium|Who here is most likely to be secretly famous online?
medium|Who here has the best poker face?
medium|Who here would you least want to be stuck in an elevator with?
hot|Who here is the best kisser?
hot|Who here would you most want to go on a date with?
hot|Who here has the wildest past?
hot|Who here do you think is best in bed?
hot|Who here has had a crush on someone else in this room?
hot|Who here is the biggest flirt?
hot|Who here would you trust to plan a romantic weekend?
hot|Who here is most likely to have a secret admirer in this room?
hot|Who here has the most mysterious love life?
hot|Who here would you kiss at midnight on New Year's?
`,
	CATEGORIES_LIST: `
A breakfast food
Something in a fridge
A cartoon character
A band or singer
Something at the beach
A type of shoe
Something round
A car brand
A pizza topping
A dessert
A superhero
A board game
A school subject
Something with a screen
A famous athlete
A type of tree
A flower
Something you pack for a trip
A word ending in "-ing"
A TV show
A kind of candy
Something cold
A Halloween costume
A musical instrument
A city in Africa
An insect
Something in a garage
A type of dance
A drink
A holiday
`,
	SPECTRUMS: `
Boring|Exciting
Cheap|Expensive
Easy|Hard
Quiet|Loud
Healthy|Unhealthy
Weird|Normal
Scary|Cute
Sad song|Happy song
Bad advice|Good advice
Underdressed|Overdressed
Forgettable|Iconic
Smells bad|Smells good
Old-fashioned|Futuristic
Introvert activity|Extrovert activity
Lazy|Productive
Small talk|Deep talk
Snack|Meal
Villain|Hero
Mainstream|Niche
Weak superpower|Strong superpower
Bad pizza topping|Great pizza topping
Tastes bad|Tastes good
Useless invention|Life-changing invention
Relaxing|Stressful
Kid-friendly|Adults only
`,
	PUNCHLINES: `
The worst thing to hear from your pilot: "____"
A terrible name for a pet goldfish: ____
What your fridge says about you: "____"
The secret ingredient in Grandma's famous recipe: ____
The worst thing to write in a birthday card: "____"
A bad slogan for a dating app: "____"
What aliens think of humans after one day: "____"
The real reason the chicken crossed the road: ____
A rejected theme for a kid's birthday party: ____
The worst superpower to have: ____
What your cat does the moment you leave the house: ____
A terrible thing to say in a job interview: "____"
The worst ice cream flavor: ____
A bad name for a boat: ____
The worst thing to find in your burrito: ____
`,
	TYPING: `
Bright lights, loud music and a dance floor full of friends make every party better.
She packed three sandwiches, two apples and a giant bag of chips for the road trip.
Never trust a cat that knocks your keys off the table and then stares at you.
The museum was quiet until a toddler discovered the echo in the main hall.
Every morning the baker sings while the bread rises and the coffee brews.
We missed the bus, found a taxi and still arrived before the movie started.
Rain tapped on the window as the board game turned into a very serious competition.
He tried to whisper the surprise, but the whole room heard every single word.
A tiny robot rolled across the kitchen floor looking for crumbs and adventure.
The best playlists mix old favorites, new discoveries and one song everyone sings.
`
};
var MORE_SURVEYS = [
	{
		q: "Name a fruit that is yellow",
		a: [
			[
				"Banana",
				45,
				"bananas"
			],
			[
				"Lemon",
				25,
				"lemons"
			],
			["Pineapple", 12],
			[
				"Mango",
				8,
				"mangoes"
			],
			[
				"Pear",
				5,
				"pears"
			],
			["Grapefruit", 3]
		]
	},
	{
		q: "Name something you take on a plane",
		a: [
			[
				"Phone",
				28,
				"cell phone",
				"mobile"
			],
			[
				"Headphones",
				20,
				"earbuds",
				"airpods"
			],
			[
				"Book",
				15,
				"kindle",
				"magazine"
			],
			["Passport", 14],
			[
				"Snacks",
				10,
				"food"
			],
			[
				"Neck pillow",
				8,
				"pillow"
			],
			[
				"Water",
				5,
				"water bottle"
			]
		]
	},
	{
		q: "Name a reason people go to the hospital",
		a: [
			[
				"Broken bone",
				25,
				"broken arm",
				"broken leg"
			],
			[
				"Having a baby",
				22,
				"birth",
				"pregnancy",
				"labor"
			],
			[
				"Surgery",
				15,
				"operation"
			],
			[
				"Illness",
				14,
				"sick",
				"fever"
			],
			[
				"Accident",
				12,
				"car accident",
				"injury"
			],
			[
				"Check-up",
				7,
				"checkup"
			],
			[
				"Visiting someone",
				5,
				"visit"
			]
		]
	},
	{
		q: "Name something you see at a birthday party",
		a: [
			["Cake", 40],
			[
				"Balloons",
				20,
				"balloon"
			],
			[
				"Presents",
				15,
				"gifts"
			],
			[
				"Candles",
				10,
				"candle"
			],
			["Music", 6],
			[
				"Party hats",
				5,
				"hats"
			],
			["Games", 4]
		]
	},
	{
		q: "Name a pet that lives in a cage",
		a: [
			[
				"Bird",
				30,
				"parrot",
				"budgie",
				"parakeet"
			],
			["Hamster", 28],
			[
				"Rabbit",
				14,
				"bunny"
			],
			["Guinea pig", 12],
			[
				"Mouse",
				8,
				"mice"
			],
			["Rat", 5],
			["Gerbil", 3]
		]
	},
	{
		q: "Name something people are afraid of",
		a: [
			[
				"Spiders",
				30,
				"spider"
			],
			["Heights", 22],
			[
				"Snakes",
				18,
				"snake"
			],
			[
				"Death",
				10,
				"dying"
			],
			[
				"Clowns",
				8,
				"clown"
			],
			[
				"The dark",
				7,
				"dark",
				"darkness"
			],
			[
				"Flying",
				5,
				"planes"
			]
		]
	},
	{
		q: "Name a job that requires a uniform",
		a: [
			[
				"Police officer",
				30,
				"police",
				"cop"
			],
			["Nurse", 20],
			[
				"Firefighter",
				18,
				"fireman"
			],
			[
				"Soldier",
				12,
				"military",
				"army"
			],
			[
				"Chef",
				8,
				"cook"
			],
			["Pilot", 7],
			[
				"Mail carrier",
				5,
				"postman",
				"mailman"
			]
		]
	},
	{
		q: "Name something you do before going to bed",
		a: [
			[
				"Brush teeth",
				40,
				"brush my teeth",
				"teeth"
			],
			[
				"Shower",
				15,
				"bath"
			],
			[
				"Set an alarm",
				12,
				"alarm"
			],
			["Read", 10],
			[
				"Check phone",
				10,
				"phone",
				"scroll"
			],
			["Pray", 8],
			[
				"Lock the doors",
				5,
				"lock up"
			]
		]
	},
	{
		q: "Name a sport played with a ball",
		a: [
			[
				"Soccer",
				30,
				"football"
			],
			["Basketball", 25],
			["Baseball", 15],
			["Tennis", 12],
			["Volleyball", 8],
			["Golf", 6],
			["Rugby", 4]
		]
	},
	{
		q: "Name something people forget when they travel",
		a: [
			["Toothbrush", 25],
			[
				"Phone charger",
				22,
				"charger"
			],
			["Passport", 15],
			["Underwear", 12],
			["Socks", 10],
			[
				"Medicine",
				9,
				"pills",
				"medication"
			],
			["Sunscreen", 7]
		]
	},
	{
		q: "Name a word that comes before \"ball\"",
		a: [
			[
				"Basket",
				30,
				"basketball"
			],
			[
				"Foot",
				25,
				"football"
			],
			[
				"Base",
				15,
				"baseball"
			],
			[
				"Snow",
				12,
				"snowball"
			],
			[
				"Volley",
				8,
				"volleyball"
			],
			[
				"Meat",
				6,
				"meatball"
			],
			[
				"Eye",
				4,
				"eyeball"
			]
		]
	},
	{
		q: "Name something associated with Christmas",
		a: [
			[
				"Santa",
				30,
				"santa claus"
			],
			[
				"Tree",
				25,
				"christmas tree"
			],
			[
				"Presents",
				18,
				"gifts"
			],
			["Snow", 10],
			["Reindeer", 8],
			["Lights", 5],
			[
				"Carols",
				4,
				"songs"
			]
		]
	},
	{
		q: "Name something you find in a bathroom",
		a: [
			["Toilet", 35],
			["Toothbrush", 20],
			["Towel", 15],
			["Soap", 12],
			[
				"Shower",
				8,
				"bath",
				"bathtub"
			],
			["Mirror", 6],
			["Toilet paper", 4]
		]
	},
	{
		q: "Name something that has wheels",
		a: [
			["Car", 40],
			[
				"Bike",
				20,
				"bicycle"
			],
			["Bus", 12],
			["Skateboard", 10],
			["Train", 7],
			[
				"Shopping cart",
				6,
				"trolley",
				"cart"
			],
			["Wheelchair", 5]
		]
	},
	{
		q: "Name a reason someone calls in sick",
		a: [
			[
				"Flu",
				30,
				"the flu",
				"sick"
			],
			["Fever", 18],
			["Hangover", 16],
			[
				"Stomach bug",
				14,
				"food poisoning",
				"upset stomach"
			],
			[
				"Migraine",
				10,
				"headache"
			],
			[
				"Sick child",
				8,
				"kids"
			],
			["Mental health day", 4]
		]
	}
];
// src/lib/games/content/party.js
var lines = (s) => s.trim().split("\n").map((l) => l.trim()).filter(Boolean);
var pipes = (s) => lines(s).map((l) => l.split("|").map((x) => x.trim()));
var BLUFF_WORDS = pipes(`
Snollygoster|A shrewd, unprincipled person, especially a politician
Collywobbles|Stomach pain or queasiness caused by nervousness
Brouhaha|A noisy and overexcited reaction or response
Lollygag|To spend time aimlessly; to dawdle
Bumfuzzle|To confuse or fluster
Gardyloo|A warning shout once used before throwing waste out of a window
Cattywampus|Askew or awry; not lined up properly
Gubbins|Miscellaneous items, gadgets or bits and pieces
Widdershins|In a direction contrary to the sun's course; counterclockwise
Taradiddle|A petty lie or pretentious nonsense
Snickersnee|A large knife, or a fight with knives
Flibbertigibbet|A frivolous, flighty, excessively talkative person
Kerfuffle|A commotion or fuss caused by conflicting views
Hornswoggle|To get the better of someone by cheating or deception
Absquatulate|To leave abruptly
Gobemouche|A gullible person who will believe anything
Quockerwodger|A wooden toy puppet that jerks its limbs when a string is pulled
Ultracrepidarian|A person who gives opinions on matters beyond their knowledge
Callipygian|Having well-shaped buttocks
Pettifogger|A petty, quibbling lawyer or person who argues over trivial matters
Gongoozler|A person who enjoys watching boats on canals
Lickspittle|A person who behaves obsequiously to those in power
Mumpsimus|A stubborn person who insists on an error after it has been exposed
Bloviate|To talk at length in an inflated or empty way
Crapulence|Sickness caused by excessive eating or drinking
Defenestration|The act of throwing someone out of a window
Erinaceous|Of, pertaining to, or resembling a hedgehog
Fard|To paint the face with cosmetics
Groak|To silently watch someone eat, hoping to be invited to join
Hobbledehoy|A clumsy or awkward young man
Impignorate|To pledge or pawn something
Jentacular|Pertaining to breakfast
Kakorrhaphiophobia|An abnormal fear of failure
Lethologica|The inability to remember the right word
Mallemaroking|The carousing of seamen aboard ice-bound ships
Nudiustertian|Pertaining to the day before yesterday
Pandiculation|Stretching and yawning at the same time
Quire|Twenty-four or twenty-five sheets of paper
Rhinotillexis|The act of picking one's nose
Sialoquent|Spitting while speaking
Tittynope|A small quantity of something left over
Uhtceare|Lying awake before dawn and worrying
Vomitory|An entrance or exit passage in a stadium or theater
Wabbit|Exhausted or slightly unwell (Scottish)
Xertz|To gulp down quickly and greedily
Yex|To hiccup
Zoanthropy|A delusion that one has become an animal
Agastopia|Admiration of a particular part of someone's body
Borborygmus|A rumbling or gurgling noise in the intestines
Cacoethes|An urge to do something inadvisable
`).map(([prompt, answer]) => ({
	prompt,
	answer
}));
var FACTS = pipes(`
A group of flamingos is called a ____.|flamboyance
Honey never spoils; archaeologists have found edible honey in ____ tombs.|Egyptian
The shortest war in history lasted about ____ minutes.|38
A ____ has three hearts.|octopus
Bananas are botanically classified as ____.|berries
The unicorn is the national animal of ____.|Scotland
In Switzerland it is illegal to own just one ____.|guinea pig
The inventor of the Pringles can is buried in ____.|a Pringles can
Wombat poop is shaped like ____.|cubes
A day on Venus is longer than its ____.|year
The first oranges weren't orange, they were ____.|green
Sea otters hold ____ while they sleep so they don't drift apart.|hands
Cleopatra lived closer in time to the ____ than to the building of the Great Pyramid.|Moon landing
The dot over a lowercase i is called a ____.|tittle
Scotland has over 400 words for ____.|snow
A cow-bison hybrid is called a ____.|beefalo
Humans share about 60% of their DNA with ____.|bananas
The plastic tip at the end of a shoelace is called an ____.|aglet
Sloths can hold their breath longer than ____.|dolphins
The national animal of Wales is a ____.|dragon
A jiffy is an actual unit of time equal to 1/100th of a ____.|second
Before toothpaste, people in ancient Egypt cleaned their teeth with ____ and ash.|crushed eggshells
The longest English word typed with only the left hand is ____.|stewardesses
Some cats are allergic to ____.|humans
The fear of long words is called ____.|hippopotomonstrosesquippedaliophobia
A snail can sleep for up to ____ years.|three
The tongue of a blue whale weighs about as much as an ____.|elephant
Peanuts are not nuts, they are ____.|legumes
The Eiffel Tower can grow up to 15 cm taller in ____.|summer
There are more possible games of chess than ____ in the observable universe.|atoms
Octopuses can taste with their ____.|arms
A baby puffin is called a ____.|puffling
The first product scanned with a barcode was a pack of ____.|chewing gum
Astronauts can't burp in space because there's no ____.|gravity
Polar bear skin is ____ under the white fur.|black
Ketchup was sold in the 1830s as ____.|medicine
The world's oldest known recipe is for ____.|beer
Butterflies taste with their ____.|feet
`).map(([prompt, answer]) => ({
	prompt,
	answer
}));
var CAPTIONS = lines(`
🐕‍🦺🛹 A dog on a skateboard cruising past a very confused cat.
👵🏻🎮 Grandma just beat the entire family at a video game.
🍕🚁 A pizza delivered by helicopter to a single person on a beach.
🦒🧣 A giraffe wearing a very, very long scarf.
🧑‍💼🦖 A businessman in a meeting with a T. rex.
🐈🔥💻 A cat sitting on a laptop that is somehow on fire.
👰🏽‍♀️🛵 A bride leaving her wedding on a moped, alone.
🧙‍♂️🛒 A wizard doing his weekly grocery shopping.
🐧🕶️🏝️ A penguin on vacation in the tropics.
👨‍🍳🍝😱 A chef who just saw what the customer did to his pasta.
🦆👔 A duck in a suit applying for a bank loan.
🧛🏻‍♂️☀️ A vampire who forgot to check the weather.
🐻🛁 A bear enjoying a bubble bath in someone's house.
🚀🐄 A cow being launched into space.
🤖💐 A robot proposing to a vending machine.
🐿️🏋️ A squirrel bench-pressing an acorn.
👻📸 A ghost trying to take a selfie.
🎅🏖️ Santa on summer break.
🐌🏁 A snail winning a race.
🧟‍♀️🧘 A zombie at a yoga class.
🦉📚🕶️ An owl at the library pretending to read.
🐶👨‍⚖️ A dog in court, defending himself.
🍔👑 A cheeseburger being crowned king.
🐟🚲 A fish riding a bicycle.
🦄💼 A unicorn's first day at a corporate job.
🧔‍♂️🪒😬 A man shaving half his beard, then stopping.
👽🌮 An alien trying a taco for the first time.
🐒📱 A monkey that just stole a tourist's phone.
🧸🕵️ A teddy bear detective solving a crime.
🦩🎤 A flamingo doing stand-up comedy.
`);
var PUNCHLINES = lines(`
The worst thing to say on a first date: "____"
A rejected name for a new breakfast cereal: ____
What my dog is actually thinking: "____"
The real reason dinosaurs went extinct: ____
New Olympic sport: ____
Worst possible fortune cookie message: "____"
The secret ingredient in Grandma's famous recipe: ____
What aliens would find most confusing about humans: ____
A terrible name for a boat: ____
My autobiography is titled: "____"
The worst superpower: ____
What you really shouldn't say at a funeral: "____"
A bad slogan for a dentist: "____"
The first rule of the secret club: ____
Something you never want to hear your pilot say: "____"
The worst thing to find in your burrito: ____
Why I was late to work today: ____
Rejected theme park ride: ____
The weirdest thing in my search history: ____
What my cat does when I leave the house: ____
An unexpected item in the bagging area: ____
The real meaning of life: ____
Worst wedding vow ever: "I promise to ____"
A horrible name for a perfume: ____
What the Mona Lisa is smiling about: ____
The next big social media trend: ____
The most useless kitchen gadget: ____
What I'd do with a time machine: ____
An honest name for a reality show: ____
The worst text to get from your boss at 2am: "____"
`);
var HOT_TAKES = lines(`
Pineapple belongs on pizza.
Cereal is a soup.
Breakfast for dinner is better than dinner.
It's fine to recline your seat on a plane.
Hot dogs are sandwiches.
Cats are better than dogs.
Texting is better than phone calls.
Sequels are usually better than the original.
Socks with sandals is a valid look.
Water is the best drink.
Mornings are the best part of the day.
Tipping culture has gone too far.
Kids should be allowed to vote.
Board games are better than video games.
Reality TV is an art form.
Brunch is overrated.
You should always make your bed.
The book is always better than the movie.
Summer is the worst season.
Working from home is better than the office.
Ketchup on eggs is great.
It's okay to wear pajamas in public.
Celebrities should stay out of politics.
Social media does more harm than good.
Leftovers taste better the next day.
Camping is not a vacation.
Chocolate is overrated.
Long-distance relationships can work.
You should split the bill evenly no matter what you ordered.
Daylight saving time should be abolished.
`);
var SPECTRUMS = pipes(`
Cold|Hot
Overrated|Underrated
Useless|Useful
Bad movie|Great movie
Easy to spell|Hard to spell
Cheap|Expensive
Boring|Exciting
Smells bad|Smells good
Unhealthy|Healthy
Normal pet|Weird pet
Rough|Smooth
Small talk topic|Deep conversation
Villain|Hero
Ugly animal|Cute animal
Forgettable|Memorable
Sad song|Happy song
Fashionable|Unfashionable
Low-effort date|High-effort date
Overpaid job|Underpaid job
Childish|Mature
Quiet|Loud
Bad superpower|Good superpower
Easy to draw|Hard to draw
Mildly annoying|Infuriating
Casual|Formal
Ancient|Modern
Weak|Strong
Basic|Fancy
Scary|Comforting
Snack|Meal
`);
var CATEGORIES_LIST = lines(`
A boy's name
A girl's name
A country
A city
An animal
A food
A drink
Something in a kitchen
A sport
A movie
A TV show
A band or singer
A famous person
Something you find at the beach
A vegetable
A fruit
A brand
A job
Something cold
Something you wear
A school subject
A board game
Something in a bathroom
A dessert
A cartoon character
A color
A hobby
A car brand
A body part
Something that flies
A reason to be late
A thing you'd take camping
A superhero
Something round
A word that ends in -ing
`);
var DEBATES = pipes(`
Is a hot dog a sandwich?|It IS a sandwich|It is NOT a sandwich
Should cats be allowed to vote?|Cats deserve the vote|Keep cats out of politics
Would you rather fight a bear or a gorilla?|Bear|Gorilla
Is cereal a soup?|Cereal is soup|Cereal is not soup
Should pineapple be banned from pizza?|Ban it|Protect pineapple
Is it better to be a pirate or a ninja?|Pirate|Ninja
Should the weekend be three days?|Three-day weekend now|Two days is enough
Are birds real?|Birds are real|Birds are government drones
Should socks be sold in threes?|Sell them in threes|Pairs forever
Is water wet?|Water is wet|Water is not wet
Would aliens like us?|They'd love us|They'd leave immediately
Should homework be illegal?|Outlaw homework|Homework builds character
Is a taco a sandwich?|Taco is a sandwich|Taco stands alone
Are mornings evil?|Mornings are evil|Mornings are beautiful
Should we replace money with snacks?|Snack economy|Keep money
Is it acceptable to eat pizza with a fork?|Fork is fine|Hands only
Dinosaurs or dragons: who would win?|Dinosaurs|Dragons
Should everyone have a pet goat?|Goats for all|No goats
Is the moon made of cheese?|Cheese moon|Rock moon
Should naps be mandatory at work?|Mandatory naps|Stay awake
`).map(([topic, a, b]) => ({
	topic,
	a,
	b
}));
var SURVEYS = [
	{
		q: "Name something people take to the beach",
		a: [
			[
				"Towel",
				32,
				"towels"
			],
			[
				"Sunscreen",
				24,
				"sunblock",
				"suncream"
			],
			["Umbrella", 14],
			[
				"Cooler",
				10,
				"drinks",
				"ice box"
			],
			[
				"Ball",
				8,
				"beach ball",
				"volleyball"
			],
			[
				"Book",
				7,
				"magazine"
			],
			[
				"Chair",
				5,
				"beach chair"
			]
		]
	},
	{
		q: "Name a reason you might be late for work",
		a: [
			[
				"Traffic",
				35,
				"car traffic"
			],
			[
				"Overslept",
				25,
				"slept in",
				"alarm"
			],
			[
				"Car trouble",
				13,
				"flat tire",
				"car broke down"
			],
			[
				"Kids",
				10,
				"children"
			],
			[
				"Weather",
				8,
				"snow",
				"rain"
			],
			[
				"Sick",
				5,
				"illness"
			],
			[
				"Lost keys",
				4,
				"keys"
			]
		]
	},
	{
		q: "Name something you find in a kitchen drawer",
		a: [
			[
				"Spoons",
				30,
				"spoon",
				"cutlery",
				"silverware",
				"utensils"
			],
			[
				"Knives",
				22,
				"knife"
			],
			[
				"Forks",
				18,
				"fork"
			],
			["Scissors", 10],
			["Batteries", 8],
			[
				"Rubber bands",
				7,
				"elastic bands"
			],
			[
				"Takeout menus",
				5,
				"menus"
			]
		]
	},
	{
		q: "Name a popular pizza topping",
		a: [
			["Pepperoni", 40],
			[
				"Mushrooms",
				18,
				"mushroom"
			],
			["Sausage", 12],
			[
				"Cheese",
				10,
				"extra cheese"
			],
			[
				"Onions",
				8,
				"onion"
			],
			["Pineapple", 7],
			[
				"Olives",
				5,
				"olive"
			]
		]
	},
	{
		q: "Name an animal people are afraid of",
		a: [
			[
				"Snake",
				38,
				"snakes"
			],
			[
				"Spider",
				27,
				"spiders"
			],
			[
				"Shark",
				15,
				"sharks"
			],
			[
				"Bear",
				8,
				"bears"
			],
			[
				"Rat",
				6,
				"rats",
				"mouse",
				"mice"
			],
			[
				"Dog",
				4,
				"dogs"
			],
			[
				"Bee",
				2,
				"bees",
				"wasp"
			]
		]
	},
	{
		q: "Name something you do right after waking up",
		a: [
			[
				"Bathroom",
				30,
				"pee",
				"toilet"
			],
			[
				"Brush teeth",
				22,
				"teeth"
			],
			[
				"Check phone",
				18,
				"phone"
			],
			[
				"Coffee",
				13,
				"make coffee",
				"drink coffee"
			],
			["Shower", 9],
			[
				"Stretch",
				5,
				"yawn"
			],
			[
				"Hit snooze",
				3,
				"snooze"
			]
		]
	},
	{
		q: "Name a job where you wear a uniform",
		a: [
			[
				"Police officer",
				30,
				"police",
				"cop"
			],
			[
				"Nurse",
				20,
				"doctor"
			],
			[
				"Firefighter",
				15,
				"fireman"
			],
			[
				"Soldier",
				12,
				"military",
				"army"
			],
			[
				"Pilot",
				9,
				"flight attendant"
			],
			[
				"Chef",
				8,
				"cook"
			],
			[
				"Mail carrier",
				6,
				"postman",
				"mailman"
			]
		]
	},
	{
		q: "Name something people collect",
		a: [
			[
				"Stamps",
				30,
				"stamp"
			],
			[
				"Coins",
				25,
				"coin"
			],
			[
				"Cards",
				15,
				"trading cards",
				"baseball cards"
			],
			[
				"Shoes",
				10,
				"sneakers"
			],
			[
				"Dolls",
				8,
				"figures",
				"action figures"
			],
			[
				"Records",
				7,
				"vinyl"
			],
			["Magnets", 5]
		]
	},
	{
		q: "Name a place where you have to be quiet",
		a: [
			["Library", 45],
			[
				"Church",
				18,
				"mosque",
				"temple"
			],
			["Hospital", 12],
			[
				"Movie theater",
				10,
				"cinema",
				"movies"
			],
			["Funeral", 7],
			[
				"Exam",
				5,
				"test",
				"class"
			],
			["Museum", 3]
		]
	},
	{
		q: "Name something you see at a wedding",
		a: [
			[
				"Cake",
				30,
				"wedding cake"
			],
			["Bride", 25],
			[
				"Flowers",
				15,
				"bouquet"
			],
			[
				"Rings",
				12,
				"ring"
			],
			[
				"Dress",
				9,
				"wedding dress"
			],
			[
				"Dancing",
				6,
				"dance floor",
				"dj"
			],
			[
				"Priest",
				3,
				"officiant"
			]
		]
	},
	{
		q: "Name a fruit that is yellow",
		a: [
			[
				"Banana",
				55,
				"bananas"
			],
			[
				"Lemon",
				25,
				"lemons"
			],
			["Pineapple", 10],
			["Mango", 5],
			["Grapefruit", 3],
			[
				"Star fruit",
				2,
				"starfruit"
			]
		]
	},
	{
		q: "Name something you plug in",
		a: [
			[
				"Phone charger",
				30,
				"phone",
				"charger"
			],
			[
				"TV",
				20,
				"television"
			],
			[
				"Lamp",
				15,
				"light"
			],
			["Toaster", 10],
			[
				"Computer",
				10,
				"laptop"
			],
			[
				"Hair dryer",
				9,
				"hairdryer"
			],
			["Vacuum", 6]
		]
	},
	{
		q: "Name a sport played with a ball",
		a: [
			[
				"Soccer",
				30,
				"football"
			],
			["Basketball", 25],
			["Baseball", 15],
			["Tennis", 12],
			["Volleyball", 8],
			["Golf", 6],
			["Rugby", 4]
		]
	},
	{
		q: "Name something that has wheels",
		a: [
			[
				"Car",
				40,
				"cars"
			],
			[
				"Bike",
				20,
				"bicycle"
			],
			["Skateboard", 12],
			["Bus", 10],
			[
				"Shopping cart",
				8,
				"trolley",
				"cart"
			],
			[
				"Suitcase",
				6,
				"luggage"
			],
			["Wheelchair", 4]
		]
	},
	{
		q: "Name a reason to call in sick",
		a: [
			[
				"Flu",
				30,
				"fever",
				"cold"
			],
			[
				"Stomach bug",
				22,
				"food poisoning",
				"stomach ache"
			],
			[
				"Headache",
				15,
				"migraine"
			],
			["Hangover", 13],
			[
				"Sick kid",
				10,
				"kids",
				"child"
			],
			[
				"Mental health day",
				6,
				"mental health",
				"stress"
			],
			[
				"Doctor appointment",
				4,
				"doctor"
			]
		]
	},
	{
		q: "Name something people do on a first date",
		a: [
			[
				"Dinner",
				40,
				"eat",
				"restaurant"
			],
			[
				"Movie",
				25,
				"cinema",
				"movies"
			],
			[
				"Coffee",
				12,
				"drinks"
			],
			[
				"Talk",
				10,
				"conversation"
			],
			[
				"Walk",
				7,
				"park"
			],
			["Kiss", 4],
			["Bowling", 2]
		]
	},
	{
		q: "Name a famous superhero",
		a: [
			["Superman", 35],
			["Batman", 30],
			[
				"Spider-Man",
				20,
				"spiderman"
			],
			["Wonder Woman", 7],
			[
				"Iron Man",
				5,
				"ironman"
			],
			[
				"Hulk",
				3,
				"the hulk"
			]
		]
	},
	{
		q: "Name something you find in a purse or bag",
		a: [
			[
				"Wallet",
				32,
				"money",
				"purse"
			],
			[
				"Keys",
				22,
				"key"
			],
			["Phone", 15],
			[
				"Lipstick",
				12,
				"makeup"
			],
			[
				"Gum",
				8,
				"mints"
			],
			[
				"Tissues",
				6,
				"tissue"
			],
			["Pen", 5]
		]
	},
	{
		q: "Name a breakfast food",
		a: [
			[
				"Eggs",
				35,
				"egg"
			],
			[
				"Pancakes",
				20,
				"pancake"
			],
			["Cereal", 15],
			["Bacon", 12],
			[
				"Toast",
				10,
				"bread"
			],
			[
				"Waffles",
				5,
				"waffle"
			],
			[
				"Oatmeal",
				3,
				"porridge"
			]
		]
	},
	{
		q: "Name something that keeps you up at night",
		a: [
			[
				"Worry",
				30,
				"stress",
				"anxiety",
				"thoughts"
			],
			[
				"Noise",
				20,
				"neighbors"
			],
			[
				"Snoring",
				15,
				"partner snoring"
			],
			[
				"Coffee",
				12,
				"caffeine"
			],
			[
				"Baby",
				10,
				"kids",
				"crying baby"
			],
			[
				"Phone",
				8,
				"screens",
				"tv"
			],
			[
				"Heat",
				5,
				"too hot"
			]
		]
	}
];
var HOWWELL = pipes(`
What's my favorite food?|Pizza|Pasta|Sushi|Tacos
What would I do with a free day?|Sleep in|Go on an adventure|Binge a show|See friends
Which is my biggest pet peeve?|Loud chewing|Lateness|Messiness|Slow walkers
What's my dream vacation?|Beach resort|City break|Mountains|Road trip
What's my go-to drink?|Coffee|Tea|Soda|Water
How do I handle stress?|Talk it out|Go quiet|Exercise|Eat snacks
What's my favorite season?|Spring|Summer|Autumn|Winter
Which superpower would I pick?|Flying|Invisibility|Mind reading|Teleportation
What am I most likely to splurge on?|Food|Clothes|Gadgets|Travel
What's my ideal pet?|Dog|Cat|Something exotic|No pets
Which movie genre do I love most?|Comedy|Action|Horror|Romance
What kind of party person am I?|Dance floor|Kitchen chats|Leave early|Last one standing
What's my love language?|Words|Touch|Gifts|Quality time
What would I be famous for?|Talent|Accident|Kindness|Scandal
Morning me is…|A ray of sunshine|Don't talk to me|Fine after coffee|Still asleep
What's my comfort food?|Mac and cheese|Ice cream|Chips|Soup
How do I like to celebrate my birthday?|Big party|Small dinner|Trip|Ignore it
What chore do I hate most?|Dishes|Laundry|Vacuuming|Bathrooms
Which would I rather give up?|Music|TV|Social media|Dessert
What's my karaoke style?|Power ballad|Rap|Duet|Refuse to sing
What's my texting style?|Instant replies|Hours later|Voice notes|All emojis
Where would I rather live?|Big city|Small town|Countryside|Beach
What's my hidden talent?|Cooking|Singing|Drawing|Sports
How do I act when I'm sick?|Brave soldier|Total baby|Keep working|Sleep all day
`).map(([q, ...choices]) => ({
	q,
	choices
}));
var STORY_STARTERS = lines(`
On the morning of her 100th birthday, Grandma Rosa announced she was joining a rock band.
The spaceship landed in the backyard, and a tiny alien knocked politely on the door.
Nobody in the village knew why the bakery's bread had started to glow.
The new kid at school claimed he was a retired superhero.
Captain Whiskers, the bravest cat on the seven seas, spotted land.
The elevator didn't stop at the 13th floor. Until today.
The family dog came home wearing a tiny crown.
At exactly midnight, every toy in the store opened its eyes.
The treasure map was drawn on the back of a pizza menu.
A dragon moved into the apartment next door and asked to borrow sugar.
The magic paintbrush could bring any drawing to life — but only once.
The school field trip to the museum went very, very wrong.
`);
var FANTASY = {
	setting: [
		"A candlelit villa in Tuscany",
		"A cabin during a snowstorm",
		"A rooftop under the stars",
		"A private beach at sunset",
		"A masquerade ball",
		"A luxury train through the Alps",
		"A rainy night in Paris",
		"A secluded hot spring",
		"A 1920s jazz club",
		"A treehouse retreat"
	],
	mood: [
		"Slow and tender",
		"Playful and teasing",
		"Mysterious strangers",
		"Reunited after time apart",
		"Forbidden glances",
		"Lazy and luxurious",
		"Spontaneous adventure",
		"Romantic and nostalgic"
	],
	detail: [
		"A silk blindfold",
		"A shared bottle of wine",
		"Dancing barefoot",
		"A handwritten note",
		"Warm massage oil",
		"A slow dance",
		"Rose petals",
		"A secret whispered",
		"A bubble bath",
		"A thunderstorm outside"
	]
};
var DESIRES = lines(`
Slow, long make-out session
Giving each other full-body massages
Showering or bathing together
Using a blindfold
Lingerie or dressing up for each other
Trying a new location in the house
Morning intimacy
Sending flirty texts during the day
Role-play with a scenario
Talking about fantasies
Light restraint (silk ties, cuffs)
Ice or temperature play
Using massage oil or candles
Taking things very slowly (no rushing)
Spontaneous "quickie"
A whole evening dedicated to one partner
Watching something steamy together
Trying a new position
Using a toy together
Playful spanking
Whispering what you want
Weekend getaway just for romance
Strip tease or private dance
Feathers or teasing touches
Being more vocal
Lights on
Leaving the curtains open (safely private)
Planning a "yes night" with agreed limits
`);
var AUCTION_ITEMS = pipes(`
🏺 Ancient vase|Slightly chipped. Smells old.|900
🎸 Signed guitar|The signature might be real?|1200
🧦 Single lucky sock|It's been lucky for someone.|20
💍 Mystery ring|Shiny. Possibly glass.|1500
🗺️ Treasure map|Drawn in crayon.|400
🖼️ Abstract painting|Could be a masterpiece or a toddler's work.|2000
🧸 Vintage teddy|Missing one eye. Loved.|300
⌚ Gold watch|Stopped at 3:14.|800
📦 Sealed box|It rattles.|50
🪑 Antique chair|Wobbles. Very authentic.|600
🦕 Dinosaur tooth|Certificate written by "a guy".|1100
🎟️ Golden ticket|Expired in 1987.|10
🧪 Glowing potion|Do not drink.|700
🏆 Trophy|For "participation".|30
💎 Giant gem|Suspiciously light.|100
📜 Royal decree|Grants you a small duchy (unclear).|1800
🎩 Magician's hat|Something moved inside.|500
🚲 Penny-farthing bike|Rides beautifully into walls.|650
🔮 Crystal ball|Predicts only rain.|250
🍷 Vintage wine|Might be vinegar now.|950
`).map(([name, hint, value]) => ({
	name,
	hint,
	value: Number(value)
}));
var TYPING = lines(`
The quick brown fox jumps over the lazy dog while the cat watches from the window.
Game night is better with snacks, friends, and at least one person who takes it way too seriously.
A good story needs a brave hero, a clever villain, and a sidekick who steals every scene.
Pack your bags, grab your map, and do not forget the sunscreen this time.
The pizza arrived with pineapple on it, and the room immediately split into two angry factions.
Every great adventure begins with a small step and a slightly questionable decision.
Under the silver moon, the old lighthouse keeper told stories of ships that never came home.
Never trust a cat who is sitting perfectly still and staring directly at you.
She opened the dusty book, and a tiny dragon yawned and stretched its golden wings.
The robot learned to dance by watching cooking shows, which explains a lot about its style.
`);
var SPY_LOCATIONS = [
	["Airplane", [
		"Pilot",
		"Flight attendant",
		"Nervous flyer",
		"Air marshal",
		"Passenger in first class",
		"Baby crying in row 12"
	]],
	["Bank", [
		"Teller",
		"Manager",
		"Security guard",
		"Robber",
		"Customer",
		"Accountant"
	]],
	["Beach", [
		"Lifeguard",
		"Surfer",
		"Ice cream seller",
		"Sunbather",
		"Kid building a sandcastle",
		"Photographer"
	]],
	["Casino", [
		"Dealer",
		"High roller",
		"Bartender",
		"Security",
		"Magician",
		"Tourist"
	]],
	["Circus", [
		"Clown",
		"Acrobat",
		"Ringmaster",
		"Lion tamer",
		"Juggler",
		"Audience member"
	]],
	["Hospital", [
		"Doctor",
		"Nurse",
		"Patient",
		"Surgeon",
		"Visitor",
		"Receptionist"
	]],
	["Hotel", [
		"Receptionist",
		"Bellhop",
		"Guest",
		"Housekeeper",
		"Chef",
		"Manager"
	]],
	["Movie set", [
		"Director",
		"Actor",
		"Stunt double",
		"Camera operator",
		"Makeup artist",
		"Extra"
	]],
	["Pirate ship", [
		"Captain",
		"Cook",
		"Prisoner",
		"Lookout",
		"Parrot keeper",
		"Cabin boy"
	]],
	["School", [
		"Teacher",
		"Principal",
		"Student",
		"Janitor",
		"Lunch lady",
		"Substitute"
	]],
	["Space station", [
		"Commander",
		"Engineer",
		"Scientist",
		"Alien visitor",
		"Doctor",
		"Tourist"
	]],
	["Submarine", [
		"Captain",
		"Sonar operator",
		"Cook",
		"Engineer",
		"Navigator",
		"Diver"
	]],
	["Supermarket", [
		"Cashier",
		"Shopper",
		"Stock clerk",
		"Manager",
		"Free-sample lady",
		"Lost child"
	]],
	["Theater", [
		"Actor",
		"Usher",
		"Critic",
		"Lighting tech",
		"Prompter",
		"Audience member"
	]],
	["Wedding", [
		"Bride",
		"Groom",
		"Best man",
		"Photographer",
		"Officiant",
		"Uninvited ex"
	]],
	["Zoo", [
		"Zookeeper",
		"Visitor",
		"Vet",
		"Tour guide",
		"Photographer",
		"Escaped penguin"
	]],
	["Restaurant", [
		"Chef",
		"Waiter",
		"Food critic",
		"Dishwasher",
		"Couple on a date",
		"Musician"
	]],
	["Train", [
		"Conductor",
		"Passenger",
		"Ticket inspector",
		"Snack trolley person",
		"Sleeping commuter",
		"Tourist"
	]],
	["Museum", [
		"Curator",
		"Guard",
		"Tour guide",
		"Art thief",
		"School kid",
		"Painter"
	]],
	["Ski resort", [
		"Ski instructor",
		"Beginner skier",
		"Lift operator",
		"Snowboarder",
		"Paramedic",
		"Hot cocoa seller"
	]],
	["Gym", [
		"Personal trainer",
		"Bodybuilder",
		"Receptionist",
		"Yoga teacher",
		"Newbie",
		"Cleaner"
	]],
	["Haunted house", [
		"Ghost hunter",
		"Ghost",
		"Tour guide",
		"Scared teen",
		"Caretaker",
		"Skeptic"
	]],
	["Polar expedition", [
		"Explorer",
		"Scientist",
		"Photographer",
		"Cook",
		"Guide",
		"Penguin enthusiast"
	]],
	["Music festival", [
		"Headliner",
		"Fan",
		"Security",
		"Food truck owner",
		"Sound engineer",
		"Lost friend"
	]],
	["Courtroom", [
		"Judge",
		"Lawyer",
		"Defendant",
		"Witness",
		"Juror",
		"Court reporter"
	]]
].map(([name, roles]) => ({
	name,
	roles
}));
var UNDERCOVER_PAIRS = pipes(`
Coffee|Tea
Cat|Dog
Beach|Pool
Pizza|Burger
Guitar|Violin
Sun|Moon
Train|Bus
Pen|Pencil
Doctor|Nurse
Wedding|Birthday
Lion|Tiger
Rain|Snow
Facebook|Instagram
Apple|Pear
Book|Magazine
Wine|Beer
Football|Rugby
Piano|Keyboard
Shampoo|Conditioner
Castle|Palace
Ghost|Zombie
Cake|Pie
Movie|Series
Bicycle|Motorcycle
Ocean|Lake
Ketchup|Mustard
Pirate|Viking
Library|Bookstore
Bee|Wasp
Sneakers|Boots
Phone|Tablet
Superman|Batman
Elevator|Escalator
Cookie|Cracker
Mountain|Hill
Socks|Gloves
Chess|Checkers
Hotel|Hostel
Jam|Honey
Fork|Spoon
`);
var CLUE_WORDS = "AFRICA,AGENT,AIR,ALIEN,ALPS,AMAZON,AMBULANCE,ANGEL,APPLE,ARM,ATLANTIS,BACK,BALL,BAND,BANK,BAR,BARK,BAT,BATTERY,BEACH,BEAR,BEAT,BED,BELL,BELT,BERLIN,BERRY,BILL,BLOCK,BOARD,BOLT,BOMB,BOND,BOOM,BOOT,BOTTLE,BOW,BOX,BRIDGE,BRUSH,BUCK,BUFFALO,BUG,BUGLE,BUTTON,CALF,CANADA,CAP,CAPITAL,CAR,CARD,CARROT,CASINO,CAST,CAT,CELL,CENTAUR,CENTER,CHAIR,CHANGE,CHARGE,CHECK,CHEST,CHICK,CHINA,CHOCOLATE,CHURCH,CIRCLE,CLIFF,CLOAK,CLUB,CODE,COLD,COMIC,COMPOUND,CONCERT,CONDUCTOR,CONTRACT,COOK,COPPER,COTTON,COURT,COVER,CRANE,CRASH,CRICKET,CROSS,CROWN,CYCLE,DANCE,DATE,DAY,DEATH,DECK,DEGREE,DIAMOND,DICE,DINOSAUR,DISEASE,DOCTOR,DOG,DRAFT,DRAGON,DRESS,DRILL,DROP,DUCK,DWARF,EAGLE,EGYPT,ENGINE,EYE,FACE,FAIR,FALL,FAN,FENCE,FIELD,FIGHTER,FIGURE,FILE,FILM,FIRE,FISH,FLUTE,FLY,FOOT,FORCE,FOREST,FORK,FRANCE,GAME,GAS,GENIUS,GERMANY,GHOST,GIANT,GLASS,GLOVE,GOLD,GRACE,GRASS,GREECE,GREEN,GROUND,HAM,HAND,HAWK,HEAD,HEART,HELICOPTER,HOLE,HOLLYWOOD,HONEY,HOOD,HOOK,HORN,HORSE,HOSPITAL,HOTEL,ICE,ICE CREAM,INDIA,IRON,IVORY,JACK,JAM,JET,JUPITER,KANGAROO,KETCHUP,KEY,KID,KING,KIWI,KNIFE,KNIGHT,LAB,LAP,LASER,LAWYER,LEAD,LEMON,LEPRECHAUN,LIFE,LIGHT,LIMOUSINE,LINE,LINK,LION,LITTER,LOCH NESS,LOCK,LOG,LONDON,LUCK,MAIL,MAMMOTH,MAPLE,MARBLE,MARCH,MASS,MATCH,MERCURY,MEXICO,MICROSCOPE,MILLIONAIRE,MINE,MINT,MISSILE,MODEL,MOLE,MOON,MOSCOW,MOUNT,MOUSE,MOUTH,MUG,NAIL,NEEDLE,NET,NIGHT,NINJA,NOTE,NOVEL,NURSE,NUT,OCTOPUS,OIL,OLIVE,OLYMPUS,OPERA,ORANGE,ORGAN,PALM,PAN,PANTS,PAPER,PARACHUTE,PARK,PART,PASS,PASTE,PENGUIN,PHOENIX,PIANO,PIE,PILOT,PIN,PIPE,PIRATE,PISTOL,PIT,PITCH,PLANE,PLASTIC,PLATE,PLATYPUS,PLAY,PLOT,POINT,POISON,POLE,POLICE,POOL,PORT,POST,POUND,PRESS,PRINCESS,PUMPKIN,PUPIL,PYRAMID,QUEEN,RABBIT,RACKET,RAY,REVOLUTION,RING,ROBIN,ROBOT,ROCK,ROME,ROOT,ROSE,ROULETTE,ROUND,ROW,RULER,SATELLITE,SATURN,SCALE,SCHOOL,SCIENTIST,SCORPION,SCREEN,SCUBA DIVER,SEAL,SERVER,SHADOW,SHAKESPEARE,SHARK,SHIP,SHOE,SHOP,SHOT,SINK,SKYSCRAPER,SLIP,SLUG,SMUGGLER,SNOW,SNOWMAN,SOCK,SOLDIER,SOUL,SOUND,SPACE,SPELL,SPIDER,SPIKE,SPINE,SPOT,SPRING,SPY,SQUARE,STADIUM,STAFF,STAR,STATE,STICK,STOCK,STRAW,STREAM,STRIKE,STRING,SUB,SUIT,SUPERHERO,SWING,SWITCH,TABLE,TABLET,TAG,TAIL,TAP,TEACHER,TELESCOPE,TEMPLE,THEATER,THIEF,THUMB,TICK,TIE,TIME,TOKYO,TOOTH,TORCH,TOWER,TRACK,TRAIN,TRIANGLE,TRIP,TRUNK,TUBE,TURKEY,UNDERTAKER,UNICORN,VACUUM,VAN,VET,WAKE,WALL,WAR,WASHER,WASHINGTON,WATCH,WATER,WAVE,WEB,WELL,WHALE,WHIP,WIND,WITCH,WORM,YARD".split(",");
var FORBIDDEN = pipes(`
Pizza|cheese,Italian,slice,pepperoni
Birthday|cake,candles,party,age
Beach|sand,ocean,sun,swim
Doctor|hospital,sick,nurse,medicine
Guitar|strings,music,play,rock
Elephant|trunk,big,gray,Africa
Vampire|blood,bite,Dracula,night
Snowman|snow,carrot,winter,frosty
Rainbow|colors,rain,sky,pot of gold
Airport|plane,fly,travel,luggage
Coffee|caffeine,morning,cup,bean
Homework|school,teacher,study,assignment
Wedding|bride,groom,marry,ring
Dinosaur|extinct,T-rex,fossil,Jurassic
Football|ball,goal,kick,team
Pirate|ship,treasure,parrot,arr
Library|books,read,quiet,borrow
Volcano|lava,erupt,mountain,hot
Ghost|scary,haunt,boo,spirit
Chocolate|sweet,candy,brown,cocoa
Superhero|cape,powers,save,villain
Camping|tent,fire,outdoors,sleeping bag
Kangaroo|Australia,jump,pouch,joey
Selfie|photo,phone,camera,picture
Hamburger|beef,bun,McDonald's,patty
Astronaut|space,moon,rocket,NASA
Toothbrush|teeth,clean,paste,dentist
Halloween|costume,candy,October,pumpkin
Magician|trick,rabbit,hat,wand
Robot|machine,metal,android,computer
Penguin|bird,ice,black,waddle
Sushi|fish,rice,Japan,raw
Zombie|dead,brain,walk,undead
Netflix|stream,show,watch,movie
Umbrella|rain,wet,open,shade
Queen|king,crown,royal,England
Balloon|air,pop,party,float
Treasure|gold,chest,pirate,map
Fireworks|explode,sky,New Year,boom
Detective|crime,solve,clue,Sherlock
Honeymoon|wedding,trip,married,couple
Popcorn|movie,butter,corn,pop
Hiccup|breath,sound,water,stop
Lighthouse|ship,light,coast,tower
Spaghetti|pasta,noodles,Italian,meatballs
Unicorn|horn,horse,magic,rainbow
Waterfall|water,fall,river,cliff
Zebra|stripes,black,white,horse
`).map(([word, bans]) => ({
	word,
	bans: bans.split(",")
}));
var CHARADES = lines(`
Brushing your teeth
Riding a horse
Surfing a huge wave
Baking a cake
Walking a stubborn dog
Getting stuck in an elevator
Taking a selfie
Playing the drums
Changing a baby's diaper
Climbing a mountain
Swimming with sharks
Being a robot
Lion taming
Ice skating
Fishing
Doing yoga
Opening a stuck jar
Stepping on a LEGO
A chicken laying an egg
Juggling
Building a snowman
Playing tennis
Being a superhero
Eating spaghetti
Walking on the moon
Driving in traffic
A penguin waddling
Bowling
Blowing up a balloon
Getting a haircut
Mowing the lawn
Ballet dancing
A cat chasing a laser
Riding a rollercoaster
Painting a portrait
Proposing marriage
Sneaking past a sleeping giant
Being a waiter
Watching a scary movie
Skydiving
`);
var DRAW_WORDS = {
	general: lines(`
cat
house
pizza
rocket
snowman
guitar
banana
castle
octopus
bicycle
volcano
mermaid
robot
umbrella
dragon
sandwich
lighthouse
tornado
cactus
skateboard
penguin
treasure chest
hot air balloon
spider web
birthday cake
ice cream cone
haunted house
pirate ship
butterfly
roller coaster
campfire
fishing
toothbrush
astronaut
ghost
snail
waterfall
crown
dinosaur
ladder
sunglasses
alarm clock
mailbox
kite
tractor
teapot
beehive
igloo
windmill
jellyfish
`),
	couples: lines(`
our first date
a romantic picnic
breakfast in bed
a love letter
holding hands
a slow dance
our dream house
a honeymoon
a candlelit dinner
a cozy blanket fort
a sunset walk
a wedding cake
a road trip
stargazing
a bouquet of roses
a bubble bath
a cuddle on the couch
a movie night
a heart-shaped pizza
a lazy Sunday
`)
};
var BINGO_PICTURES = "🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐦 🦆 🦉 🐴 🦄 🐝 🦋 🐌 🐞 🐢 🐍 🦖 🐙 🦀 🐠 🐬 🐳 🦈 🐊 🦒 🐘 🦔 🍎 🍌 🍉 🍓 🍒 🍕 🍔 🍩 🍪 🎂 🍭 ⚽ 🏀 🎸 🚗 🚀 🚂 ✈️ ⛵ 🌈 ⭐ 🌙 ☀️ ⛄ 🎈 🎁 👑 🎩 🧸 🪁".split(" ");
var HUMAN_BINGO = lines(`
has been to another continent
can speak three languages
has a pet that isn't a cat or dog
was born in the same month as you
has met a celebrity
can play a musical instrument
has run a marathon or half
has never seen a famous blockbuster
is left-handed
has a tattoo
can whistle loudly with fingers
has broken a bone
has the same favorite color as you
has been on TV
is the youngest sibling
is an only child
loves pineapple on pizza
has lived in another country
has gone skydiving or bungee jumping
can do a cartwheel
has a hidden talent
wakes up before 6am
has read more than 20 books this year
has a birthday this month
can cook a three-course meal
has been camping in the last year
has a houseplant with a name
knows how to juggle
has sung karaoke in public
has a collection of something
drinks no coffee at all
can name all the planets in order
has been to a music festival
plays a sport weekly
has had braces
`);
var MEMORY_THEMES = {
	animals: "🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🦄 🐙 🐢".split(" "),
	food: "🍕 🍔 🍟 🌭 🍿 🍩 🍪 🎂 🍭 🍫 🍎 🍌 🍉 🍓 🍒 🥑 🌮 🍣 🍦 🥐".split(" "),
	space: "🚀 🛸 🌍 🌙 ⭐ ☄️ 🪐 🌌 👽 🛰️ 🔭 🌞 🌑 🌠 👩‍🚀 🌎 🌕 💫 🌟 🌏".split(" "),
	sports: "⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🎱 🏓 🏸 🥊 🛹 ⛳ 🏹 🎳 🏒 🥏 ⛸️ 🏆 🥇".split(" ")
};
var PARANOIA = `
mild|Who here is most likely to become famous?
mild|Who would survive longest in a zombie apocalypse?
mild|Who is the worst at keeping secrets?
mild|Who would you call to help hide a (metaphorical) body?
mild|Who has the best laugh?
mild|Who is secretly the most competitive?
mild|Who would win in a dance battle?
mild|Who is most likely to cry at a movie?
mild|Who would be the worst roommate?
mild|Who gives the best advice?
mild|Who here is the biggest drama queen?
mild|Who would be the first to get lost on a hike?
mild|Who has the weirdest search history?
mild|Who is most likely to adopt ten cats?
mild|Who would you trust with your phone unlocked?
medium|Who here would you most like to swap lives with for a day?
medium|Who is the biggest flirt?
medium|Who has probably sent a text to the wrong person?
medium|Who would you least want to see your camera roll?
medium|Who is most likely to have a secret crush on someone here?
medium|Who would be the best kisser?
medium|Who here is the most stubborn?
medium|Who has the most embarrassing ex story?
medium|Who would you want with you on a wild night out?
medium|Who is most likely to stalk an ex on social media?
medium|Who here would make the best partner?
medium|Who is most likely to get kicked out of a bar?
medium|Who here would you trust least with your secrets?
hot|Who here has the wildest past?
hot|Who would you most want to be stuck in an elevator with?
hot|Who here is the most attractive?
hot|Who do you think has the most experience?
hot|Who would you go on a date with if you had to pick tonight?
hot|Who is most likely to have a secret fantasy about someone here?
hot|Who here would be the worst at a one-night stand?
hot|Who would you most like to see dance seductively?
`.trim().split("\n").map((l) => {
	const [heat, text] = l.split("|");
	return {
		heat,
		text
	};
});
{
	const textOf = (it) => {
		var _ref, _ref2, _it$text;
		return String(Array.isArray(it) ? it[0] : typeof it === "object" ? (_ref = (_ref2 = (_it$text = it.text) !== null && _it$text !== void 0 ? _it$text : it.q) !== null && _ref2 !== void 0 ? _ref2 : it.prompt) !== null && _ref !== void 0 ? _ref : it.topic : it).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
	};
	const shape = {
		FACTS: ([prompt, answer]) => ({
			prompt,
			answer
		}),
		DEBATES: ([topic, a, b]) => ({
			topic,
			a,
			b
		}),
		HOWWELL: ([q, ...choices]) => ({
			q,
			choices
		})
	};
	const merge = (list, items) => {
		const have = new Set(list.map(textOf));
		for (const it of items) if (!have.has(textOf(it))) have.add(textOf(it)), list.push(it);
	};
	const targets = {
		FACTS,
		HOT_TAKES,
		HOWWELL,
		DEBATES,
		PARANOIA,
		CATEGORIES_LIST,
		SPECTRUMS,
		PUNCHLINES,
		TYPING
	};
	const piped = /* @__PURE__ */ new Set([
		"FACTS",
		"HOWWELL",
		"DEBATES",
		"SPECTRUMS"
	]);
	for (const [name, text] of Object.entries(MORE_PARTY)) {
		const list = targets[name];
		if (!list) continue;
		let items = piped.has(name) ? pipes(text) : lines(text);
		if (shape[name]) items = items.map(shape[name]);
		if (name === "PARANOIA") items = items.map((l) => {
			const [heat, ...rest] = l.split("|");
			return {
				heat,
				text: rest.join("|")
			};
		});
		if (name === "SPECTRUMS") {
			const key = (p) => [...p].map((s) => s.toLowerCase()).sort().join("|");
			const have = new Set(list.map(key));
			for (const p of items) if (!have.has(key(p))) have.add(key(p)), list.push(p);
			continue;
		}
		merge(list, items);
	}
	merge(SURVEYS, MORE_SURVEYS);
}
// src/lib/server/questionbank.js
var MAX_PER_CALL = 100;
var MAX_EXTRA_PER_POOL = 3e3;
var LOW_WATER = 15;
var AUTO_BATCH = 20;
var norm = (s) => String(s !== null && s !== void 0 ? s : "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[\s\p{P}]+/gu, " ").trim();
/** Clean one line of text; throws if empty or too long. */
function line(v, what, max = 220) {
	const s = String(v !== null && v !== void 0 ? v : "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
	if (!s) throw new Error(`${what} is empty`);
	if (s.length > max) throw new Error(`${what} is longer than ${max} characters`);
	return s;
}
var HEAT_NAMES = [
	"mild",
	"medium",
	"hot"
];
function heatOf(v, allowed) {
	const h = typeof v === "number" ? HEAT_NAMES[v - 1] : String(v !== null && v !== void 0 ? v : "mild").toLowerCase();
	if (!HEAT_NAMES.includes(h)) throw new Error("heat must be mild, medium or hot");
	if (!allowed.includes(h)) throw new Error(`heat "${h}" isn't used in this pool (use ${allowed.join(", ")})`);
	return h;
}
var obj = (properties) => ({
	type: "object",
	properties,
	required: Object.keys(properties),
	additionalProperties: false
});
var S = { type: "string" };
var heatSchema = (allowed) => ({
	type: "string",
	enum: allowed
});
var TRIVIA_LABELS = {
	general: "General knowledge",
	science: "Science",
	history: "History",
	geography: "Geography",
	flags: "Flags (emoji flags)",
	popculture: "Pop culture",
	sports: "Sports",
	food: "Food & drink",
	music: "Music",
	emoji: "Emoji movie/TV puzzles",
	animals: "Animals (for kids, emoji answers)"
};
var DECK_POOLS = {
	"never-ever": ["Never Have I Ever", "Statements starting \"Never have I ever…\""],
	"most-likely": ["Most Likely To", "Questions starting \"Who is most likely to…?\""],
	"hot-seat": ["Hot Seat", "Personal questions for one player to answer"],
	"wyr-party": ["Would You Rather (party)", "Two funny or tricky options"],
	"this-or-that": ["This or That", "Two short options (1–3 words each)"],
	"get-to-know": ["Get to Know You", "Friendly getting-to-know-you questions"],
	"deep-talk": ["Deep Talk", "Thoughtful, meaningful questions"],
	superlatives: ["Superlatives", "Awards starting with \"🏆 \" e.g. \"🏆 Best laugh\""],
	"sip-spill": ["Sip or Spill (21+)", "Truths and dares for adults; the player drinks if they skip"],
	"never-after-dark": ["Never Have I Ever: After Dark (21+)", "Adult \"Never have I ever…\" statements"],
	receipts: ["Receipts (21+)", "Questions starting \"Who in this room…?\""],
	poison: ["Pick Your Poison (21+)", "Two cheeky adult options"],
	"hot-seat-dark": ["Hot Seat: After Dark (21+)", "Adult personal questions for one player"],
	"crowd-control": ["Crowd Control (21+)", "Group drinking rules like \"Everyone wearing black drinks.\""]
};
var ADULT_DECKS = /* @__PURE__ */ new Set([
	"sip-spill",
	"never-after-dark",
	"receipts",
	"poison",
	"hot-seat-dark",
	"crowd-control"
]);
function deckPool(key, [label, guide]) {
	const list = () => DECKS[key];
	const sample = list()[0] || {};
	const allowed = () => HEAT_NAMES.filter((h) => list().some((c) => c.heat === h));
	if (sample.a != null) return {
		id: `deck:${key}`,
		group: "Party decks",
		label,
		guide,
		list,
		fresh: "deck",
		adult: ADULT_DECKS.has(key),
		schema: () => obj({
			heat: heatSchema(allowed()),
			a: S,
			b: S
		}),
		toItem: (r) => ({
			heat: heatOf(r.heat, allowed()),
			a: line(r.a, "a", 120),
			b: line(r.b, "b", 120)
		}),
		key: (c) => [norm(c.a), norm(c.b)].sort().join("|"),
		show: (c) => ({
			heat: c.heat,
			a: c.a,
			b: c.b
		})
	};
	if (sample.type) return {
		id: `deck:${key}`,
		group: "Party decks",
		label,
		guide,
		list,
		fresh: "deck",
		adult: ADULT_DECKS.has(key),
		schema: () => obj({
			heat: heatSchema(allowed()),
			type: {
				type: "string",
				enum: ["truth", "dare"]
			},
			text: S
		}),
		toItem: (r) => {
			if (!["truth", "dare"].includes(r.type)) throw new Error("type must be truth or dare");
			return {
				heat: heatOf(r.heat, allowed()),
				type: r.type,
				text: line(r.text, "text")
			};
		},
		key: (c) => `${c.type}|${norm(c.text)}`,
		show: (c) => ({
			heat: c.heat,
			type: c.type,
			text: c.text
		})
	};
	return {
		id: `deck:${key}`,
		group: "Party decks",
		label,
		guide,
		list,
		fresh: "deck",
		adult: ADULT_DECKS.has(key),
		schema: () => obj({
			heat: heatSchema(allowed()),
			text: S
		}),
		toItem: (r) => ({
			heat: heatOf(r.heat, allowed()),
			text: line(r.text, "text")
		}),
		key: (c) => norm(c.text),
		show: (c) => ({
			heat: c.heat,
			text: c.text
		})
	};
}
var textPool = (id, label, guide, arr, fresh, max = 220) => ({
	id,
	group: "Party games",
	label,
	guide,
	list: () => arr,
	fresh,
	schema: () => obj({ text: S }),
	toItem: (r) => line(typeof r === "string" ? r : r.text, "text", max),
	key: (s) => norm(s),
	show: (s) => ({ text: s })
});
var POOLS = [
	...Object.keys(TRIVIA).map((cat) => ({
		id: `trivia:${cat}`,
		group: "Trivia",
		label: TRIVIA_LABELS[cat] || cat,
		guide: cat === "animals" ? "Easy animal questions for young kids; each answer starts with a fitting emoji" : cat === "flags" ? "Start the question with an emoji flag, e.g. \"🇫🇷 Which country does this flag belong to?\"" : cat === "emoji" ? "An emoji clue followed by \"Which movie is this?\" (or TV show / character)" : `Multiple-choice ${TRIVIA_LABELS[cat] || cat} questions`,
		list: () => TRIVIA[cat],
		fresh: "trivia",
		schema: () => obj({
			q: S,
			correct: S,
			wrong: {
				type: "array",
				items: S
			}
		}),
		toItem: (r) => {
			const qq = line(r.q, "q", 200);
			const choices = [line(r.correct, "correct", 80), ...(r.wrong || []).slice(0, 3).map((w, i) => line(w, `wrong ${i + 1}`, 80))];
			if (choices.length !== 4) throw new Error("needs exactly 3 wrong answers");
			if (new Set(choices.map(norm)).size !== 4) throw new Error("answers must all be different");
			return {
				q: qq,
				choices,
				answer: 0
			};
		},
		key: (it) => norm(it.q),
		show: (it) => ({
			q: it.q,
			correct: it.choices[it.answer],
			wrong: it.choices.filter((_, i) => i !== it.answer)
		})
	})),
	...Object.entries(DECK_POOLS).filter(([k]) => {
		var _DECKS$k;
		return (_DECKS$k = DECKS[k]) === null || _DECKS$k === void 0 ? void 0 : _DECKS$k.length;
	}).map(([k, v]) => deckPool(k, v)),
	textPool("party:hot-takes", "Hot Takes", "Spicy-but-friendly opinions people can agree or disagree with", HOT_TAKES, "hottakes", 140),
	textPool("party:categories", "Categories", "Short category names, e.g. \"A pizza topping\"", CATEGORIES_LIST, "categories", 60),
	textPool("party:punchlines", "Punchlines", "Fill-in-the-blank prompts containing ____ for funny answers", PUNCHLINES, "write", 160),
	textPool("party:typing", "Typing race passages", "One or two fun sentences, 12–25 words, plain punctuation", TYPING, "typing", 220),
	{
		id: "party:paranoia",
		group: "Party games",
		label: "Paranoia",
		guide: "Questions starting \"Who here…?\" answered by whispering a name",
		list: () => PARANOIA,
		fresh: "paranoia",
		adult: true,
		schema: () => obj({
			heat: heatSchema(HEAT_NAMES),
			text: S
		}),
		toItem: (r) => ({
			heat: heatOf(r.heat, HEAT_NAMES),
			text: line(r.text, "text", 160)
		}),
		key: (p) => norm(p.text),
		show: (p) => p
	},
	{
		id: "party:how-well",
		group: "Party games",
		label: "How Well Do You Know Me",
		guide: "A question about the player plus 4 short possible answers",
		list: () => HOWWELL,
		fresh: "howwell",
		schema: () => obj({
			q: S,
			options: {
				type: "array",
				items: S
			}
		}),
		toItem: (r) => {
			const opts = (r.options || []).slice(0, 4).map((o, i) => line(o, `option ${i + 1}`, 60));
			if (opts.length !== 4 || new Set(opts.map(norm)).size !== 4) throw new Error("needs 4 different options");
			return {
				q: line(r.q, "q", 140),
				choices: opts
			};
		},
		key: (h) => norm(h.q),
		show: (h) => ({
			q: h.q,
			options: h.choices
		})
	},
	{
		id: "party:debates",
		group: "Party games",
		label: "Debates",
		guide: "A fun debate question and the two sides",
		list: () => DEBATES,
		fresh: "debate",
		schema: () => obj({
			q: S,
			sideA: S,
			sideB: S
		}),
		toItem: (r) => ({
			topic: line(r.q, "q", 140),
			a: line(r.sideA, "sideA", 60),
			b: line(r.sideB, "sideB", 60)
		}),
		key: (d) => norm(d.topic),
		show: (d) => ({
			q: d.topic,
			sideA: d.a,
			sideB: d.b
		})
	},
	{
		id: "party:facts",
		group: "Party games",
		label: "Bluff facts",
		guide: "A true surprising fact with one word/number blanked as ____ (players invent fake answers)",
		list: () => FACTS,
		fresh: "bluff",
		schema: () => obj({
			sentence: S,
			answer: S
		}),
		toItem: (r) => {
			const s = line(r.sentence, "sentence", 200);
			if (!s.includes("____")) throw new Error("sentence must contain ____");
			return {
				prompt: s,
				answer: line(r.answer, "answer", 40)
			};
		},
		key: (f) => norm(f.prompt),
		show: (f) => ({
			sentence: f.prompt,
			answer: f.answer
		})
	},
	{
		id: "party:spectrums",
		group: "Party games",
		label: "Spectrum ends",
		guide: "Two opposite ends of a scale, e.g. Cold / Hot",
		list: () => SPECTRUMS,
		fresh: "spectrum",
		schema: () => obj({
			left: S,
			right: S
		}),
		toItem: (r) => [line(r.left, "left", 40), line(r.right, "right", 40)],
		key: (p) => [norm(p[0]), norm(p[1])].sort().join("|"),
		show: (p) => ({
			left: p[0],
			right: p[1]
		})
	},
	{
		id: "party:surveys",
		group: "Party games",
		label: "Survey says",
		guide: "\"Name a…\" survey question with 5–8 answers; points are how many of 100 people would say it (most popular first)",
		list: () => SURVEYS,
		fresh: "survey",
		schema: () => obj({
			q: S,
			answers: {
				type: "array",
				items: obj({
					text: S,
					points: { type: "integer" },
					alsoAccept: {
						type: "array",
						items: S
					}
				})
			}
		}),
		toItem: (r) => {
			const answers = (r.answers || []).slice(0, 8).map((a, i) => [
				line(a.text, `answer ${i + 1}`, 40),
				Math.max(1, Math.min(100, Math.round(Number(a.points) || 0))),
				...(a.alsoAccept || []).slice(0, 4).map((x) => line(x, "alias", 40).toLowerCase())
			]);
			if (answers.length < 5) throw new Error("needs at least 5 answers");
			if (new Set(answers.map((a) => norm(a[0]))).size !== answers.length) throw new Error("answers must be different");
			answers.sort((a, b) => b[1] - a[1]);
			return {
				q: line(r.q, "q", 120),
				a: answers
			};
		},
		key: (s) => norm(s.q),
		show: (s) => ({
			q: s.q,
			answers: s.a.map(([text, points, ...alsoAccept]) => ({
				text,
				points,
				alsoAccept
			}))
		})
	}
];
var POOL_BY_ID = Object.fromEntries(POOLS.map((p) => [p.id, p]));
var live = () => {
	var _globalThis$__gjlQban, _globalThis$__gjlQban2;
	return (_globalThis$__gjlQban = (_globalThis$__gjlQban2 = globalThis.__gjlQbank) === null || _globalThis$__gjlQban2 === void 0 ? void 0 : _globalThis$__gjlQban2.byId) !== null && _globalThis$__gjlQban !== void 0 ? _globalThis$__gjlQban : POOL_BY_ID;
};
var ready = false;
function init() {
	if (ready) return;
	ready = true;
	q.run(`CREATE TABLE IF NOT EXISTS extra_content (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		pool TEXT NOT NULL,
		key TEXT NOT NULL,
		item TEXT NOT NULL,
		source TEXT NOT NULL,
		created_at INTEGER NOT NULL,
		UNIQUE(pool, key)
	)`);
}
/**
* Validate and add items to a pool. Returns what was added and why anything was skipped.
* @param {string} poolId @param {any[]} raw @param {string} source  'ai' | 'app' | 'admin'
*/
function addItems(poolId, raw, source = "app") {
	init();
	const p = live()[poolId];
	if (!p) throw new Error(`Unknown pool "${poolId}". Use question_pools to see the ids.`);
	if (!Array.isArray(raw) || !raw.length) throw new Error("Send a list of items");
	if (raw.length > MAX_PER_CALL) throw new Error(`At most ${MAX_PER_CALL} items at a time`);
	const extra = q.get("SELECT COUNT(*) AS n FROM extra_content WHERE pool = ?", poolId).n;
	const list = p.list();
	const have = new Set(list.map(p.key));
	const added = [];
	const skipped = [];
	for (const r of raw) {
		let item;
		try {
			item = p.toItem(r !== null && r !== void 0 ? r : {});
		} catch (e) {
			skipped.push({
				item: r,
				reason: e.message
			});
			continue;
		}
		const k = p.key(item);
		if (!k) {
			skipped.push({
				item: r,
				reason: "empty"
			});
			continue;
		}
		if (have.has(k)) {
			skipped.push({
				item: r,
				reason: "already in the pool"
			});
			continue;
		}
		if (extra + added.length >= MAX_EXTRA_PER_POOL) {
			skipped.push({
				item: r,
				reason: "this pool is full"
			});
			continue;
		}
		q.run("INSERT OR IGNORE INTO extra_content(pool, key, item, source, created_at) VALUES(?, ?, ?, ?, ?)", poolId, k, JSON.stringify(item), source, Date.now());
		list.push(item);
		have.add(k);
		added.push(p.show(item));
	}
	return {
		pool: poolId,
		added: added.length,
		skipped: skipped.length,
		skippedReasons: skipped.slice(0, 20),
		poolSize: list.length
	};
}
/** Remove what was added to a pool (all, or only one source). Built-in content is never touched. */
function clearPool(poolId, source = null) {
	init();
	const p = live()[poolId];
	if (!p) throw new Error("Unknown pool");
	const rows = source ? q.all("SELECT key FROM extra_content WHERE pool = ? AND source = ?", poolId, source) : q.all("SELECT key FROM extra_content WHERE pool = ?", poolId);
	const keys = new Set(rows.map((r) => r.key));
	const list = p.list();
	for (let i = list.length - 1; i >= 0; i--) if (keys.has(p.key(list[i]))) list.splice(i, 1);
	if (source) q.run("DELETE FROM extra_content WHERE pool = ? AND source = ?", poolId, source);
	else q.run("DELETE FROM extra_content WHERE pool = ?", poolId);
	return {
		pool: poolId,
		removed: keys.size,
		poolSize: list.length
	};
}
function poolStatus(poolId = null) {
	init();
	const counts = Object.fromEntries(q.all("SELECT pool, COUNT(*) AS n FROM extra_content GROUP BY pool").map((r) => [r.pool, r.n]));
	const pools = (poolId ? [live()[poolId]].filter(Boolean) : Object.values(live())).map((p) => {
		const list = p.list();
		return {
			id: p.id,
			group: p.group,
			label: p.label,
			adult: !!p.adult,
			total: list.length,
			added: counts[p.id] || 0,
			unseen: unseenCount(p.fresh, list)
		};
	});
	return {
		ai: aiEnabled(),
		auto: autoOn(),
		lowWater: LOW_WATER,
		lastRun: getSetting("qbank_last", null),
		pools
	};
}
/** Format guide + examples for one pool (for AI apps writing questions themselves). */
function poolGuide(poolId) {
	init();
	const p = live()[poolId];
	if (!p) throw new Error(`Unknown pool "${poolId}". Use question_pools to see the ids.`);
	const list = p.list();
	const examples = [];
	for (let i = 0; i < 6 && list.length; i++) examples.push(p.show(list[Math.floor(Math.random() * list.length)]));
	return {
		id: p.id,
		label: p.label,
		what: p.guide,
		itemShape: p.schema(),
		examples,
		rules: rulesFor(p),
		avoid: "Do not repeat or lightly reword items already in the pool; duplicates are skipped automatically."
	};
}
function rulesFor(p) {
	const r = ["Short, clear, fun to read out loud at a party.", "No real private people, nothing hateful, nothing involving minors."];
	if (p.id.startsWith("trivia:")) r.push("Only well-established facts that will not change soon; exactly one correct answer; three plausible but clearly wrong options; no trick questions; no \"all of the above\".");
	if (p.adult) r.push("For adults only: flirty, cheeky and bold is fine, but never sexually explicit or graphic, and always about consenting adults.");
	else if (!p.id.startsWith("party:paranoia")) r.push("Family-friendly unless the pool already uses \"medium\"/\"hot\" heat: match the mix of heat levels in the examples.");
	return r;
}
var autoOn = () => getSetting("qbank_auto", true) !== false;
function setAuto(on) {
	setSetting("qbank_auto", !!on);
}
var busy = /* @__PURE__ */ new Set();
/** Ask the server's AI for `count` new items for a pool, then add them. */
async function generate(poolId, count = AUTO_BATCH, source = "ai") {
	init();
	const p = live()[poolId];
	if (!p) throw new Error("Unknown pool");
	if (!aiEnabled()) {
		const e = /* @__PURE__ */ new Error("The server has no AI key, so it cannot write questions itself. Ask Claude (with the orpulus.com/games connector) to \"add new questions\" instead, or add ANTHROPIC_API_KEY to the server.");
		e.code = "AI_UNAVAILABLE";
		throw e;
	}
	if (busy.has(poolId)) throw new Error("Already generating for this pool");
	busy.add(poolId);
	try {
		const n = Math.max(5, Math.min(40, Number(count) || AUTO_BATCH));
		const avoid = [...p.list()].sort(() => Math.random() - .5).slice(0, 120).map((it) => {
			var _ref, _ref2, _s$q;
			const s = p.show(it);
			return (_ref = (_ref2 = (_s$q = s.q) !== null && _s$q !== void 0 ? _s$q : s.text) !== null && _ref2 !== void 0 ? _ref2 : s.sentence) !== null && _ref !== void 0 ? _ref : s.a ? `${s.a} / ${s.b}` : s.left ? `${s.left} / ${s.right}` : JSON.stringify(s);
		});
		const guide = poolGuide(poolId);
		return addItems(poolId, ((await aiJSON({
			system: "You write fresh content for a private party-games website that friends play together at home. Follow the requested item shape exactly. Every item must be genuinely new: not a copy or light rewording of anything in the \"already have\" list.",
			prompt: [
				`Pool: ${p.label}. ${p.guide}.`,
				`Write ${n} new items.`,
				`Rules:\n- ${guide.rules.join("\n- ")}`,
				`Examples of the style:\n${guide.examples.map((e) => JSON.stringify(e)).join("\n")}`,
				`Already have (do not repeat):\n${avoid.map((a) => `- ${a}`).join("\n")}`
			].join("\n\n"),
			schema: obj({ items: {
				type: "array",
				items: p.schema()
			} }),
			maxTokens: 8e3,
			userId: null
		})).items || []).slice(0, n), source);
	} finally {
		busy.delete(poolId);
	}
}
export { TYPING as A, MEMORY_THEMES as C, SPY_LOCATIONS as D, SPECTRUMS as E, freshOrder as F, markSeen as I, DECKS as M, SPELLING as N, STORY_STARTERS as O, TRIVIA as P, HUMAN_BINGO as S, PUNCHLINES as T, FACTS as _, poolStatus as a, HOT_TAKES as b, BINGO_PICTURES as c, CATEGORIES_LIST as d, CHARADES as f, DRAW_WORDS as g, DESIRES as h, poolGuide as i, UNDERCOVER_PAIRS as j, SURVEYS as k, BLUFF_WORDS as l, DEBATES as m, clearPool as n, setAuto as o, CLUE_WORDS as p, generate as r, AUCTION_ITEMS as s, addItems as t, CAPTIONS as u, FANTASY as v, PARANOIA as w, HOWWELL as x, FORBIDDEN as y };

//# sourceMappingURL=questionbank.js.map