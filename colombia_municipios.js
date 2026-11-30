// ============ MUNICIPIOS Y DEPARTAMENTOS DE COLOMBIA (ENVÍOS L-AIR) ============
// Tarifa fija local para Oriente Antioqueño; el resto del país aplica envío contraentrega.
const TARIFA_ORIENTE_ANTIOQUENO = 5000;

const ORIENTE_ANTIOQUENO_MUNICIPIOS = [
  "Rionegro",
  "Marinilla",
  "El Carmen de Viboral",
  "La Ceja",
  "El Retiro",
  "Guarne",
  "El Santuario",
  "San Vicente Ferrer",
  "La Unión",
  "El Peñol",
  "Guatapé",
  "Granada",
  "Cocorná",
  "San Carlos",
  "San Rafael",
  "San Luis",
  "San Francisco",
  "Concepción",
  "Alejandría",
  "Sonsón",
  "Abejorral",
  "Argelia",
  "Nariño"
];

const COLOMBIA_UBICACIONES = {
  "Antioquia": [
    ...ORIENTE_ANTIOQUENO_MUNICIPIOS,
    "Medellín", "Bello", "Envigado", "Itagüí", "Sabaneta", "La Estrella", "Caldas",
    "Copacabana", "Girardota", "Barbosa", "Apartadó", "Turbo", "Carepa", "Chigorodó",
    "Necoclí", "Arboletes", "Caucasia", "El Bagre", "Zaragoza", "Segovia", "Remedios",
    "Amalfi", "Yolombó", "Cisneros", "Santo Domingo", "Santa Rosa de Osos", "Yarumal",
    "Donmatías", "San Pedro de los Milagros", "Entrerríos", "Belmira", "Sopetrán",
    "San Jerónimo", "Santa Fe de Antioquia", "Urrao", "Ciudad Bolívar", "Andes",
    "Jardín", "Jericó", "Fredonia", "Venecia", "Amagá", "Titiribí", "Támesis",
    "La Pintada", "Santa Bárbara", "Puerto Berrío", "Puerto Triunfo", "Puerto Nare",
    "Yondó", "Frontino", "Dabeiba", "Cañasgordas"
  ],
  "Bogotá D.C.": [
    "Bogotá D.C."
  ],
  "Cundinamarca": [
    "Soacha", "Chía", "Zipaquirá", "Facatativá", "Fusagasugá", "Madrid", "Mosquera",
    "Funza", "Cajicá", "Girardot", "Cota", "La Calera", "Sopó", "Tabio", "Tenjo",
    "Tocancipá", "Villeta", "Ubaté", "Sibaté", "El Colegio", "La Mesa", "Anapoima",
    "Ricaurte", "Chocontá", "Guaduas", "Pacho", "Silvania", "Gachancipá", "Nemocón",
    "Subachoque"
  ],
  "Valle del Cauca": [
    "Cali", "Palmira", "Buenaventura", "Tuluá", "Guadalajara de Buga", "Cartago",
    "Jamundí", "Yumbo", "Candelaria", "Florida", "Pradera", "Zarzal", "Sevilla",
    "Caicedonia", "Roldanillo", "Dagua", "La Unión"
  ],
  "Atlántico": [
    "Barranquilla", "Soledad", "Malambo", "Sabanalarga", "Puerto Colombia", "Galapa",
    "Baranoa", "Santo Tomás", "Palmar de Varela", "Luruaco", "Juan de Acosta", "Sabanagrande"
  ],
  "Bolívar": [
    "Cartagena", "Magangué", "Turbaco", "Arjona", "El Carmen de Bolívar",
    "Santa Cruz de Mompox", "María la Baja", "San Juan Nepomuceno", "Clemencia", "Santa Rosa"
  ],
  "Santander": [
    "Bucaramanga", "Floridablanca", "Girón", "Piedecuesta", "Barrancabermeja",
    "San Gil", "Socorro", "Barbosa", "Vélez", "Málaga", "Lebrija", "Rionegro",
    "Sabana de Torres", "Cimitarra", "Puerto Wilches"
  ],
  "Norte de Santander": [
    "Cúcuta", "Ocaña", "Villa del Rosario", "Los Patios", "Pamplona", "Tibú",
    "El Zulia", "Chinácota", "Ábrego"
  ],
  "Boyacá": [
    "Tunja", "Duitama", "Sogamoso", "Chiquinquirá", "Paipa", "Villa de Leyva",
    "Puerto Boyacá", "Moniquirá", "Samacá", "Nobsa", "Garagoa", "Guateque", "Ramiriquí"
  ],
  "Tolima": [
    "Ibagué", "Espinal", "Melgar", "Mariquita", "Honda", "Líbano", "Chaparral",
    "Guamo", "Flandes", "Fresno", "Saldaña", "Ortega", "Purificación"
  ],
  "Huila": [
    "Neiva", "Pitalito", "Garzón", "La Plata", "Campoalegre", "Palermo", "Rivera",
    "Gigante", "San Agustín", "Timaná", "Acevedo"
  ],
  "Caldas": [
    "Manizales", "La Dorada", "Chinchiná", "Villamaría", "Riosucio", "Anserma",
    "Supía", "Aguadas", "Salamina", "Pensilvania", "Manzanares", "Neira"
  ],
  "Risaralda": [
    "Pereira", "Dosquebradas", "Santa Rosa de Cabal", "La Virginia", "Belén de Umbría",
    "Quinchía", "Marsella", "Santuario", "Apía"
  ],
  "Quindío": [
    "Armenia", "Calarcá", "Montenegro", "La Tebaida", "Quimbaya", "Circasia",
    "Filandia", "Salento", "Génova", "Pijao"
  ],
  "Cauca": [
    "Popayán", "Santander de Quilichao", "Puerto Tejada", "El Bordo (Patía)",
    "Piendamó", "Miranda", "Corinto", "Guapi", "Timbío", "Silvia", "Caloto"
  ],
  "Nariño": [
    "Pasto", "Tumaco", "Ipiales", "Túquerres", "La Unión", "Samaniego", "Sandoná",
    "El Charco", "Barbacoas"
  ],
  "Meta": [
    "Villavicencio", "Acacías", "Granada", "Puerto López", "Puerto Gaitán",
    "San Martín", "Cumaral", "Restrepo", "Castilla la Nueva", "Vista Hermosa"
  ],
  "Córdoba": [
    "Montería", "Lorica", "Cereté", "Sahagún", "Montelíbano", "Planeta Rica",
    "Tierralta", "Ciénaga de Oro", "Chinú", "San Pelayo", "Ayapel"
  ],
  "Cesar": [
    "Valledupar", "Aguachica", "Agustín Codazzi", "Bosconia", "Curumaní",
    "La Jagua de Ibirico", "Chimichagua", "El Copey", "Chiriguaná"
  ],
  "Magdalena": [
    "Santa Marta", "Ciénaga", "Fundación", "Zona Bananera", "El Banco", "Plato",
    "Aracataca", "Pivijay"
  ],
  "Sucre": [
    "Sincelejo", "Corozal", "San Marcos", "Santiago de Tolú", "San Onofre",
    "Sampués", "Sincé", "Majagual", "Coveñas"
  ],
  "La Guajira": [
    "Riohacha", "Maicao", "Uribia", "Fonseca", "San Juan del Cesar", "Villanueva",
    "Albania", "Barrancas", "Manaure"
  ],
  "Casanare": [
    "Yopal", "Aguazul", "Villanueva", "Paz de Ariporo", "Tauramena", "Monterrey",
    "Trinidad", "Maní"
  ],
  "Arauca": [
    "Arauca", "Saravena", "Tame", "Arauquita", "Fortul"
  ],
  "Caquetá": [
    "Florencia", "San Vicente del Caguán", "Cartagena del Chairá", "Puerto Rico",
    "El Doncello", "Belén de los Andaquíes"
  ],
  "Putumayo": [
    "Mocoa", "Puerto Asís", "Orito", "La Hormiga (Valle del Guamuez)", "Sibundoy", "Villagarzón"
  ],
  "Chocó": [
    "Quibdó", "Istmina", "Tadó", "Condoto", "Acandí", "Bahía Solano", "Riosucio",
    "Carmen del Darién"
  ],
  "San Andrés y Providencia": [
    "San Andrés", "Providencia"
  ],
  "Guaviare": [
    "San José del Guaviare", "El Retorno", "Calamar", "Miraflores"
  ],
  "Amazonas": [
    "Leticia", "Puerto Nariño"
  ],
  "Vichada": [
    "Puerto Carreño", "Cumaribo", "La Primavera", "Santa Rosalía"
  ],
  "Guainía": [
    "Inírida"
  ],
  "Vaupés": [
    "Mitú"
  ]
};
