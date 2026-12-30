// Content for party engines. Compact line formats are parsed below.
const lines = (s) => s.trim().split('\n').map((l) => l.trim()).filter(Boolean);
const pipes = (s) => lines(s).map((l) => l.split('|').map((x) => x.trim()));

// ---------- Bluff Words: real obscure words + real definitions ----------
export const BLUFF_WORDS = pipes(`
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
`).map(([prompt, answer]) => ({ prompt, answer }));

// ---------- Fact or Fib: true facts with a blank ----------
export const FACTS = pipes(`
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
`).map(([prompt, answer]) => ({ prompt, answer }));

// ---------- Caption This: scenes (emoji + description) ----------
export const CAPTIONS = lines(`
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

// ---------- Punchline: fill-in-the-blank setups ----------
export const PUNCHLINES = lines(`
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

// ---------- Hot Takes ----------
export const HOT_TAKES = lines(`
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

// ---------- Spectrum Dial: [left, right] ----------
export const SPECTRUMS = pipes(`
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

// ---------- Category Clash ----------
export const CATEGORIES_LIST = lines(`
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

// ---------- Debate Club ----------
export const DEBATES = pipes(`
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
`).map(([topic, a, b]) => ({ topic, a, b }));

// ---------- Survey Says: question + answers [answer, points, aliases...] ----------
export const SURVEYS = [
	{ q: 'Name something people take to the beach', a: [['Towel', 32, 'towels'], ['Sunscreen', 24, 'sunblock', 'suncream'], ['Umbrella', 14], ['Cooler', 10, 'drinks', 'ice box'], ['Ball', 8, 'beach ball', 'volleyball'], ['Book', 7, 'magazine'], ['Chair', 5, 'beach chair']] },
	{ q: 'Name a reason you might be late for work', a: [['Traffic', 35, 'car traffic'], ['Overslept', 25, 'slept in', 'alarm'], ['Car trouble', 13, 'flat tire', 'car broke down'], ['Kids', 10, 'children'], ['Weather', 8, 'snow', 'rain'], ['Sick', 5, 'illness'], ['Lost keys', 4, 'keys']] },
	{ q: 'Name something you find in a kitchen drawer', a: [['Spoons', 30, 'spoon', 'cutlery', 'silverware', 'utensils'], ['Knives', 22, 'knife'], ['Forks', 18, 'fork'], ['Scissors', 10], ['Batteries', 8], ['Rubber bands', 7, 'elastic bands'], ['Takeout menus', 5, 'menus']] },
	{ q: 'Name a popular pizza topping', a: [['Pepperoni', 40], ['Mushrooms', 18, 'mushroom'], ['Sausage', 12], ['Cheese', 10, 'extra cheese'], ['Onions', 8, 'onion'], ['Pineapple', 7], ['Olives', 5, 'olive']] },
	{ q: 'Name an animal people are afraid of', a: [['Snake', 38, 'snakes'], ['Spider', 27, 'spiders'], ['Shark', 15, 'sharks'], ['Bear', 8, 'bears'], ['Rat', 6, 'rats', 'mouse', 'mice'], ['Dog', 4, 'dogs'], ['Bee', 2, 'bees', 'wasp']] },
	{ q: 'Name something you do right after waking up', a: [['Bathroom', 30, 'pee', 'toilet'], ['Brush teeth', 22, 'teeth'], ['Check phone', 18, 'phone'], ['Coffee', 13, 'make coffee', 'drink coffee'], ['Shower', 9], ['Stretch', 5, 'yawn'], ['Hit snooze', 3, 'snooze']] },
	{ q: 'Name a job where you wear a uniform', a: [['Police officer', 30, 'police', 'cop'], ['Nurse', 20, 'doctor'], ['Firefighter', 15, 'fireman'], ['Soldier', 12, 'military', 'army'], ['Pilot', 9, 'flight attendant'], ['Chef', 8, 'cook'], ['Mail carrier', 6, 'postman', 'mailman']] },
	{ q: 'Name something people collect', a: [['Stamps', 30, 'stamp'], ['Coins', 25, 'coin'], ['Cards', 15, 'trading cards', 'baseball cards'], ['Shoes', 10, 'sneakers'], ['Dolls', 8, 'figures', 'action figures'], ['Records', 7, 'vinyl'], ['Magnets', 5]] },
	{ q: 'Name a place where you have to be quiet', a: [['Library', 45], ['Church', 18, 'mosque', 'temple'], ['Hospital', 12], ['Movie theater', 10, 'cinema', 'movies'], ['Funeral', 7], ['Exam', 5, 'test', 'class'], ['Museum', 3]] },
	{ q: 'Name something you see at a wedding', a: [['Cake', 30, 'wedding cake'], ['Bride', 25], ['Flowers', 15, 'bouquet'], ['Rings', 12, 'ring'], ['Dress', 9, 'wedding dress'], ['Dancing', 6, 'dance floor', 'dj'], ['Priest', 3, 'officiant']] },
	{ q: 'Name a fruit that is yellow', a: [['Banana', 55, 'bananas'], ['Lemon', 25, 'lemons'], ['Pineapple', 10], ['Mango', 5], ['Grapefruit', 3], ['Star fruit', 2, 'starfruit']] },
	{ q: 'Name something you plug in', a: [['Phone charger', 30, 'phone', 'charger'], ['TV', 20, 'television'], ['Lamp', 15, 'light'], ['Toaster', 10], ['Computer', 10, 'laptop'], ['Hair dryer', 9, 'hairdryer'], ['Vacuum', 6]] },
	{ q: 'Name a sport played with a ball', a: [['Soccer', 30, 'football'], ['Basketball', 25], ['Baseball', 15], ['Tennis', 12], ['Volleyball', 8], ['Golf', 6], ['Rugby', 4]] },
	{ q: 'Name something that has wheels', a: [['Car', 40, 'cars'], ['Bike', 20, 'bicycle'], ['Skateboard', 12], ['Bus', 10], ['Shopping cart', 8, 'trolley', 'cart'], ['Suitcase', 6, 'luggage'], ['Wheelchair', 4]] },
	{ q: 'Name a reason to call in sick', a: [['Flu', 30, 'fever', 'cold'], ['Stomach bug', 22, 'food poisoning', 'stomach ache'], ['Headache', 15, 'migraine'], ['Hangover', 13], ['Sick kid', 10, 'kids', 'child'], ['Mental health day', 6, 'mental health', 'stress'], ['Doctor appointment', 4, 'doctor']] },
	{ q: 'Name something people do on a first date', a: [['Dinner', 40, 'eat', 'restaurant'], ['Movie', 25, 'cinema', 'movies'], ['Coffee', 12, 'drinks'], ['Talk', 10, 'conversation'], ['Walk', 7, 'park'], ['Kiss', 4], ['Bowling', 2]] },
	{ q: 'Name a famous superhero', a: [['Superman', 35], ['Batman', 30], ['Spider-Man', 20, 'spiderman'], ['Wonder Woman', 7], ['Iron Man', 5, 'ironman'], ['Hulk', 3, 'the hulk']] },
	{ q: 'Name something you find in a purse or bag', a: [['Wallet', 32, 'money', 'purse'], ['Keys', 22, 'key'], ['Phone', 15], ['Lipstick', 12, 'makeup'], ['Gum', 8, 'mints'], ['Tissues', 6, 'tissue'], ['Pen', 5]] },
	{ q: 'Name a breakfast food', a: [['Eggs', 35, 'egg'], ['Pancakes', 20, 'pancake'], ['Cereal', 15], ['Bacon', 12], ['Toast', 10, 'bread'], ['Waffles', 5, 'waffle'], ['Oatmeal', 3, 'porridge']] },
	{ q: 'Name something that keeps you up at night', a: [['Worry', 30, 'stress', 'anxiety', 'thoughts'], ['Noise', 20, 'neighbors'], ['Snoring', 15, 'partner snoring'], ['Coffee', 12, 'caffeine'], ['Baby', 10, 'kids', 'crying baby'], ['Phone', 8, 'screens', 'tv'], ['Heat', 5, 'too hot']] }
];

// ---------- How Well Do You Know Me ----------
export const HOWWELL = pipes(`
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
`).map(([q, ...choices]) => ({ q, choices }));

// ---------- Story Chain starters ----------
export const STORY_STARTERS = lines(`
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

// ---------- Fantasy Builder ingredients ----------
export const FANTASY = {
	setting: ['A candlelit villa in Tuscany', 'A cabin during a snowstorm', 'A rooftop under the stars', 'A private beach at sunset', 'A masquerade ball', 'A luxury train through the Alps', 'A rainy night in Paris', 'A secluded hot spring', 'A 1920s jazz club', 'A treehouse retreat'],
	mood: ['Slow and tender', 'Playful and teasing', 'Mysterious strangers', 'Reunited after time apart', 'Forbidden glances', 'Lazy and luxurious', 'Spontaneous adventure', 'Romantic and nostalgic'],
	detail: ['A silk blindfold', 'A shared bottle of wine', 'Dancing barefoot', 'A handwritten note', 'Warm massage oil', 'A slow dance', 'Rose petals', 'A secret whispered', 'A bubble bath', 'A thunderstorm outside']
};

// ---------- Desire Match items (intimate) ----------
export const DESIRES = lines(`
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

// ---------- Auction House lots: [name, hint, value] ----------
export const AUCTION_ITEMS = pipes(`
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
`).map(([name, hint, value]) => ({ name, hint, value: Number(value) }));

// ---------- Typing Racer passages ----------
export const TYPING = lines(`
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

// ---------- Secret Agent locations ----------
export const SPY_LOCATIONS = [
	['Airplane', ['Pilot', 'Flight attendant', 'Nervous flyer', 'Air marshal', 'Passenger in first class', 'Baby crying in row 12']],
	['Bank', ['Teller', 'Manager', 'Security guard', 'Robber', 'Customer', 'Accountant']],
	['Beach', ['Lifeguard', 'Surfer', 'Ice cream seller', 'Sunbather', 'Kid building a sandcastle', 'Photographer']],
	['Casino', ['Dealer', 'High roller', 'Bartender', 'Security', 'Magician', 'Tourist']],
	['Circus', ['Clown', 'Acrobat', 'Ringmaster', 'Lion tamer', 'Juggler', 'Audience member']],
	['Hospital', ['Doctor', 'Nurse', 'Patient', 'Surgeon', 'Visitor', 'Receptionist']],
	['Hotel', ['Receptionist', 'Bellhop', 'Guest', 'Housekeeper', 'Chef', 'Manager']],
	['Movie set', ['Director', 'Actor', 'Stunt double', 'Camera operator', 'Makeup artist', 'Extra']],
	['Pirate ship', ['Captain', 'Cook', 'Prisoner', 'Lookout', 'Parrot keeper', 'Cabin boy']],
	['School', ['Teacher', 'Principal', 'Student', 'Janitor', 'Lunch lady', 'Substitute']],
	['Space station', ['Commander', 'Engineer', 'Scientist', 'Alien visitor', 'Doctor', 'Tourist']],
	['Submarine', ['Captain', 'Sonar operator', 'Cook', 'Engineer', 'Navigator', 'Diver']],
	['Supermarket', ['Cashier', 'Shopper', 'Stock clerk', 'Manager', 'Free-sample lady', 'Lost child']],
	['Theater', ['Actor', 'Usher', 'Critic', 'Lighting tech', 'Prompter', 'Audience member']],
	['Wedding', ['Bride', 'Groom', 'Best man', 'Photographer', 'Officiant', 'Uninvited ex']],
	['Zoo', ['Zookeeper', 'Visitor', 'Vet', 'Tour guide', 'Photographer', 'Escaped penguin']],
	['Restaurant', ['Chef', 'Waiter', 'Food critic', 'Dishwasher', 'Couple on a date', 'Musician']],
	['Train', ['Conductor', 'Passenger', 'Ticket inspector', 'Snack trolley person', 'Sleeping commuter', 'Tourist']],
	['Museum', ['Curator', 'Guard', 'Tour guide', 'Art thief', 'School kid', 'Painter']],
	['Ski resort', ['Ski instructor', 'Beginner skier', 'Lift operator', 'Snowboarder', 'Paramedic', 'Hot cocoa seller']],
	['Gym', ['Personal trainer', 'Bodybuilder', 'Receptionist', 'Yoga teacher', 'Newbie', 'Cleaner']],
	['Haunted house', ['Ghost hunter', 'Ghost', 'Tour guide', 'Scared teen', 'Caretaker', 'Skeptic']],
	['Polar expedition', ['Explorer', 'Scientist', 'Photographer', 'Cook', 'Guide', 'Penguin enthusiast']],
	['Music festival', ['Headliner', 'Fan', 'Security', 'Food truck owner', 'Sound engineer', 'Lost friend']],
	['Courtroom', ['Judge', 'Lawyer', 'Defendant', 'Witness', 'Juror', 'Court reporter']]
].map(([name, roles]) => ({ name, roles }));

// ---------- Undercover word pairs ----------
export const UNDERCOVER_PAIRS = pipes(`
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

// ---------- Clue Grid words ----------
export const CLUE_WORDS = 'AFRICA,AGENT,AIR,ALIEN,ALPS,AMAZON,AMBULANCE,ANGEL,APPLE,ARM,ATLANTIS,BACK,BALL,BAND,BANK,BAR,BARK,BAT,BATTERY,BEACH,BEAR,BEAT,BED,BELL,BELT,BERLIN,BERRY,BILL,BLOCK,BOARD,BOLT,BOMB,BOND,BOOM,BOOT,BOTTLE,BOW,BOX,BRIDGE,BRUSH,BUCK,BUFFALO,BUG,BUGLE,BUTTON,CALF,CANADA,CAP,CAPITAL,CAR,CARD,CARROT,CASINO,CAST,CAT,CELL,CENTAUR,CENTER,CHAIR,CHANGE,CHARGE,CHECK,CHEST,CHICK,CHINA,CHOCOLATE,CHURCH,CIRCLE,CLIFF,CLOAK,CLUB,CODE,COLD,COMIC,COMPOUND,CONCERT,CONDUCTOR,CONTRACT,COOK,COPPER,COTTON,COURT,COVER,CRANE,CRASH,CRICKET,CROSS,CROWN,CYCLE,DANCE,DATE,DAY,DEATH,DECK,DEGREE,DIAMOND,DICE,DINOSAUR,DISEASE,DOCTOR,DOG,DRAFT,DRAGON,DRESS,DRILL,DROP,DUCK,DWARF,EAGLE,EGYPT,ENGINE,EYE,FACE,FAIR,FALL,FAN,FENCE,FIELD,FIGHTER,FIGURE,FILE,FILM,FIRE,FISH,FLUTE,FLY,FOOT,FORCE,FOREST,FORK,FRANCE,GAME,GAS,GENIUS,GERMANY,GHOST,GIANT,GLASS,GLOVE,GOLD,GRACE,GRASS,GREECE,GREEN,GROUND,HAM,HAND,HAWK,HEAD,HEART,HELICOPTER,HOLE,HOLLYWOOD,HONEY,HOOD,HOOK,HORN,HORSE,HOSPITAL,HOTEL,ICE,ICE CREAM,INDIA,IRON,IVORY,JACK,JAM,JET,JUPITER,KANGAROO,KETCHUP,KEY,KID,KING,KIWI,KNIFE,KNIGHT,LAB,LAP,LASER,LAWYER,LEAD,LEMON,LEPRECHAUN,LIFE,LIGHT,LIMOUSINE,LINE,LINK,LION,LITTER,LOCH NESS,LOCK,LOG,LONDON,LUCK,MAIL,MAMMOTH,MAPLE,MARBLE,MARCH,MASS,MATCH,MERCURY,MEXICO,MICROSCOPE,MILLIONAIRE,MINE,MINT,MISSILE,MODEL,MOLE,MOON,MOSCOW,MOUNT,MOUSE,MOUTH,MUG,NAIL,NEEDLE,NET,NIGHT,NINJA,NOTE,NOVEL,NURSE,NUT,OCTOPUS,OIL,OLIVE,OLYMPUS,OPERA,ORANGE,ORGAN,PALM,PAN,PANTS,PAPER,PARACHUTE,PARK,PART,PASS,PASTE,PENGUIN,PHOENIX,PIANO,PIE,PILOT,PIN,PIPE,PIRATE,PISTOL,PIT,PITCH,PLANE,PLASTIC,PLATE,PLATYPUS,PLAY,PLOT,POINT,POISON,POLE,POLICE,POOL,PORT,POST,POUND,PRESS,PRINCESS,PUMPKIN,PUPIL,PYRAMID,QUEEN,RABBIT,RACKET,RAY,REVOLUTION,RING,ROBIN,ROBOT,ROCK,ROME,ROOT,ROSE,ROULETTE,ROUND,ROW,RULER,SATELLITE,SATURN,SCALE,SCHOOL,SCIENTIST,SCORPION,SCREEN,SCUBA DIVER,SEAL,SERVER,SHADOW,SHAKESPEARE,SHARK,SHIP,SHOE,SHOP,SHOT,SINK,SKYSCRAPER,SLIP,SLUG,SMUGGLER,SNOW,SNOWMAN,SOCK,SOLDIER,SOUL,SOUND,SPACE,SPELL,SPIDER,SPIKE,SPINE,SPOT,SPRING,SPY,SQUARE,STADIUM,STAFF,STAR,STATE,STICK,STOCK,STRAW,STREAM,STRIKE,STRING,SUB,SUIT,SUPERHERO,SWING,SWITCH,TABLE,TABLET,TAG,TAIL,TAP,TEACHER,TELESCOPE,TEMPLE,THEATER,THIEF,THUMB,TICK,TIE,TIME,TOKYO,TOOTH,TORCH,TOWER,TRACK,TRAIN,TRIANGLE,TRIP,TRUNK,TUBE,TURKEY,UNDERTAKER,UNICORN,VACUUM,VAN,VET,WAKE,WALL,WAR,WASHER,WASHINGTON,WATCH,WATER,WAVE,WEB,WELL,WHALE,WHIP,WIND,WITCH,WORM,YARD'.split(',');

// ---------- Forbidden Words: word|ban1,ban2,ban3,ban4 ----------
export const FORBIDDEN = pipes(`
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
`).map(([word, bans]) => ({ word, bans: bans.split(',') }));

// ---------- Charades ----------
export const CHARADES = lines(`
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

// ---------- Quick Draw / Draw Together / Telephone fallback words ----------
export const DRAW_WORDS = {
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

// ---------- Bingo ----------
export const BINGO_PICTURES = ('🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐦 🦆 🦉 🐴 🦄 🐝 🦋 🐌 🐞 🐢 🐍 🦖 🐙 🦀 🐠 🐬 🐳 🦈 🐊 🦒 🐘 🦔 🍎 🍌 🍉 🍓 🍒 🍕 🍔 🍩 🍪 🎂 🍭 ⚽ 🏀 🎸 🚗 🚀 🚂 ✈️ ⛵ 🌈 ⭐ 🌙 ☀️ ⛄ 🎈 🎁 👑 🎩 🧸 🪁').split(' ');
export const HUMAN_BINGO = lines(`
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

export const MEMORY_THEMES = {
	animals: '🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🦄 🐙 🐢'.split(' '),
	food: '🍕 🍔 🍟 🌭 🍿 🍩 🍪 🎂 🍭 🍫 🍎 🍌 🍉 🍓 🍒 🥑 🌮 🍣 🍦 🥐'.split(' '),
	space: '🚀 🛸 🌍 🌙 ⭐ ☄️ 🪐 🌌 👽 🛰️ 🔭 🌞 🌑 🌠 👩‍🚀 🌎 🌕 💫 🌟 🌏'.split(' '),
	sports: '⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🎱 🏓 🏸 🥊 🛹 ⛳ 🏹 🎳 🏒 🥏 ⛸️ 🏆 🥇'.split(' ')
};

// ---------- Paranoia: secret "who is most likely" questions (heat|text) ----------
export const PARANOIA = `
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
`.trim().split('\n').map((l) => { const [heat, text] = l.split('|'); return { heat, text }; });

// ---------- Bigger pools (party-more.js), skipping anything already above ----------
import { MORE_PARTY, MORE_SURVEYS } from './party-more.js';
{
	const textOf = (it) => String(Array.isArray(it) ? it[0] : typeof it === 'object' ? it.text ?? it.q ?? it.prompt ?? it.topic : it).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
	// Same shapes as the built-in lists above.
	const shape = { FACTS: ([prompt, answer]) => ({ prompt, answer }), DEBATES: ([topic, a, b]) => ({ topic, a, b }), HOWWELL: ([q, ...choices]) => ({ q, choices }) };
	const merge = (list, items) => {
		const have = new Set(list.map(textOf));
		for (const it of items) if (!have.has(textOf(it))) (have.add(textOf(it)), list.push(it));
	};
	const targets = { FACTS, HOT_TAKES, HOWWELL, DEBATES, PARANOIA, CATEGORIES_LIST, SPECTRUMS, PUNCHLINES, TYPING };
	const piped = new Set(['FACTS', 'HOWWELL', 'DEBATES', 'SPECTRUMS']);
	for (const [name, text] of Object.entries(MORE_PARTY)) {
		const list = targets[name];
		if (!list) continue;
		let items = piped.has(name) ? pipes(text) : lines(text);
		if (shape[name]) items = items.map(shape[name]);
		if (name === 'PARANOIA') items = items.map((l) => { const [heat, ...rest] = l.split('|'); return { heat, text: rest.join('|') }; });
		// Spectrums are matched on both ends, so "Cold|Hot" and "Hot|Cold" count as the same.
		if (name === 'SPECTRUMS') {
			const key = (p) => [...p].map((s) => s.toLowerCase()).sort().join('|');
			const have = new Set(list.map(key));
			for (const p of items) if (!have.has(key(p))) (have.add(key(p)), list.push(p));
			continue;
		}
		merge(list, items);
	}
	merge(SURVEYS, MORE_SURVEYS);
}