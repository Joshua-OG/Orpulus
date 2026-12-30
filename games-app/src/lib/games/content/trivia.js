// Trivia packs. Line format: question|correct|wrong|wrong|wrong
// The correct answer is always listed first here; the engine shuffles choices.
import { MORE_TRIVIA, MORE_SPELLING } from './trivia-more.js';

const pack = (s) =>
	s
		.trim()
		.split('\n')
		.map((l) => l.trim())
		.filter(Boolean)
		.map((l) => {
			const [q, ...choices] = l.split('|').map((x) => x.trim());
			return { q, choices, answer: 0 };
		});

export const TRIVIA = {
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

// Spelling bee words by difficulty (with a hint sentence).
export const SPELLING = {
	easy: ['apple|I ate an apple.', 'happy|She feels happy today.', 'friend|He is my best friend.', 'school|We walk to school.', 'water|Drink some water.', 'little|A little puppy.', 'yellow|The sun is yellow.', 'garden|Flowers grow in the garden.', 'pencil|Write with a pencil.', 'monkey|The monkey climbs trees.', 'jumped|The frog jumped.', 'orange|An orange is a fruit.', 'window|Look out the window.', 'family|I love my family.', 'birthday|Happy birthday to you!', 'rabbit|The rabbit hops.', 'rainbow|A rainbow has seven colors.', 'turtle|The turtle is slow.', 'kitchen|Cook in the kitchen.', 'button|Press the button.'],
	medium: ['beautiful|What a beautiful day.', 'library|Borrow a book from the library.', 'necessary|Is that really necessary?', 'calendar|Check the calendar.', 'separate|Keep them separate.', 'favorite|Pizza is my favorite.', 'surprise|It was a surprise party.', 'February|My birthday is in February.', 'Wednesday|See you on Wednesday.', 'restaurant|We ate at a restaurant.', 'chocolate|I love chocolate.', 'dinosaur|The dinosaur was huge.', 'adventure|Let\'s go on an adventure.', 'tomorrow|See you tomorrow.', 'question|Ask a question.', 'different|Every snowflake is different.', 'vegetable|Eat your vegetables.', 'knowledge|Knowledge is power.', 'scissors|Cut with scissors.', 'neighbor|Our neighbor is kind.'],
	hard: ['rhythm|Dance to the rhythm.', 'conscience|Listen to your conscience.', 'accommodate|The hotel can accommodate us.', 'embarrass|Don\'t embarrass me.', 'millennium|A new millennium began.', 'occurrence|A rare occurrence.', 'mischievous|A mischievous kitten.', 'pronunciation|Practice your pronunciation.', 'questionnaire|Fill in the questionnaire.', 'onomatopoeia|Buzz is an onomatopoeia.', 'bureaucracy|Too much bureaucracy.', 'entrepreneur|She is an entrepreneur.', 'silhouette|A silhouette against the sky.', 'liaison|He is the liaison.', 'Mediterranean|The Mediterranean Sea.', 'chrysanthemum|A chrysanthemum blooms.', 'surveillance|Under surveillance.', 'conscientious|A conscientious worker.', 'perseverance|Perseverance pays off.', 'acquaintance|An old acquaintance.']
};

// Bigger pools (trivia-more.js), skipping any question that's already here.
// Ignore case, spaces and punctuation, but keep emoji: flag and emoji questions differ only by those.
const qKey = (s) => String(s).toLowerCase().replace(/[\s\p{P}]+/gu, ' ').trim();
for (const [cat, text] of Object.entries(MORE_TRIVIA)) {
	const list = (TRIVIA[cat] ??= []);
	const have = new Set(list.map((q) => qKey(q.q)));
	for (const q of pack(text)) if (q.choices.length === 4 && !have.has(qKey(q.q))) (have.add(qKey(q.q)), list.push(q));
}
for (const [level, words] of Object.entries(MORE_SPELLING)) {
	const list = (SPELLING[level] ??= []);
	const have = new Set(list.map((w) => w.split('|')[0].toLowerCase()));
	for (const w of words) if (!have.has(w.split('|')[0].toLowerCase())) (have.add(w.split('|')[0].toLowerCase()), list.push(w));
}
