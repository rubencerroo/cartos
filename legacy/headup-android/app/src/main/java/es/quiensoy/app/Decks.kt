package es.quiensoy.app

import androidx.compose.ui.graphics.Color

data class Deck(val name: String, val emoji: String, val color: Color, val words: List<String>)

private fun w(s: String) = s.split("|").map { it.trim() }.filter { it.isNotEmpty() }

val DECKS = listOf(
    Deck("Famosos de España", "🌟", Color(0xFFE53935), w(
        "Rosalía|Rafa Nadal|Penélope Cruz|Antonio Banderas|Alejandro Sanz|Shakira|Pau Gasol|Fernando Alonso|Iker Casillas|Andrés Iniesta|" +
        "Belén Esteban|Jorge Javier Vázquez|Pablo Motos|David Broncano|Ibai Llanos|El Rubius|Auronplay|TheGrefg|Isabel Pantoja|Julio Iglesias|" +
        "Enrique Iglesias|Raphael|Lola Flores|Rocío Jurado|Camilo Sesto|David Bisbal|Chenoa|Aitana|Quevedo|Bad Gyal|" +
        "C. Tangana|Pedro Almodóvar|Javier Bardem|Mario Casas|Úrsula Corberó|Paz Vega|Elsa Pataky|Sara Carbonero|Sergio Ramos|Lamine Yamal|" +
        "Alexia Putellas|Carolina Marín|Marc Márquez|Carlos Alcaraz|Ana Obregón|Mario Vaquerizo|Alaska|Arguiñano|Chicote|Dani Rovira|" +
        "Santiago Segura|José Mota|Chiquito de la Calzada|Lola Índigo|Melendi|Estopa|Leiva|Bertín Osborne|Tamara Falcó|Isabel Preysler|" +
        "Paquirrín|Risto Mejide|Jesús Calleja|Jordi Hurtado|Matías Prats|Carlos Sobera|Joaquín Sabina|Dani Martín|Fernando Torres|Pep Guardiola"
    )),
    Deck("Cine y Series", "🎬", Color(0xFF8E24AA), w(
        "La Casa de Papel|Élite|Aquí no hay quien viva|La que se avecina|Los Serrano|Médico de familia|Cuéntame cómo pasó|Física o Química|Paquita Salas|Vis a vis|" +
        "El Ministerio del Tiempo|Velvet|Los Hombres de Paco|Aída|Siete vidas|Verano azul|El Barco|Fariña|Merlí|Isabel|" +
        "Ocho apellidos vascos|Torrente|Campeones|El Orfanato|REC|Lo imposible|Mar adentro|El laberinto del fauno|Abre los ojos|Los Otros|" +
        "Volver|Todo sobre mi madre|Mortadelo y Filemón|Tadeo Jones|La Sociedad de la Nieve|El Hoyo|Titanic|Harry Potter|El Señor de los Anillos|Star Wars|" +
        "Juego de Tronos|Breaking Bad|Friends|Los Simpson|Stranger Things|El juego del calamar|Shrek|Toy Story|El Rey León|Frozen|" +
        "Jurassic Park|Regreso al futuro|Matrix|Piratas del Caribe|Spider-Man|Batman|Los Vengadores|Barbie|Oppenheimer|Gladiator|" +
        "Pasapalabra|Operación Triunfo|Gran Hermano|Saber y ganar|El Hormiguero|MasterChef|La Revuelta|Supervivientes|Sálvame|El Grand Prix"
    )),
    Deck("Animales", "🐾", Color(0xFF43A047), w(
        "Lince ibérico|Toro|Burro|Oso pardo|Lobo|Águila imperial|Cigüeña|Flamenco|Buitre|Jabalí|" +
        "Cabra montesa|Gato|Perro|Caballo|Gallina|Cerdo|Oveja|Vaca|Conejo|Hámster|" +
        "León|Tigre|Elefante|Jirafa|Cebra|Hipopótamo|Rinoceronte|Gorila|Canguro|Koala|" +
        "Panda|Pingüino|Delfín|Ballena|Tiburón|Pulpo|Medusa|Cangrejo|Langosta|Estrella de mar|" +
        "Cocodrilo|Serpiente|Camaleón|Tortuga|Rana|Murciélago|Búho|Loro|Pavo real|Avestruz|" +
        "Mariposa|Abeja|Hormiga|Mosquito|Araña|Caracol|Escorpión|Ardilla|Erizo|Mapache|" +
        "Perezoso|Camello|Dromedario|Zorro|Mofeta|Castor|Foca|Morsa|Oso polar|Mono"
    )),
    Deck("Comida española", "🥘", Color(0xFFFB8C00), w(
        "Paella|Tortilla de patatas|Gazpacho|Salmorejo|Jamón ibérico|Croquetas|Patatas bravas|Pulpo a la gallega|Cocido madrileño|Fabada|" +
        "Churros con chocolate|Pan con tomate|Calamares|Bocadillo de calamares|Pimientos de Padrón|Gambas al ajillo|Boquerones|Pescaíto frito|Chorizo|Morcilla|" +
        "Queso manchego|Turrón|Polvorones|Roscón de Reyes|Torrijas|Crema catalana|Flan|Arroz con leche|Ensaladilla rusa|Huevos rotos|" +
        "Migas|Lentejas|Cochinillo|Fideuá|Pisto|Empanada gallega|Sobrasada|Ensaimada|Horchata|Sangría|" +
        "Tinto de verano|Calimocho|Vermú|Cava|Caña|Pincho moruno|Pintxos|Montadito|Bocata|Gofio|" +
        "Mazapán|Leche frita|Natillas|Magdalena|Palmera de chocolate|Sandía|Melón|Aceitunas|Aceite de oliva|Ajo|" +
        "Pizza|Hamburguesa|Sushi|Kebab|Tacos|Palomitas|Helado|Donut|Cola Cao|Nocilla"
    )),
    Deck("Objetos cotidianos", "🏠", Color(0xFF1E88E5), w(
        "Botijo|Abanico|Persiana|Brasero|Mesa camilla|Olla exprés|Cafetera italiana|Porrón|Fregona|Botella de butano|" +
        "Paraguas|Tijeras|Cepillo de dientes|Secador de pelo|Plancha|Lavadora|Microondas|Nevera|Tostadora|Batidora|" +
        "Mando a distancia|Móvil|Cargador|Auriculares|Gafas de sol|Reloj|Cartera|Llaves|Mochila|Maleta|" +
        "Sartén|Cuchara|Tenedor|Sacacorchos|Abrelatas|Rallador|Escoba|Recogedor|Cubo de basura|Pinza de la ropa|" +
        "Almohada|Manta|Despertador|Lámpara|Espejo|Peine|Toalla|Chanclas|Zapatillas de casa|Bata|" +
        "Bolígrafo|Grapadora|Celo|Calculadora|Mechero|Vela|Bombilla|Enchufe|Ladrón (enchufe)|Pilas|" +
        "Tupper|Termo|Pajita|Servilleta|Papel de aluminio|Martillo|Destornillador|Taladro|Linterna|Bicicleta"
    )),
    Deck("Cultura general", "🧠", Color(0xFF00897B), w(
        "Sagrada Familia|Alhambra|Museo del Prado|Guernica|Las Meninas|Don Quijote|Sancho Panza|Cervantes|Lorca|Dalí|" +
        "Picasso|Goya|Velázquez|Gaudí|Cristóbal Colón|Reyes Católicos|El Cid|Felipe VI|La Puerta del Sol|Cibeles|" +
        "Camino de Santiago|San Fermín|La Tomatina|Las Fallas|Feria de Abril|Semana Santa|Nochevieja|Las uvas|El Gordo de Navidad|Los Reyes Magos|" +
        "Flamenco|Sevillanas|Jota|Muñeira|Castells|Siesta|Tapas|Mus|Parchís|Chinchón|" +
        "Torre Eiffel|Estatua de la Libertad|Coliseo|Pirámides de Egipto|Muralla China|Machu Picchu|Taj Mahal|Big Ben|Mona Lisa|Einstein|" +
        "Napoleón|Cleopatra|Julio César|Leonardo da Vinci|Shakespeare|Mozart|Beethoven|Newton|Darwin|Marie Curie|" +
        "Los Beatles|Michael Jackson|Madonna|Elvis Presley|Taylor Swift|Messi|Cristiano Ronaldo|Superman|Papá Noel|Drácula"
    )),
    Deck("Deportes y Fútbol", "⚽", Color(0xFF3949AB), w(
        "Real Madrid|FC Barcelona|Atlético de Madrid|Sevilla FC|Real Betis|Athletic de Bilbao|Valencia CF|Real Sociedad|El Clásico|La Liga|" +
        "Champions League|Mundial 2010|Gol de Iniesta|Balón de Oro|Tiki-taka|Penalti|Fuera de juego|VAR|Tarjeta roja|Portero|" +
        "Árbitro|Corner|Chilena|Vinícius|Bellingham|Mbappé|Pedri|Gavi|Xavi|Puyol|" +
        "Raúl|Zidane|Ronaldinho|Luis Aragonés|Vicente del Bosque|Simeone|Ancelotti|Tenis|Baloncesto|Balonmano|" +
        "Pádel|Ciclismo|Tour de Francia|La Vuelta|Fórmula 1|MotoGP|Golf|Natación|Surf|Esquí|" +
        "Boxeo|Judo|Atletismo|Maratón|Juegos Olímpicos|Barcelona 92|Cobi|Petanca|Frontón|Pelota vasca|" +
        "Ajedrez|Escalada|Skate|Yoga|Gimnasio|Crossfit|Tirolina|Paracaidismo|Rugby|Voleibol"
    )),
    Deck("Música española", "🎤", Color(0xFFD81B60), w(
        "Macarena|Despacito|Aserejé|Mediterráneo|Y nos dieron las diez|Corazón Partío|La Bicicleta|Malamente|Saoko|Quédate|" +
        "Bulería|Eurovisión|Chanel - SloMo|Rigoberta Bandini|Mecano|Hombres G|La Oreja de Van Gogh|El Canto del Loco|Héroes del Silencio|Amaral|" +
        "Fito y Fitipaldis|Extremoduro|Los Planetas|Vetusta Morla|Love of Lesbian|Café Quijano|El Barrio|Camarón|Paco de Lucía|Niña Pastori|" +
        "Rozalén|Pablo Alborán|Manuel Carrasco|Vanesa Martín|Sergio Dalma|Marta Sánchez|Mónica Naranjo|Nino Bravo|Raffaella Carrà|Georgie Dann|" +
        "Paquito el Chocolatero|El Chiringuito|Los Del Río|King África|Bomba (Chumbalaca)|Saiko|Morad|Duki|Bizarrap|Ana Mena|" +
        "La Casa Azul|Marisol|Joselito|Sara Montiel|Manolo Escobar|Los Pecos|Danza Invisible|Siniestro Total|Los Chichos|Las Ketchup"
    )),
    Deck("Profesiones y Acciones", "🎭", Color(0xFF6D4C41), w(
        "Bombero|Policía|Médico|Enfermera|Profesor|Camarero|Cocinero|Panadero|Fontanero|Electricista|" +
        "Albañil|Peluquero|Dentista|Veterinario|Piloto|Azafata|Astronauta|Mago|Payaso|Torero|" +
        "Futbolista|Youtuber|Influencer|Taxista|Cartero|Barrendero|Pescador|Agricultor|Pastor|Detective|" +
        "Bailar flamenco|Hacer surf|Nadar|Conducir|Cocinar una paella|Lavarse los dientes|Hacer la siesta|Cantar en la ducha|Jugar al mus|Pescar|" +
        "Hacerse un selfie|Ir de tapas|Tender la ropa|Planchar|Montar en bici|Hacer yoga|Dormir|Estornudar|Bostezar|Aplaudir|" +
        "Llorar|Reír|Esquiar|Boxear|Tocar la guitarra|Tocar el tambor|Remar|Escalar|Fregar los platos|Pasear al perro"
    )),
    Deck("Lugares de España", "🗺️", Color(0xFF00ACC1), w(
        "Madrid|Barcelona|Sevilla|Valencia|Bilbao|Málaga|Granada|Córdoba|Toledo|Salamanca|" +
        "Santiago de Compostela|San Sebastián|Zaragoza|Cádiz|Benidorm|Ibiza|Mallorca|Menorca|Tenerife|Lanzarote|" +
        "Gran Canaria|Teide|Pirineos|Sierra Nevada|Picos de Europa|Doñana|Ebro|Tajo|Guadalquivir|Costa Brava|" +
        "Costa del Sol|Gibraltar|Ceuta|Melilla|Segovia|Ávila|Cuenca|Teruel|Asturias|Cantabria|" +
        "Galicia|Andalucía|Cataluña|País Vasco|Extremadura|La Rioja|Navarra|Murcia|Aragón|Castilla-La Mancha|" +
        "Santiago Bernabéu|Camp Nou|Gran Vía|Las Ramblas|Parque del Retiro|Torre de Hércules|Acueducto de Segovia|Mezquita de Córdoba|Giralda|Ciudad de las Artes y las Ciencias"
    )),
    Deck("TikTok y Redes", "📱", Color(0xFFFF0050), w(
        "Ibai|La Velada del Año|Kings League|Xokas|Illojuan|Jordi Wild|The Wild Project|Llados|Roro|Nil Ojeda|" +
        "Gerard Piqué|Shakira y la BZRP Session|Bizarrap|Quevedo en el Wanda|David Broncano|La Resistencia|Grison|Sofía Cristo|Ter|Ac2ALityc|" +
        "Laura Escanes|Marta Díaz|María Pombo|Dulceida|Georgina Rodríguez|Lola Lolita|Isa Pantoja|Anabel Pantoja|Ana Obregón y su nieta|Tamara Falcó y el anillo|" +
        "La Isla de las Tentaciones|Montoya corriendo por la playa|Sandra Barneda|Supervivientes|First Dates|Carlos Sobera|Mujeres y Hombres y Viceversa|Pasapalabra (Orestes)|La Revuelta|El Hormiguero (Trancas y Barrancas)|" +
        "Podcast|Clip viral|Trend|Para ti (FYP)|Stream de 24 horas|Story de mejores amigos|Close friends|Doble check azul|Leído y no contesta|Audio de 5 minutos|" +
        "Funa|Cancelación|Colab pagada|Publi encubierta|Código de descuento|Hater|Shadowban|Algoritmo|Bot|Cuenta privada"
    )),
    Deck("Jerga y expresiones", "🔥", Color(0xFFFF6D00), w(
        "Red flag|Green flag|Ghostear|Situationship|Love bombing|Gaslighting|Breadcrumbing|Zombiear|Stalkear|Crush|" +
        "Basado|Cringe|Mood|POV|Rizz|Delulu|Living|Me renta|Es un 10 pero...|Contexto, por favor|" +
        "Sinpa|Tardeo|Afterwork|Pregamear|Ir de cañas|Cerrar el bar|Resaca de domingo|La última y nos vamos|Pagar a escote|Bizum|" +
        "Hacer un Bizum de 1,50|Mileurista|Ni-ni|Burnout|Lunes de reunión|Teletrabajo|Viernes de Teams|Síndrome del impostor|Quiet quitting|Coliving|" +
        "Mi ex|El ex de tu amiga|Amigo con derecho a roce|Ir de sujetavelas|Novio de pueblo|Poliamor|Relación abierta|Primera cita|Match|Visto"
    )),
    Deck("Vida a los 20", "🎉", Color(0xFF7C4DFF), w(
        "TFG|Máster habilitante|Erasmus|Oposiciones|Prácticas no remuneradas|Primer contrato|Contrato basura|Paro|Declaración de la renta|Nómina|" +
        "Buscar piso en Idealista|Fianza de dos meses|Casero|Compañero de piso|Vivir con los padres a los 25|Hipoteca imposible|Subida del alquiler|Factura de la luz|Gestoría|Hacienda|" +
        "Mad Cool|Primavera Sound|Sónar|Arenal Sound|Medusa|FIB Benicàssim|Viña Rock|Interrail|Vuelo de Ryanair|Maleta de cabina|" +
        "Boda de una amiga|Despedida de soltera|Despedida de soltero|Cena de antiguos alumnos|Grupo de WhatsApp del pueblo|Fiestas del pueblo|Peñas|Verbena|Charanga|Orquesta Panorama|" +
        "Tinder|Hinge|Bumble|Gimnasio a las 7|Running|Pádel con los colegas|Brunch|Afterwork|Rooftop|Vermut del domingo|" +
        "Discoteca|Reservado|Copa a 12 euros|Ron-Cola|Gin-tonic|Jägerbomb|Kebab de madrugada|Búho|Cabify|Volver andando a casa"
    )),
    Deck("Fiesta y Planes", "🍻", Color(0xFF00C853), w(
        "Yo nunca|Verdad o reto|Beer pong|Kings Cup|Duro de matar|Pirámide|Mus|Póker|Juegos de beber|Karaoke|" +
        "Cumpleaños sorpresa|Barbacoa|Casa rural|Piscina en verano|Calçotada|Matanza|Romería|Feria de Abril|San Fermín|Fallas|" +
        "Nochevieja|Cotillón|Las uvas|Carnaval de Cádiz|Carnaval de Tenerife|Halloween|Orgullo de Madrid|Semana Santa|Puente de diciembre|Escapada a Portugal|" +
        "Concierto|Festival|Cola del baño|Portero de discoteca|Lista VIP|Guardarropa|Último metro|Taxi compartido|Resaca|Ibuprofeno|" +
        "Pedir comida a domicilio|Maratón de series|Plan de sofá y manta|Escape room|Bolera|Karting|Paintball|Cata de vinos|Tapeo|Menú del día"
    )),
    Deck("Nostalgia 2000-2010", "📺", Color(0xFF26A69A), w(
        "Tuenti|Messenger|Zumbido|Fotolog|MySpace|Nokia 3310|BlackBerry|Politono|Bluetooth para pasar canciones|MP4|" +
        "Los Serrano|Física o Química|Un paso adelante|Los Protegidos|El Internado|Los Hombres de Paco|Aída|OT 1|Bustamante|Bisbal|" +
        "Fama ¡a bailar!|Hannah Montana|High School Musical|Camp Rock|Violetta|Patito Feo|Disney Channel|Clan TV|Shin Chan|Doraemon|" +
        "Oliver y Benji|Código Lyoko|Pokémon Rojo y Azul|Game Boy Advance|Nintendo DS|PSP|Wii Sports|Guitar Hero|Singstar|Habbo|" +
        "Mundial 2010|Gol de Iniesta|Waka Waka|Bollycao|Tigretón|Phoskitos|Kinder Sorpresa|Chupa Chups|Tazos|Gogo's"
    )),
    Deck("+18 Picante", "🌶️", Color(0xFFB71C1C), w(
        "Preservativo|Lencería|Esposas|Látigo|Vibrador|Tanga|Sujetador|Striptease|Despedida de soltero con stripper|Pole dance|" +
        "Kamasutra|Postura del misionero|69|Chupetón|Beso con lengua|Morrearse|Liarse en la discoteca|Rollo de una noche|Follamigo|Walk of shame|" +
        "Mensaje subido de tono|Nudes|OnlyFans|Sugar daddy|Trío|Swingers|Cuarto oscuro|Tienda erótica|Juguete sexual|Lubricante|" +
        "Píldora del día después|Test de embarazo|Gatillazo|Fingir un orgasmo|Hacer cucharita|Sexo en la playa|Sexo en el coche|Quedarse a dormir|Desayuno después|Pillados por los padres|" +
        "Ex tóxico|Infidelidad|Cuernos|Mensaje al ex borracho|Ligar en el gimnasio|Ligar por Instagram|Tinder Gold|Cita de Tinder fallida|Body count|Cincuenta sombras de Grey|" +
        "Resaca y arrepentimiento|Chupito del ombligo|Body shot|Yo nunca he...|Strip póker|Botella giratoria|Siete minutos en el paraíso|Pervertido|Calentón|Morbo"
    )),
    Deck("Memes y frases de España", "😂", Color(0xFFFFC107), w(
        "¿Qué pasa, chavales? Muy buenas a todos|Ay, ¿qué paza?|Que no, que no, que no|Hasta luego, Lucas|Fistro pecador|Te lo juro por Snoopy|Ojete moreno|Cuánta razón|No es país para viejos|Me lo merezco|" +
        "Mi no entender|Mamá, ¿qué es un pez?|El niño de la tableta|Paquirrín llorando|Me hace gracia|Toma Moreno|Manolo, ¿qué haces con la escopeta?|Mazapán de Toledo|Pues va a ser que no|Ni que fuéramos ricos|" +
        "Esto es España|Spain is different|Manda huevos|Tiro porque me toca|A cascarla|Me piro vampiro|Flipas en colores|Cállate ya|Más cara que espalda|Al loro|" +
        "Lo que viene siendo...|Sin acritud|Vaya tela marinera|El Fary|Paco Paco Paco|El Risitas|Ijiji|Torrente brindando|Yo soy muy de...|Aquí hay tomate|" +
        "La Veneno|Pa' qué quieres saber eso|Me entiendes?|Qué asco de vida|Desde mi punto de vista|Salchipapa|Vamos a ver|A todo gas|Viva la vida|Gracias, de nada"
    )),
    Deck("Música urbana y actual", "🎧", Color(0xFF6200EA), w(
        "Bad Bunny|Karol G|Rauw Alejandro|Myke Towers|Feid|Ozuna|J Balvin|Anuel AA|Peso Pluma|Bizarrap|" +
        "Quevedo|Rosalía|C. Tangana|Aitana|Lola Índigo|Ana Mena|Bad Gyal|Saiko|Morad|Beny Jr|" +
        "Rels B|Duki|Trueno|Young Miko|Nicki Nicole|Tini|Emilia|Paulo Londra|Sebastián Yatra|Manuel Turizo|" +
        "Taylor Swift|Dua Lipa|The Weeknd|Billie Eilish|Olivia Rodrigo|Harry Styles|Bruno Mars|Rihanna|Drake|Travis Scott|" +
        "Benidorm Fest|Eurovisión|Los40 Music Awards|Premios Grammy Latinos|Spotify Wrapped|Concierto en el Bernabéu|Sold out|Telonero|Playlist|Bucle"
    )),
    Deck("Series y streaming", "🍿", Color(0xFFE50914), w(
        "Netflix|HBO Max|Disney+|Prime Video|Movistar Plus+|Atresplayer|Contraseña compartida|Maratón de series|Siguiente episodio|Spoiler|" +
        "Élite|La Casa de Papel|Berlín|Machos Alfa|Las Chicas del Cable|Valeria|Smiley|Sky Rojo|Respira|Los Farad|" +
        "Stranger Things|Wednesday|Bridgerton|Euphoria|The Last of Us|The Bear|Succession|Peaky Blinders|The Office|Friends|" +
        "Cómo conocí a vuestra madre|Juego de Tronos|La Casa del Dragón|The Boys|Squid Game|Dark|Black Mirror|Narcos|Breaking Bad|Better Call Saul|" +
        "One Piece|Naruto|Dragon Ball|Ataque a los Titanes|Death Note|Jujutsu Kaisen|Demon Slayer|Studio Ghibli|El viaje de Chihiro|Mi vecino Totoro"
    )),
    Deck("Marcas y tiendas", "🛍️", Color(0xFF455A64), w(
        "Mercadona|Hacendado|Deliplus|Carrefour|Lidl|Día|Alcampo|El Corte Inglés|Zara|Pull&Bear|" +
        "Bershka|Stradivarius|Mango|Primark|Decathlon|IKEA|Leroy Merlin|MediaMarkt|Fnac|Apple Store|" +
        "Amazon|AliExpress|Shein|Temu|Vinted|Wallapop|Glovo|Uber Eats|Just Eat|Telepizza|" +
        "100 Montaditos|Foster's Hollywood|Goiko|Five Guys|Burger King|KFC|Domino's|Starbucks|Rodilla|VIPS|" +
        "Estrella Galicia|Mahou|Cruzcampo|Alhambra|Coca-Cola|Fanta de naranja|Aquarius|Red Bull|Monster|Font Vella"
    )),
    Deck("Viajes y escapadas", "✈️", Color(0xFF0091EA), w(
        "Ryanair|Vueling|Iberia|Aeropuerto de Barajas|El Prat|Control de seguridad|Maleta facturada|Puerta de embarque|Retraso|Overbooking|" +
        "AVE|Ouigo|Iryo|Blablacar|Autobús ALSA|Airbnb|Booking|Hostel|Interrail|Pasaporte|" +
        "Londres|París|Roma|Ámsterdam|Berlín|Lisboa|Oporto|Praga|Budapest|Nueva York|" +
        "Cancún|Bali|Tailandia|Japón|Islandia|Marruecos|Riviera Maya|Crucero|Erasmus en Italia|Mochilero|" +
        "Selfie en la Torre Eiffel|Jet lag|Adaptador de enchufe|Crema solar|Toalla en la tumbona|Turista guiri|Souvenir|Imán de nevera|Visa|Duty free"
    )),
    Deck("Gente que conoces", "🧑‍🤝‍🧑", Color(0xFF8D6E63), w(
        "El amigo que siempre llega tarde|El que nunca paga|El que se duerme en la fiesta|La amiga que llora borracha|El que liga con todas|El gymbro|El que habla de criptos|El vegano|El que va de intenso|El del grupo que nunca contesta|" +
        "El cuñado|La suegra|El abuelo con WhatsApp|La tía que pregunta por el novio|El vecino del quinto|El portero|El jefe tóxico|El becario|El compañero que no friega|El casero|" +
        "El influencer frustrado|El que hace stories de todo|El que sube fotos de comida|El runner de Strava|La amiga astróloga|El que se cree DJ|El friki de Star Wars|El madridista pesado|El culé pesado|El del Atleti sufridor|" +
        "El que sigue con su ex|La pareja empalagosa|El que se va sin despedirse|El que pide la última|El conductor sobrio|El que siempre tiene hambre|El que se queja de todo|El optimista|El que cuenta chistes malos|El que lo sabe todo"
    )),
    Deck("Canciones para tararear", "🎶", Color(0xFFAD1457), w(
        "Despechá|Gasolina|Danza Kuduro|La Macarena|Aserejé|Waka Waka|Despacito|Bailando|La Gozadera|Mayores|" +
        "Tusa|Provenza|Columbia|Pepas|Dákiti|Tití me preguntó|Saoko|Malamente|Tacones Rojos|Hey Mama|" +
        "Mi gran noche|Resistiré|Sarandonga|Paquito el Chocolatero|Y viva España|Cumpleaños feliz|Los pajaritos|Chiquilla|Mediterráneo|Devuélveme la vida|" +
        "Bohemian Rhapsody|Billie Jean|Thriller|Macarena|Gangnam Style|Shape of You|Blinding Lights|Bad Romance|Wannabe|Eye of the Tiger|" +
        "Himno de la Champions|Himno del Real Madrid|Cántico del Barça|Sintonía de Los Simpson|Sintonía de Pasapalabra|Tema de Misión Imposible|Tema de Piratas del Caribe|Let it go|Hakuna Matata|Tiburón (película)"
    )),
    Deck("Disney y Pixar", "🏰", Color(0xFF1565C0), w(
        "Mickey Mouse|Minnie|Pato Donald|Goofy|Simba|Timón y Pumba|Scar|Nemo|Dory|Buzz Lightyear|" +
        "Woody|Rayo McQueen|Mate|Wall-E|Sulley|Mike Wazowski|Ratatouille|Up (Carl)|Elsa|Olaf|" +
        "Moana|Maui|Stitch|Aladdín|Genio|Jasmine|Ariel|Úrsula|Bella|Bestia|" +
        "Cenicienta|Blancanieves|Los siete enanitos|Maléfica|Peter Pan|Campanilla|Capitán Garfio|Mulán|Pocahontas|Hércules|" +
        "Rapunzel|Encanto (Mirabel)|Bruno|Coco|Del Revés (Alegría)|Ansiedad (Del Revés 2)|Dumbo|Bambi|El Rey León|La Bella Durmiente"
    )),
    Deck("Superhéroes y villanos", "🦸", Color(0xFF283593), w(
        "Spider-Man|Iron Man|Capitán América|Thor|Hulk|Viuda Negra|Thanos|Loki|Doctor Strange|Black Panther|" +
        "Deadpool|Lobezno|Groot|Rocket|Ant-Man|Bruja Escarlata|Batman|Superman|Wonder Woman|Joker|" +
        "Harley Quinn|Aquaman|Flash|Catwoman|Pingüino|Lex Luthor|Darth Vader|Yoda|Luke Skywalker|Han Solo|" +
        "Chewbacca|Voldemort|Harry Potter|Hermione|Dumbledore|Gollum|Gandalf|Sauron|Hannibal Lecter|Chucky|" +
        "Pennywise|Freddy Krueger|Jack Sparrow|James Bond|Indiana Jones|Terminator|Rocky|Shrek|Minions|Gru"
    )),
    Deck("Famosos internacionales", "🌍", Color(0xFF5D4037), w(
        "Taylor Swift|Beyoncé|Rihanna|Kim Kardashian|Kylie Jenner|Elon Musk|Mark Zuckerberg|Jeff Bezos|Bill Gates|Donald Trump|" +
        "Barack Obama|El Papa|Reina Isabel II|Príncipe Harry|Meghan Markle|Leonardo DiCaprio|Brad Pitt|Angelina Jolie|Johnny Depp|Tom Cruise|" +
        "Zendaya|Tom Holland|Timothée Chalamet|Margot Robbie|Ryan Gosling|Pedro Pascal|Jenna Ortega|Sydney Sweeney|Dwayne Johnson|Will Smith|" +
        "Messi|Cristiano Ronaldo|Neymar|Haaland|LeBron James|Michael Jordan|Usain Bolt|Serena Williams|Mike Tyson|Khaby Lame|" +
        "MrBeast|Kanye West|Justin Bieber|Selena Gomez|Ariana Grande|Lady Gaga|Ed Sheeran|Eminem|Snoop Dogg|Shakira"
    )),
    Deck("Realities y TV", "📡", Color(0xFFF4511E), w(
        "Gran Hermano|GH VIP|La casa de los secretos|Supervivientes|La Isla de las Tentaciones|First Dates|Mujeres y Hombres y Viceversa|El trono|OT|La Voz|" +
        "Factor X|Got Talent|MasterChef|MasterChef Celebrity|Pesadilla en la cocina|Batalla de restaurantes|Cuatro bodas|Casados a primera vista|¿Quién quiere casarse con mi hijo?|Granjero busca esposa|" +
        "Mercedes Milá|Jorge Javier|Paz Padilla|Lydia Lozano|Kiko Matamoros|Belén Esteban|Rocío Carrasco|Telma Ortiz|Tu cara me suena|El Desafío|" +
        "Pasapalabra|El Rosco|Saber y ganar|La ruleta de la suerte|Atrapa un millón|Ahora caigo|El Cazador|Boom!|Grand Prix|El precio justo|" +
        "Telediario|El tiempo|Campanadas|Anuncio de la Lotería|Anuncio de Campofrío|Teletienda|Tarot de madrugada|Sálvame|Deluxe|Cámara oculta"
    )),
    Deck("Mímica (sin hablar)", "🤐", Color(0xFF009688), w(
        "Hacer un huevo frito|Cambiar un pañal|Bañar a un perro|Montar en camello|Ordeñar una vaca|Pelar una cebolla|Tirarse a la piscina|Esquiar|Surfear una ola|Hacer paracaidismo|" +
        "Tocar el piano|Tocar la batería|Dirigir una orquesta|Pintar un cuadro|Hacer un selfie|Bailar reguetón|Bailar sevillanas|Hacer el baile del Fortnite|Patinar sobre hielo|Andar sobre la luna|" +
        "Ser un mimo atrapado|Pasar un control del aeropuerto|Ponerse lentillas|Depilarse|Maquillarse|Afeitarse|Despertarse con resaca|Perder el autobús|Buscar las llaves|Abrir un regalo malo|" +
        "Pisar una caca|Mosquito en la oreja|Comer espaguetis|Comer un limón|Beber algo muy caliente|Cortar el césped|Montar un mueble de IKEA|Hacer la compra|Pelea de almohadas|Tirar los dados|" +
        "Ser un dinosaurio|Ser un robot|Ser un zombi|Ser un gato|Ser un pollo|Ser una estatua|Ser un árbol con viento|Ser un DJ|Ser un torero|Ser un camarero con bandeja"
    )),
)
