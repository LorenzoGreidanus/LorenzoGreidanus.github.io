/* Clubbaas: de reservelijst met spelersnamen (NAMEN[positie].extra in clubbaas-data.js).

   Echte profvoetballers van nu en vroeger, elk op zijn eigen positie. kiesNaam gebruikt ze pas als alle gewone namen (ster en rest) in
   een linie bezet zijn. Tot die tijd verandert er dus niets aan wie welke naam krijgt.
   Ze staan hier en niet in clubbaas-data.js, omdat alleen de server namen uitdeelt: zo wordt de pagina niet zwaarder.
   Voeg alleen achteraan toe. server/test-clubbaas-namen.mjs let op dubbele namen, ook met een ander accent of een andere schrijfwijze. */
import C from "../leermiddelen/clubbaas-data.js";

export const EXTRA = {
  K: [
    "José Luis Chilavert", "David Seaman", "Jens Lehmann", "Francesco Toldo", "Angelo Peruzzi", "Walter Zenga", "Gianluca Pagliuca", "Bodo Illgner",
    "Michel Preud'homme", "Jean-Marie Pfaff", "Vítor Baía", "Shay Given", "Neville Southall", "Peter Shilton", "Ray Clemence", "Pat Jennings",
    "Nigel Martyn", "David James", "Brad Friedel", "Kasey Keller", "Mark Schwarzer", "Jussi Jääskeläinen", "Thomas Sørensen", "Rüştü Reçber",
    "Andoni Zubizarreta", "Santiago Cañizares", "Rogério Ceni", "Jorge Campos", "Faryd Mondragón", "Rinat Dasayev", "Grégory Coupet", "Stanley Menzo",
    "Ed de Goey", "Piet Schrijvers", "Jan Jongbloed", "Jan van Beveren", "Joop Hiele", "Eddy Pieters Graafland", "Henk Timmer", "Ronald Waterreus",
    "Sander Westerveld", "Raimond van der Gouw", "Piet Velthuizen", "Oleksandr Shovkovskyi", "Essam El Hadary"
  ],
  LA: [
    "Stuart Pearce", "Denis Irwin", "Graeme Le Saux", "Nigel Winterburn", "Bixente Lizarazu", "Andreas Brehme", "Christian Ziege", "Antonio Cabrini",
    "Fabio Grosso", "Gianluca Zambrotta", "Branco", "Nílton Santos", "Serginho", "Sylvinho", "Juan Pablo Sorín", "Gabriel Heinze", "Joan Capdevila",
    "José Antonio Camacho", "Sergi Barjuán", "John Arne Riise", "Arthur Numan", "Winston Bogarde", "Jan Heintze", "Adri van Tiggelen",
    "Hugo Hovenkamp", "Urby Emanuelson", "Edson Braafheid", "Miquel Nelom", "Tim de Cler", "Lucas Woudenberg", "Calvin Verdonk", "Christian Fuchs",
    "Yuri Zhirkov", "Taye Taiwo", "Celestine Babayaro", "Benoît Assou-Ekotto", "Wayne Bridge", "Layvin Kurzawa", "Faouzi Ghoulam", "Vincent Candela",
    "Marek Jankulovski", "Jelle Van Damme", "Jordan Lukaku", "Yuto Nagatomo", "Lee Young-pyo", "Cristiano Biraghi", "Diego Laxalt", "Martin Olsson",
    "Ludwig Augustinsson", "Miguel Layún"
  ],
  CV: [
    "Fernando Hierro", "Miguel Ángel Nadal", "Iván Helguera", "Carlos Marchena", "Rafael Márquez", "Lúcio", "Aldair", "Edmílson", "João Miranda",
    "Naldo", "Luisão", "Roberto Ayala", "Walter Samuel", "Oscar Ruggeri", "Mauricio Pochettino", "Diego Lugano", "Iván Córdoba",
    "Alessandro Costacurta", "Pietro Vierchowod", "Ciro Ferrara", "Marco Materazzi", "Andrea Barzagli", "Claudio Gentile", "Angelo Ogbonna",
    "Daniele Rugani", "Jürgen Kohler", "Guido Buchwald", "Robert Huth", "Arne Friedrich", "Neven Subotić", "Martin Keown", "Sol Campbell",
    "Gareth Southgate", "Ledley King", "Jamie Carragher", "Joleon Lescott", "Phil Jones", "Jonny Evans", "Steve Bruce", "Gary Pallister",
    "Alan Hansen", "Daniel Agger", "Martin Škrtel", "Sami Hyypiä", "Olof Mellberg", "William Gallas", "Philippe Mexès", "Frank Leboeuf", "Adil Rami",
    "Jérémy Mathieu", "Fernando Couto", "Ricardo Carvalho", "José Fonte", "Igor Tudor", "Vedran Ćorluka", "Domagoj Vida", "Kamil Glik",
    "Cristian Chivu", "Gheorghe Popescu", "Sokratis Papastathopoulos", "Kostas Manolas", "Ömer Toprak", "Kaan Ayhan", "Kolo Touré", "Eric Bailly",
    "Taribo West", "Joseph Yobo", "Rigobert Song", "Samuel Kuffour", "Lucas Radebe", "Hong Myung-bo", "Maya Yoshida", "Héctor Moreno", "Alexi Lalas",
    "Daniel Van Buyten", "Thomas Vermaelen", "Dedryck Boyata", "Jason Denayer", "Philippe Senderos", "John Heitinga", "André Ooijer",
    "Khalid Boulahrouz", "Wilfred Bouma", "Barry Hulshoff", "Velibor Vasović", "Rinus Israël", "John de Wolf", "Kees van Wonderen", "Patrick Paauwe",
    "Peter Wisgerhof", "Terence Kongolo", "Jan-Arie van der Heijden", "Danilho Doekhi"
  ],
  RA: [
    "Berry van Aerle", "Michael Reiziger", "Mario Melchiot", "Ulrich van Gobbel", "Jan Kromkamp", "Ricardo van Rhijn", "Santiago Arias",
    "Bram van Polen", "Mark van der Maarel", "Lee Dixon", "Phil Neal", "Emmanuel Eboué", "Steve Finnan", "Micah Richards", "Wes Brown",
    "Markus Babbel", "Łukasz Piszczek", "Berti Vogts", "Willy Sagnol", "Mathieu Debuchy", "Míchel Salgado", "Albert Ferrer", "Sergi Roberto",
    "Martín Montoya", "Álvaro Odriozola", "Álvaro Arbeloa", "Andoni Iraola", "Juliano Belletti", "Josimar", "Djalma Santos", "Paulo Ferreira",
    "José Bosingwa", "Cédric Soares", "Christian Panucci", "Giuseppe Bergomi", "Christian Maggio", "Darijo Srna", "Branislav Ivanović",
    "Theodor Gebre Selassie", "Pavel Kadeřábek", "Gökhan Gönül", "Cha Du-ri", "Atsuto Uchida", "Hiroki Sakai", "DeAndre Yedlin",
    "Stephan Lichtsteiner", "Silvan Widmer", "Mikael Lustig", "Thomas Helveg", "Daniel Wass", "Rasmus Kristensen", "Eric Gerets", "Luis Advíncula",
    "Mauricio Isla", "Maxi Pereira"
  ],
  VM: [
    "Dunga", "Mauro Silva", "Gilberto Silva", "Felipe Melo", "Luiz Gustavo", "Fernando Redondo", "Diego Simeone", "Esteban Cambiasso", "Lucas Biglia",
    "Fernando Gago", "Gary Medel", "Daniele De Rossi", "Demetrio Albertini", "Dino Baggio", "Thiago Motta", "Pep Guardiola", "David Albelda",
    "Marcos Senna", "Paulo Sousa", "Costinha", "Danilo Pereira", "Emmanuel Petit", "Jérémy Toulalan", "Paul Ince", "Nicky Butt", "Graeme Souness",
    "Owen Hargreaves", "Scott Parker", "Darren Fletcher", "Scott Brown", "Neil Lennon", "Billy Bremner", "Dietmar Hamann", "Torsten Frings",
    "Steffen Freund", "Sebastian Kehl", "Lars Bender", "Sven Bender", "Alex Song", "Éric Djemba-Djemba", "Michael Essien", "Sulley Muntari",
    "John Obi Mikel", "Sunday Oliseh", "Mahamadou Diarra", "Christian Poulsen", "Thomas Gravesen", "Milan Badelj", "Niko Kovač", "Taras Stepanenko",
    "Grzegorz Krychowiak", "Tugay Kerimoğlu", "Gökhan Inler", "Valon Behrami", "Michael Bradley", "Makoto Hasebe", "Mile Jedinak", "Timmy Simons",
    "Franky Van der Elst", "Demy de Zeeuw", "Hedwiges Maduro", "Paul Bosvelt", "Jan Wouters", "Wout Brama", "Karim El Ahmadi", "Thom Haye",
    "Joris van Overeem"
  ],
  CM: [
    "Toninho Cerezo", "Juninho Pernambucano", "Zé Roberto", "Hernanes", "Juan Sebastián Verón", "Osvaldo Ardiles", "Éver Banega", "Guti",
    "Gaizka Mendieta", "Borja Valero", "Tiago Mendes", "João Moutinho", "Raul Meireles", "Maniche", "Wolfgang Overath", "Bernd Schuster",
    "Stefan Effenberg", "Bernd Schneider", "Nuri Şahin", "Bryan Robson", "David Platt", "Ray Wilkins", "Alan Ball", "Gary McAllister", "Joe Allen",
    "Jermaine Jenas", "Charlie Adam", "Stiliyan Petrov", "Dejan Stanković", "Josef Masopust", "Selçuk İnan", "Stephen Appiah", "Seydou Keita",
    "Kwadwo Asamoah", "Park Ji-sung", "Junichi Inamoto", "Ki Sung-yueng", "Yasuhito Endo", "Andrés Guardado", "Héctor Herrera", "Charles Aránguiz",
    "David Pizarro", "Antonio Conte", "Carlo Ancelotti", "Marco Tardelli", "Claudio Marchisio", "Alberto Aquilani", "Riccardo Montolivo",
    "Stefano Sensi", "Jean Tigana", "Steven Defour", "Marouane Fellaini", "Willy van de Kerkhof", "Arnold Mühren", "Gerrie Mühren", "Erwin Koeman",
    "Wim Jonk", "Richard Witschge", "Denny Landzaat", "Aron Winter", "Marco van Ginkel", "Mark Diemers", "Jan Peters", "Albin Ekdal"
  ],
  AM: [
    "Rui Costa", "Deco", "Pablo Aimar", "Ariel Ortega", "Marcelo Gallardo", "Andrés D'Alessandro", "Enzo Francescoli", "Álvaro Recoba",
    "Carlos Valderrama", "Teófilo Cubillas", "Juan Fernando Quintero", "Alex de Souza", "Diego Ribas", "Ganso", "Rivellino", "Tostão",
    "Gianni Rivera", "Sandro Mazzola", "Gianfranco Zola", "Günter Netzer", "Andreas Möller", "Thomas Häßler", "Mehmet Scholl", "Yıldıray Baştürk",
    "Marko Marin", "Lewis Holtby", "Alain Giresse", "Youri Djorkaeff", "Yoann Gourcuff", "Glenn Hoddle", "Peter Beardsley", "Joe Cole", "Tim Cahill",
    "Stéphane Sessègnon", "Jay-Jay Okocha", "Andrey Arshavin", "Alan Dzagoev", "Robert Prosinečki", "Zvonimir Boban", "Niko Kranjčar",
    "Dragan Stojković", "Dejan Savićević", "Zlatko Zahovič", "Tomáš Rosický", "Vladimír Šmicer", "Patrik Berger", "Zbigniew Boniek",
    "Kazimierz Deyna", "Krasimir Balakov", "Giorgos Karagounis", "Oğuzhan Özyakup", "Yossi Benayoun", "Shunsuke Nakamura", "Landon Donovan",
    "Clint Dempsey", "Giovani dos Santos", "Enzo Scifo", "Jan Ceulemans", "Marc Wilmots", "Juan Carlos Valerón", "Ismaïl Aissati", "Adam Maher",
    "Otman Bakkal"
  ],
  LB: [
    "John Barnes", "Robert Pirès", "Denílson", "Florent Malouda", "Harry Kewell", "Boudewijn Zenden", "Bryan Roy", "Damien Duff",
    "Morten Gamst Pedersen", "Vicente Rodríguez", "Simão Sabrosa", "Diego Perotti", "Steven Pienaar", "Francisco Gento", "Oleg Blokhin",
    "Albert Riera", "Viktor Fischer"
  ],
  RB: [
    "Stanley Matthews", "Jairzinho", "Andrei Kanchelskis", "Karel Poborský", "Finidi George", "Jakub Błaszczykowski", "Joaquín", "Ludovic Giuly",
    "Gerald Vanenburg", "René van de Kerkhof", "Tscheu La Ling", "John van 't Schip", "Steve Coppell", "Freddie Ljungberg", "Bruno Conti",
    "Jesper Grønkjær", "Gaston Taument"
  ],
  SP: [
    "Christian Vieri", "Filippo Inzaghi", "Hernán Crespo", "Rudi Völler", "Oliver Bierhoff", "Iván Zamorano", "Marcelo Salas", "Predrag Mijatović",
    "Jimmy Floyd Hasselbaink", "Henrik Larsson", "Jan Koller", "Anthony Yeboah", "Nwankwo Kanu", "Ian Rush", "Kevin Keegan", "Dwight Yorke",
    "Robbie Fowler", "Wim Kieft", "Ruud Geels", "Willy van der Kuijlen", "John Bosman", "Luc Nilis"
  ]
};
Object.keys(EXTRA).forEach(r => { C.NAMEN[r].extra = EXTRA[r]; });
