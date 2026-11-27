// Mots fournis avec l'app. Chaque paire s'écrit « Mot A / Mot B ».
// Le mot des civils est tiré au hasard entre les deux à chaque partie.

export const FAMILIES = {
  commun: 'Noms communs',
  propre: 'Noms propres',
};

const RAW = [
  // ---------------- NOMS COMMUNS ----------------
  {
    id: 'animaux', name: 'Animaux', family: 'commun', emoji: '🐾',
    pairs: `Chat / Lynx
Chien / Loup
Lion / Tigre
Cheval / Âne
Dauphin / Requin
Aigle / Faucon
Grenouille / Crapaud
Abeille / Guêpe
Papillon / Libellule
Crocodile / Alligator
Lapin / Lièvre
Souris / Hamster
Vache / Taureau
Mouton / Chèvre
Pingouin / Manchot
Hibou / Chouette
Escargot / Limace
Tortue / Lézard
Éléphant / Rhinocéros
Singe / Gorille
Baleine / Orque
Poule / Canard
Serpent / Ver de terre
Fourmi / Termite
Renard / Raton laveur
Ours / Panda
Girafe / Zèbre
Moustique / Mouche
Pieuvre / Méduse
Perroquet / Toucan`,
  },
  {
    id: 'nourriture', name: 'Nourriture et boissons', family: 'commun', emoji: '🍕',
    pairs: `Pizza / Tarte flambée
Croissant / Pain au chocolat
Hamburger / Sandwich
Frites / Chips
Pâtes / Riz
Sushi / Maki
Crêpe / Gaufre
Fromage / Beurre
Raclette / Fondue
Chocolat / Caramel
Glace / Sorbet
Café / Thé
Bière / Cidre
Vin rouge / Vin rosé
Soda / Jus de fruits
Pomme / Poire
Fraise / Framboise
Citron / Orange
Banane / Mangue
Tomate / Poivron
Carotte / Navet
Couscous / Paella
Tacos / Kebab
Macaron / Meringue
Omelette / Œuf au plat
Champagne / Prosecco
Ketchup / Mayonnaise
Pop-corn / Barbe à papa
Lasagnes / Gratin dauphinois
Saucisson / Jambon
Miel / Confiture
Pastèque / Melon
Cerise / Raisin
Yaourt / Compote`,
  },
  {
    id: 'objets', name: 'Objets du quotidien', family: 'commun', emoji: '🔑',
    pairs: `Fourchette / Cuillère
Brosse à dents / Peigne
Téléphone / Tablette
Clé / Cadenas
Lampe / Bougie
Oreiller / Couverture
Parapluie / Imperméable
Miroir / Fenêtre
Ciseaux / Couteau
Stylo / Crayon
Montre / Réveil
Chaise / Tabouret
Canapé / Fauteuil
Télévision / Ordinateur
Livre / Magazine
Savon / Shampoing
Verre / Tasse
Casserole / Poêle
Frigo / Congélateur
Aspirateur / Balai
Sac à dos / Valise
Bouteille / Gourde
Télécommande / Manette
Écouteurs / Casque audio
Briquet / Allumette
Agrafeuse / Trombone
Serviette / Peignoir
Lit / Hamac
Ventilateur / Climatiseur
Enveloppe / Carte postale`,
  },
  {
    id: 'lieux', name: 'Lieux', family: 'commun', emoji: '🏛️',
    pairs: `Plage / Piscine
Montagne / Colline
Hôpital / Pharmacie
École / Université
Cinéma / Théâtre
Restaurant / Cantine
Boulangerie / Pâtisserie
Supermarché / Marché
Prison / Commissariat
Église / Cathédrale
Musée / Bibliothèque
Gare / Aéroport
Discothèque / Bar
Zoo / Ferme
Parc d'attractions / Fête foraine
Forêt / Jungle
Désert / Banquise
Château / Palais
Camping / Hôtel
Stade / Gymnase
Salle de bain / Cuisine
Grenier / Cave
Port / Phare
Île / Presqu'île
Mairie / Préfecture
Station de ski / Station balnéaire
Laverie / Pressing
Usine / Entrepôt`,
  },
  {
    id: 'metiers', name: 'Métiers', family: 'commun', emoji: '👷',
    pairs: `Médecin / Infirmier
Pompier / Policier
Boulanger / Pâtissier
Professeur / Instituteur
Avocat / Juge
Pilote / Hôtesse de l'air
Cuisinier / Serveur
Plombier / Électricien
Dentiste / Chirurgien
Astronaute / Pilote de chasse
Acteur / Chanteur
Journaliste / Présentateur télé
Coiffeur / Barbier
Vétérinaire / Éleveur
Architecte / Maçon
Facteur / Livreur
Boucher / Poissonnier
Peintre / Sculpteur
Banquier / Comptable
Agriculteur / Jardinier
Militaire / Garde du corps
Influenceur / Youtubeur
Magicien / Clown
Photographe / Caméraman
DJ / Barman
Mécanicien / Carrossier
Chauffeur de taxi / Chauffeur de bus`,
  },
  {
    id: 'sports', name: 'Sports et loisirs', family: 'commun', emoji: '⚽',
    pairs: `Football / Rugby
Tennis / Badminton
Basket / Handball
Ski / Snowboard
Natation / Plongée
Boxe / Judo
Vélo / Trottinette
Golf / Mini-golf
Surf / Planche à voile
Échecs / Dames
Bowling / Billard
Escalade / Randonnée
Danse / Gymnastique
Pêche / Chasse
Yoga / Méditation
Karaoké / Blind test
Poker / Belote
Jeu vidéo / Jeu de société
Course à pied / Marche
Volley / Water-polo
Patin à glace / Roller
Équitation / Polo
Formule 1 / Rallye
Fléchettes / Pétanque
Puzzle / Lego
Cache-cache / Chat perché
Parachute / Saut à l'élastique
Karting / Auto-tamponneuse`,
  },
  {
    id: 'nature', name: 'Nature et météo', family: 'commun', emoji: '🌦️',
    pairs: `Soleil / Lune
Pluie / Neige
Orage / Tempête
Arc-en-ciel / Aurore boréale
Volcan / Geyser
Rivière / Fleuve
Lac / Étang
Cascade / Fontaine
Rose / Tulipe
Arbre / Buisson
Sapin / Palmier
Nuage / Brouillard
Étoile / Planète
Tornade / Ouragan
Grêle / Verglas
Sable / Gravier
Tremblement de terre / Tsunami
Champignon / Mousse
Grotte / Falaise
Océan / Mer
Glacier / Iceberg
Feuille / Pétale
Tournesol / Marguerite
Éclair / Tonnerre
Printemps / Automne
Été / Hiver
Comète / Météorite`,
  },
  {
    id: 'vetements', name: 'Vêtements et accessoires', family: 'commun', emoji: '👕',
    pairs: `Jean / Jogging
T-shirt / Chemise
Pull / Sweat
Baskets / Sandales
Bottes / Talons
Casquette / Bonnet
Écharpe / Cravate
Lunettes / Lentilles
Bague / Bracelet
Collier / Boucles d'oreilles
Robe / Jupe
Short / Bermuda
Manteau / Doudoune
Pyjama / Chemise de nuit
Chaussettes / Collants
Maillot de bain / Combinaison de plongée
Ceinture / Bretelles
Gants / Moufles
Sac à main / Portefeuille
Parfum / Déodorant
Chapeau / Béret
Costume / Smoking
Tatouage / Piercing
Maquillage / Vernis à ongles
Tongs / Claquettes
Uniforme / Déguisement`,
  },
  {
    id: 'transports', name: 'Transports', family: 'commun', emoji: '🚗',
    pairs: `Voiture / Moto
Avion / Hélicoptère
Train / Métro
Bus / Tramway
Bateau / Sous-marin
Vélo électrique / Scooter
Taxi / VTC
Fusée / Navette spatiale
Camion / Tracteur
Ambulance / Camion de pompiers
Montgolfière / Dirigeable
Voilier / Catamaran
Paquebot / Ferry
TGV / TER
Kayak / Canoë
Jet-ski / Hors-bord
Téléphérique / Télésiège
Limousine / Camping-car
Ascenseur / Escalator
Calèche / Carrosse
Planeur / Parapente
Quad / Buggy
Péniche / Gondole`,
  },
  {
    id: 'concepts', name: 'Concepts et émotions', family: 'commun', emoji: '💭',
    pairs: `Amour / Amitié
Joie / Fierté
Colère / Jalousie
Peur / Stress
Rêve / Cauchemar
Mensonge / Secret
Vacances / Week-end
Anniversaire / Mariage
Noël / Nouvel An
Liberté / Indépendance
Chance / Destin
Ennui / Fatigue
Honte / Gêne
Paradis / Enfer
Passé / Futur
Magie / Miracle
Guerre / Révolution
Courage / Folie
Silence / Solitude
Démocratie / Monarchie
Nostalgie / Souvenir
Victoire / Record
Argent / Crédit
Fête / Soirée
Divorce / Rupture
Halloween / Carnaval
Justice / Vengeance
Temps / Éternité`,
  },
  {
    id: 'corps', name: 'Corps et santé', family: 'commun', emoji: '🫀',
    pairs: `Main / Pied
Œil / Oreille
Nez / Bouche
Cheveux / Barbe
Genou / Coude
Cœur / Poumon
Dent / Langue
Cerveau / Crâne
Rhume / Grippe
Vaccin / Piqûre
Pansement / Plâtre
Sang / Larme
Hoquet / Éternuement
Muscle / Os
Doigt / Orteil
Épaule / Hanche
Massage / Sieste
Béquilles / Fauteuil roulant
Cicatrice / Bleu
Bouton / Grain de beauté
Ronflement / Bâillement
Sourcils / Cils
Estomac / Foie
Pilule / Sirop
Urgences / Bloc opératoire`,
  },

  // ---------------- NOMS PROPRES ----------------
  {
    id: 'films', name: 'Personnages de films et séries', family: 'propre', emoji: '🎬',
    pairs: `Harry Potter / Frodon
Dark Vador / Voldemort
Batman / Iron Man
Superman / Spider-Man
James Bond / OSS 117
Jack Sparrow / Capitaine Crochet
Indiana Jones / Lara Croft
Sherlock Holmes / Hercule Poirot
Gandalf / Dumbledore
Hulk / Thor
Rocky / Rambo
Terminator / RoboCop
Joker / Thanos
Wolverine / Deadpool
Walter White / Tommy Shelby
Jon Snow / Tyrion Lannister
Eleven / Mercredi Addams
E.T. / Yoda
Jack (Titanic) / Forrest Gump
Fantômas / Arsène Lupin
Roi Arthur / Robin des Bois
Hannibal Lecter / Freddy Krueger
Dracula / Frankenstein
Mary Poppins / Nanny McPhee
Neo / John Wick
Barbie / Ken
Captain America / Wonder Woman
Hermione Granger / Matilda`,
  },
  {
    id: 'animes', name: 'Dessins animés et mangas', family: 'propre', emoji: '📺',
    pairs: `Mickey / Donald
Simba / Bambi
Shrek / Le Grinch
Goku / Naruto
Pikachu / Rondoudou
Bob l'éponge / Patrick
Homer Simpson / Peter Griffin
Astérix / Obélix
Tintin / Spirou
Schtroumpf / Minion
Elsa / Raiponce
Cendrillon / Blanche-Neige
Aladdin / Mowgli
Buzz l'Éclair / Woody
Tom et Jerry / Titi et Grosminet
Scooby-Doo / Snoopy
Dora / Peppa Pig
Totoro / Chihiro
Garfield / Le Chat Potté
Lucky Luke / Gaston Lagaffe
Sailor Moon / Totally Spies
Doraemon / Hello Kitty
South Park / Rick et Morty
Ladybug / Chat Noir
Stitch / Baby Yoda
One Piece / Dragon Ball
L'Attaque des Titans / Demon Slayer`,
  },
  {
    id: 'jeuxvideo', name: 'Jeux vidéo', family: 'propre', emoji: '🎮',
    pairs: `Mario / Luigi
Sonic / Crash Bandicoot
Minecraft / Roblox
Fortnite / Call of Duty
Zelda / Skyrim
Pac-Man / Tetris
FIFA / Rocket League
GTA / Red Dead Redemption
Pokémon / Digimon
Kratos / Master Chief
Among Us / Fall Guys
League of Legends / Valorant
Les Sims / Animal Crossing
Clash Royale / Candy Crush
World of Warcraft / Final Fantasy
Mario Kart / Super Smash Bros
Donkey Kong / Bowser
Street Fighter / Mortal Kombat
Assassin's Creed / Uncharted
PlayStation / Xbox
Nintendo Switch / Game Boy
Rayman / Spyro
Just Dance / Guitar Hero`,
  },
  {
    id: 'celebrites', name: 'Chanteurs et célébrités', family: 'propre', emoji: '🎤',
    pairs: `Beyoncé / Rihanna
Michael Jackson / Elvis Presley
Johnny Hallyday / Eddy Mitchell
Stromae / Angèle
Aya Nakamura / Shakira
Jul / Ninho
Booba / Kaaris
PNL / Orelsan
Taylor Swift / Lady Gaga
Céline Dion / Mylène Farmer
Édith Piaf / Dalida
Daft Punk / David Guetta
Eminem / Snoop Dogg
Ed Sheeran / Justin Bieber
Omar Sy / Jamel Debbouze
Gad Elmaleh / Kev Adams
Squeezie / Cyprien
Norman / Mister V
Brad Pitt / Leonardo DiCaprio
Jean Dujardin / Jean Reno
Kim Kardashian / Paris Hilton
Elon Musk / Jeff Bezos
Cyril Hanouna / Nagui
The Weeknd / Bruno Mars
Indochine / Téléphone
Vianney / Kendji Girac
Inoxtag / Michou
Amixem / Tibo InShape
Freddie Mercury / David Bowie
Adele / Billie Eilish`,
  },
  {
    id: 'sportifs', name: 'Sportifs', family: 'propre', emoji: '🏆',
    pairs: `Zinédine Zidane / Kylian Mbappé
Lionel Messi / Cristiano Ronaldo
Usain Bolt / Carl Lewis
Rafael Nadal / Roger Federer
Teddy Riner / David Douillet
Tony Parker / Victor Wembanyama
Michael Jordan / LeBron James
Antoine Griezmann / Karim Benzema
Léon Marchand / Florent Manaudou
Mohamed Ali / Mike Tyson
Lewis Hamilton / Max Verstappen
Serena Williams / Maria Sharapova
Antoine Dupont / Jonny Wilkinson
Michael Phelps / Laure Manaudou
Neymar / Ronaldinho
Ayrton Senna / Alain Prost
Pelé / Maradona
Thierry Henry / Didier Drogba
Francis Ngannou / Conor McGregor
Simone Biles / Nadia Comaneci
Lance Armstrong / Eddy Merckx`,
  },
  {
    id: 'politique', name: 'Politique et histoire', family: 'propre', emoji: '🏛️',
    pairs: `Emmanuel Macron / Nicolas Sarkozy
François Hollande / Jacques Chirac
Charles de Gaulle / François Mitterrand
Marine Le Pen / Jean-Luc Mélenchon
Gabriel Attal / Jordan Bardella
Donald Trump / Joe Biden
Barack Obama / Nelson Mandela
Vladimir Poutine / Xi Jinping
Napoléon / Louis XIV
Jules César / Alexandre le Grand
Jeanne d'Arc / Marie-Antoinette
Cléopâtre / Néfertiti
Abraham Lincoln / George Washington
Gandhi / Martin Luther King
Albert Einstein / Isaac Newton
Marie Curie / Simone Veil
Christophe Colomb / Marco Polo
Léonard de Vinci / Michel-Ange
Victor Hugo / Molière
Elizabeth II / Lady Diana
Che Guevara / Fidel Castro
Winston Churchill / John F. Kennedy
Charlemagne / Clovis
Picasso / Van Gogh
Mozart / Beethoven`,
  },
  {
    id: 'marques', name: 'Marques', family: 'propre', emoji: '🏷️',
    pairs: `Coca-Cola / Pepsi
McDonald's / Burger King
Nike / Adidas
Apple / Samsung
Netflix / Disney+
Instagram / TikTok
Google / Wikipédia
Amazon / Leboncoin
Nutella / Kinder
Ikea / Leroy Merlin
Lego / Playmobil
Ferrari / Lamborghini
Renault / Peugeot
Gucci / Louis Vuitton
Haribo / M&M's
Red Bull / Monster
Starbucks / KFC
WhatsApp / Snapchat
Spotify / Deezer
Carrefour / Leclerc
Tesla / BMW
Zara / H&M
Uber Eats / Deliveroo
YouTube / Twitch
Evian / Cristaline
Oasis / Orangina`,
  },
  {
    id: 'pays', name: 'Pays et villes', family: 'propre', emoji: '🌍',
    pairs: `Paris / Londres
France / Belgique
Espagne / Portugal
Italie / Grèce
Japon / Chine
États-Unis / Canada
Brésil / Argentine
New York / Los Angeles
Marseille / Lyon
Bordeaux / Toulouse
Venise / Amsterdam
Égypte / Maroc
Australie / Nouvelle-Zélande
Suisse / Autriche
Suède / Norvège
Mexique / Colombie
Inde / Thaïlande
Rome / Athènes
Berlin / Munich
Tokyo / Séoul
Dubaï / Las Vegas
Corse / Sardaigne
Bretagne / Normandie
Nice / Cannes
Hawaï / Tahiti
Islande / Groenland
Tour Eiffel / Statue de la Liberté
Mont Blanc / Everest`,
  },
];

/** Catégories fournies : {id, name, family, emoji, builtin: true, pairs: [[a, b], ...]} */
export const BUILTIN_CATEGORIES = RAW.map((c) => ({
  ...c,
  builtin: true,
  pairs: c.pairs
    .split('\n')
    .map((line) => line.split(' / ').map((w) => w.trim()))
    .filter((p) => p.length === 2 && p[0] && p[1]),
}));
