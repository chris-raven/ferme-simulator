// Isolation du code du simulateur dans une fonction anonyme exécutée immédiatement
(() => {
  // Activation du mode strict pour éviter les variables globales accidentelles
  'use strict';

  // Clé de sauvegarde incluant le pôle complet Oies (Oie + Jars, Couveuse & Atelier Oies + Graminés 25 kg)
  const STORAGE_KEY = 'ferme_fluide_v34_geese_grass_25kg';
  // Clé de repli historique pour migrer une sauvegarde v33 / v32
  const LEGACY_STORAGE_KEY = 'ferme_fluide_v33_geese_pole';
  const LEGACY_V32_KEY = 'ferme_fluide_v32_barley_energy_base';
  // Nombre maximal d'opérations conservées dans le journal du jour
  const MAX_LEDGER_ENTRIES = 12;
  // Durée d'une journée en jeu (600 secondes = 10 minutes)
  const DAY_SECONDS = 600;
  // Durée d'incubation d'un œuf dans la couveuse (90 secondes)
  const HATCH_SECONDS = 90;
  // Durée d'accouplement bovin (55 secondes)
  const BREEDING_SECONDS = 55;
  // Durée d'accouplement porcin (50 secondes)
  const PIG_BREEDING_SECONDS = 50;
  // Durée d'accouplement femelle + mâle poulailler, canards ou oies (40 secondes)
  const POULTRY_BREEDING_SECONDS = 40;
  // Quantité récoltée par parcelle de culture classique
  const HARVEST_QTY = 30;
  // Quantité de bottes de foin récoltée par parcelle de foin mûre
  const HAY_HARVEST_QTY = 30;
  // Nombre de parcelles dédiées au foin
  const HAY_PLOT_COUNT = 20;
  // Temps de repousse d'une parcelle de foin en secondes
  const HAY_REGROW_SECONDS = 60;
  // Capacité maximale totale du Silo Maïs (maïs brut + ensilage fermenté) en litres
  const CORN_SILO_CAPACITY_L = 20000;
  // Lot de maïs transformé en ensilage par fermentation (en litres)
  const ENSILAGE_BATCH_L = 250;
  // Durée de fermentation d'un lot d'ensilage (en secondes)
  const ENSILAGE_FERMENT_SECONDS = 60;
  // Volume d'ensilage consommé par cycle d'alimentation bovin (en litres)
  const ENSILAGE_FEED_STEP_L = 5;

  // --- PARAMÈTRES D'ORGE (BASE ÉNERGÉTIQUE POLYVALENTE) ---
  const BARLEY_POULTRY_SPEED_MULT = 1.20;
  const BARLEY_CATTLE_SPEED_MULT = 1.15;
  const BARLEY_PIG_SPEED_MULT = 1.15;

  // --- PARAMÈTRES GRAMINÉS OIES (50 € LES 25 KG) ---
  const GOOSE_GRASS_BAG_PRICE = 50;
  const GOOSE_GRASS_BAG_KG = 25;
  const GOOSE_GRASS_SPEED_MULT = 1.15;

  // Bonus de vitesse de croissance / lait / engraissement avec l'ensilage (+25%)
  const ENSILAGE_SPEED_MULT = 1.25;
  // Bonus de vitesse bovins (croissance + lait/engraissement) avec tourteau de colza (+20%)
  const RAPESEED_CATTLE_SPEED_MULT = 1.20;
  // Part de tourteau de colza dans le mélange volailles : 12,5 % (entre 10 % et 15 %)
  const POULTRY_MEAL_SPEED_MULT = 1.15;
  // Part de tourteau de colza dans la ration porcs : 17,5 % (entre 15 % et 20 %)
  const PIG_MEAL_SPEED_MULT = 1.20;
  // Recette du mélange de légumes-racines pour la porcherie (2 carottes + 2 betteraves + 2 pommes de terre = +12 rations)
  const ROOT_MIX_VEG_COST = 2;
  const ROOT_MIX_YIELD = 12;
  // Bonus de vitesse de croissance et d'engraissement des cochons nourris au mélange de légumes-racines (+20%)
  const ROOT_MIX_SPEED_MULT = 1.20;
  // Seuil de remplissage requis pour débloquer l'agrandissement (85 %)
  const UPGRADE_THRESHOLD_RATIO = 0.85;
  // Capacités maximales des huileries, couveuses et ateliers
  const MAX_OIL_MILL_JOBS = 10;
  const MAX_INCUBATOR_SLOTS = 12;
  const MAX_WORKSHOP_JOBS = 10;
  const MAX_DAIRY_JOBS = 10;
  const MAX_CATTLE_WORKSHOP_JOBS = 10;
  const MAX_PIG_WORKSHOP_JOBS = 10;

  // Recettes de pressage de l'Huilerie (Colza -> Huile + Tourteau ; Tournesol -> Huile)
  const OIL_RECIPES = {
    colza: {
      id: 'colza',
      cropId: 'Colza',
      name: 'Huile de Colza + Tourteau',
      emoji: '🌼',
      oilId: 'huile_colza',
      oilName: 'Huile de Colza',
      oilEmoji: '🫗',
      oilSell: 55,
      cropCost: 5,
      oilYield: 4,
      mealYield: 6,
      time: 50
    },
    tournesol: {
      id: 'tournesol',
      cropId: 'Tournesol',
      name: 'Huile de Tournesol',
      emoji: '🌻',
      oilId: 'huile_tournesol',
      oilName: 'Huile de Tournesol',
      oilEmoji: '🌻',
      oilSell: 48,
      cropCost: 5,
      oilYield: 5,
      mealYield: 0,
      time: 45
    }
  };

  // Configuration des 4 paliers d'agrandissement par bâtiment d'élevage
  const BUILDING_TIERS = {
    coop: [
      { tier: 1, capacity: 10, cost: 0, buildTime: 0 },
      { tier: 2, capacity: 20, cost: 350, buildTime: 30 },
      { tier: 3, capacity: 35, cost: 900, buildTime: 35 },
      { tier: 4, capacity: 50, cost: 2000, buildTime: 45 }
    ],
    ducks: [
      { tier: 1, capacity: 10, cost: 0, buildTime: 0 },
      { tier: 2, capacity: 20, cost: 450, buildTime: 30 },
      { tier: 3, capacity: 35, cost: 1150, buildTime: 35 },
      { tier: 4, capacity: 50, cost: 2500, buildTime: 45 }
    ],
    geese: [
      { tier: 1, capacity: 10, cost: 0, buildTime: 0 },
      { tier: 2, capacity: 20, cost: 550, buildTime: 30 },
      { tier: 3, capacity: 35, cost: 1350, buildTime: 35 },
      { tier: 4, capacity: 50, cost: 2900, buildTime: 45 }
    ],
    cattle: [
      { tier: 1, capacity: 10, cost: 0, buildTime: 0 },
      { tier: 2, capacity: 18, cost: 1200, buildTime: 35 },
      { tier: 3, capacity: 28, cost: 2800, buildTime: 40 },
      { tier: 4, capacity: 40, cost: 5500, buildTime: 45 }
    ],
    pigs: [
      { tier: 1, capacity: 10, cost: 0, buildTime: 0 },
      { tier: 2, capacity: 18, cost: 1000, buildTime: 35 },
      { tier: 3, capacity: 28, cost: 2400, buildTime: 40 },
      { tier: 4, capacity: 40, cost: 4800, buildTime: 45 }
    ]
  };

  // Libellés et thèmes visuels des bâtiments évolutifs
  const BUILDING_META = {
    coop: { name: 'Poulailler', unitPlural: 'poules/coqs', accent: 'amber' },
    ducks: { name: 'Enclos Canards', unitPlural: 'canards', accent: 'cyan' },
    geese: { name: 'Enclos Oies', unitPlural: 'oies/jars', accent: 'violet' },
    cattle: { name: 'Étable', unitPlural: 'bovins', accent: 'sky' },
    pigs: { name: 'Porcherie', unitPlural: 'cochons', accent: 'pink' }
  };

  function getBuildingCapacity(buildingKey) {
    const tiers = BUILDING_TIERS[buildingKey] || BUILDING_TIERS.coop;
    const tierNum = Math.max(1, Math.min(tiers.length, Number(state?.buildingTiers?.[buildingKey] || 1)));
    return tiers[tierNum - 1].capacity;
  }

  function getBuildingTier(buildingKey) {
    const tiers = BUILDING_TIERS[buildingKey] || BUILDING_TIERS.coop;
    return Math.max(1, Math.min(tiers.length, Number(state?.buildingTiers?.[buildingKey] || 1)));
  }

  function getUnlockAnimalThreshold(currentCapacity) {
    return Math.ceil(currentCapacity * UPGRADE_THRESHOLD_RATIO);
  }

  const CROPS = {
    radis: { id: 'radis', name: 'Radis', emoji: '🫒', sprout: '🌿', seed: '🌱', cost: 4, sell: 10, time: 60 },
    ble: { id: 'ble', name: 'Blé', emoji: '🍞', sprout: '🌾', seed: '🌱', cost: 8, sell: 20, time: 110 },
    carotte: { id: 'carotte', name: 'Carotte', emoji: '🥕', sprout: '🥬', seed: '🌱', cost: 12, sell: 28, time: 150 },
    Maïs: { id: 'Maïs', name: 'Maïs', emoji: '🌽', sprout: '🌾', seed: '🌱', cost: 6, sell: 20, time: 110 },
    Betterave: { id: 'Betterave', name: 'Betterave', emoji: '🔴', sprout: '🌱', seed: '🌱', cost: 2.70, sell: 15, time: 70 },
    pomme_de_terre: { id: 'pomme_de_terre', name: 'Pomme de terre', emoji: '🥔', sprout: '🌿', seed: '🌱', cost: 3, sell: 16, time: 85 },
    Tournesol: { id: 'Tournesol', name: 'Tournesol', emoji: '🌻', sprout: '🌻', seed: '🌱', cost: 2, sell: 15, time: 70 },
    Colza: { id: 'Colza', name: 'Colza', emoji: '🌼', sprout: '🌼', seed: '🌱', cost: 2, sell: 40, time: 80 },
    Orge: { id: 'Orge', name: 'Orge', emoji: '🌾', sprout: '🌾', seed: '🌱', cost: 1, sell: 10, time: 90 },
    Pissenlit: { id: 'Pissenlit', name: 'Pissenlit', emoji: '🌼', sprout: '🌼', seed: '🌱', cost: 1, sell: 10, time: 90 },
    Trefle: { id: 'Trefle', name: 'Trefle', emoji: '☘️', sprout: '☘️', seed: '🌱', cost: 4.60, sell: 8, time: 90 },
    Avoine: { id: 'Avoine', name: 'Avoine', emoji: '🌾', sprout: '🌾', seed: '🌱', cost: 10, sell: 20, time: 90 },
    Tomate: { id: 'Tomate', name: 'Tomate', emoji: '🍅', sprout: '🍅', seed: '🌱', cost: 1, sell: 15, time: 90 },
    Salade: { id: 'Salade', name: 'Salade', emoji: '🥬', sprout: '🌿', seed: '🌱', cost: 0.99, sell: 10, time: 90 },
    Courgette: { id: 'Courgette', name: 'Courgette', emoji: '🥒', sprout: '🥒', seed: '🌱', cost: 2, sell: 3.50, time: 90},
    Choux: { id: 'Choux', name: 'Choux', emoji: '🥦', sprout: '🥦', seed: '🌱', cost: 1.50, sell: 2.90, time: 90}
  };

  const HENS = {
    rousse: { id: 'rousse', name: 'Poule Rousse', emoji: '🐔', species: 'chicken', role: 'hen', cost: 25, layTime: 80, eggId: 'oeuf_fermier', resale: 22, mult: 1.0 },
    coq: { id: 'coq', name: 'Coq Fermier', emoji: '🦚', species: 'chicken', role: 'rooster', cost: 35, layTime: 0, eggId: null, resale: 32, mult: 1.15 },
    cane: { id: 'cane', name: 'Cane', emoji: '🦆', species: 'duck', role: 'hen', cost: 38, layTime: 95, eggId: 'oeuf_cane', resale: 34, mult: 1.0 },
    canard: { id: 'canard', name: 'Canard Mâle', emoji: '🦢', species: 'duck', role: 'rooster', cost: 42, layTime: 0, eggId: null, resale: 38, mult: 1.15 },
    oie: { id: 'oie', name: 'Oie Fermière', emoji: '🪿', species: 'goose', role: 'hen', cost: 48, layTime: 105, eggId: 'oeuf_oie', resale: 44, mult: 1.0 },
    jars: { id: 'jars', name: 'Jars (Oie Mâle)', emoji: '🦢', species: 'goose', role: 'rooster', cost: 54, layTime: 0, eggId: null, resale: 48, mult: 1.15 }
  };

  const CHICKEN_IDS = ['rousse', 'coq'];
  const DUCK_IDS = ['cane', 'canard'];
  const GOOSE_IDS = ['oie', 'jars'];

  const EGGS = {
    oeuf_fermier: { id: 'oeuf_fermier', name: 'Œuf Fermier', emoji: '🥚', sell: 15, henId: 'rousse', species: 'chicken' },
    oeuf_cane: { id: 'oeuf_cane', name: 'Œuf de Cane', emoji: '🪺', sell: 22, henId: 'cane', species: 'duck' },
    oeuf_oie: { id: 'oeuf_oie', name: 'Œuf d’Oie', emoji: '🥚', sell: 28, henId: 'oie', species: 'goose' }
  };

  const CHICKEN_WORKSHOP_MODES = {
    poulet_entier: { id: 'poulet_entier', species: 'chicken', label: 'Poulet entier fermier', emoji: '🍗', unitKind: 'piece', unitLabel: 'pièce', time: 55, qty: 1, pricePerUnit: 24.0 },
    blancs_poulet: { id: 'blancs_poulet', species: 'chicken', label: 'Blancs / filets de poulet', emoji: '🥩', unitKind: '500g', unitLabel: '500 g', time: 50, qty: 2, pricePerUnit: 12.5 },
    cuisses_pilons_poulet: { id: 'cuisses_pilons_poulet', species: 'chicken', label: 'Cuisses & pilons de poulet', emoji: '🍖', unitKind: 'piece', unitLabel: 'pièce', time: 45, qty: 2, pricePerUnit: 4.5 },
    ailes_poulet: { id: 'ailes_poulet', species: 'chicken', label: 'Ailes de poulet', emoji: '🪽', unitKind: '500g', unitLabel: '500 g', time: 40, qty: 2, pricePerUnit: 4.5 },
    abats_poulet: { id: 'abats_poulet', species: 'chicken', label: 'Foie & gésiers de poulet', emoji: '🫙', unitKind: 'piece', unitLabel: 'pièce', time: 40, qty: 2, pricePerUnit: 2.0 }
  };

  const DUCK_WORKSHOP_MODES = {
    canard_entier_gras: { id: 'canard_entier_gras', species: 'duck', label: 'Canard entier gras', emoji: '🦆', unitKind: 'piece', unitLabel: 'pièce', time: 65, qty: 1, pricePerUnit: 37.0 },
    canard_entier_maigre: { id: 'canard_entier_maigre', species: 'duck', label: 'Canard entier maigre', emoji: '🦢', unitKind: 'piece', unitLabel: 'pièce', time: 60, qty: 1, pricePerUnit: 35.0 },
    cuisses_fraiches: { id: 'cuisses_fraiches', species: 'duck', label: 'Cuisses fraîches', emoji: '🍗', unitKind: 'piece', unitLabel: 'pièce', time: 50, qty: 2, pricePerUnit: 5.0 },
    filets_magrets_frais: { id: 'filets_magrets_frais', species: 'duck', label: 'Filets / magrets frais', emoji: '🥩', unitKind: '500g', unitLabel: '500 g', time: 55, qty: 2, pricePerUnit: 17.5 },
    aiguillettes_canard_frais: { id: 'aiguillettes_canard_frais', species: 'duck', label: 'Aiguillettes de canard frais', emoji: '🍖', unitKind: '500g', unitLabel: '500 g', time: 50, qty: 2, pricePerUnit: 15.0 },
    ailes_canard: { id: 'ailes_canard', species: 'duck', label: 'Ailes', emoji: '🪽', unitKind: '500g', unitLabel: '500 g', time: 45, qty: 2, pricePerUnit: 5.0 },
    gesiers_canard: { id: 'gesiers_canard', species: 'duck', label: 'Gésiers', emoji: '🫙', unitKind: 'piece', unitLabel: 'pièce', time: 45, qty: 2, pricePerUnit: 1.5 },
    coeurs_canard: { id: 'coeurs_canard', species: 'duck', label: 'Cœurs', emoji: '❤️', unitKind: 'piece', unitLabel: 'pièce', time: 45, qty: 2, pricePerUnit: 2.0 }
  };

  const GOOSE_WORKSHOP_MODES = {
    oie_entiere_fermiere: { id: 'oie_entiere_fermiere', species: 'goose', label: 'Oie entière fermière', emoji: '🪿', unitKind: 'piece', unitLabel: 'pièce', time: 70, qty: 1, pricePerUnit: 46.0 },
    filets_magrets_oie: { id: 'filets_magrets_oie', species: 'goose', label: 'Filets / magrets d’oie', emoji: '🥩', unitKind: '500g', unitLabel: '500 g', time: 60, qty: 3, pricePerUnit: 19.0 },
    cuisses_oie: { id: 'cuisses_oie', species: 'goose', label: 'Cuisses d’oie', emoji: '🍗', unitKind: 'piece', unitLabel: 'pièce', time: 55, qty: 2, pricePerUnit: 7.5 },
    aiguillettes_oie: { id: 'aiguillettes_oie', species: 'goose', label: 'Aiguillettes d’oie', emoji: '🍖', unitKind: '500g', unitLabel: '500 g', time: 50, qty: 2, pricePerUnit: 16.5 },
    ailes_oie: { id: 'ailes_oie', species: 'goose', label: 'Ailes d’oie', emoji: '🪽', unitKind: '500g', unitLabel: '500 g', time: 45, qty: 2, pricePerUnit: 6.0 },
    gesiers_foie_oie: { id: 'gesiers_foie_oie', species: 'goose', label: 'Gésiers & foie d’oie', emoji: '🫙', unitKind: 'piece', unitLabel: 'pièce', time: 45, qty: 2, pricePerUnit: 4.5 }
  };

  const ALL_POULTRY_CUTS = {
    ...CHICKEN_WORKSHOP_MODES,
    ...DUCK_WORKSHOP_MODES,
    ...GOOSE_WORKSHOP_MODES
  };

  function getCutCatalogForSpecies(species) {
    if (species === 'duck') return DUCK_WORKSHOP_MODES;
    if (species === 'goose') return GOOSE_WORKSHOP_MODES;
    return CHICKEN_WORKSHOP_MODES;
  }

  function getDefaultCutForSpecies(species) {
    if (species === 'duck') return 'canard_entier_maigre';
    if (species === 'goose') return 'oie_entiere_fermiere';
    return 'cuisses_pilons_poulet';
  }

  function resolveCutForSpecies(species, requestedId) {
    const catalog = getCutCatalogForSpecies(species);
    if (catalog[requestedId]) return requestedId;
    return getDefaultCutForSpecies(species);
  }

  const CATTLE_TYPES = {
    veau_laitier: { id: 'veau_laitier', name: 'Veau Laitier', emoji: '🐮', cost: 55, growTime: 75, growsInto: 'vache_laitiere', cycleTime: 85, producesMilk: false, milkId: 'bidon_lait', meatMult: 1.0 },
    taurillon: { id: 'taurillon', name: 'Taurillon (Jeune Bœuf)', emoji: '🐃', cost: 80, growTime: 80, growsInto: 'boeuf_charolais', cycleTime: 95, producesMilk: false, milkId: null, meatMult: 1.5 },
    vache_laitiere: { id: 'vache_laitiere', name: 'Vache Laitière', emoji: '🐄', cost: 95, growTime: 0, growsInto: null, cycleTime: 85, producesMilk: true, milkId: 'bidon_lait', meatMult: 1.0 },
    boeuf_charolais: { id: 'boeuf_charolais', name: 'Bœuf Charolais', emoji: '🐂', cost: 140, growTime: 0, growsInto: null, cycleTime: 95, producesMilk: false, milkId: null, meatMult: 1.5 }
  };

  const DAIRY_PRODUCTS = {
    bidon_lait: { id: 'bidon_lait', name: 'Bidon de Lait', emoji: '🥛', sell: 20 },
    fromage_fermier: { id: 'fromage_fermier', name: 'Fromage Fermier', emoji: '🧀', sell: 48, milkCost: 2, time: 55 },
    beurre_baratte: { id: 'beurre_baratte', name: 'Beurre Baratté', emoji: '🧈', sell: 40, milkCost: 2, time: 45 },
    creme_fraiche: { id: 'creme_fraiche', name: 'Crème Fraîche', emoji: '🍶', sell: 26, milkCost: 1, time: 35 }
  };

  const CATTLE_WORKSHOP_MODES = {
    steak_hache: { id: 'steak_hache', label: 'Steak haché', emoji: '🥩', time: 55, portions500g: 6, pricePer500g: 16.0 },
    entrecote: { id: 'entrecote', label: 'Entrecôte', emoji: '🍖', time: 65, portions500g: 4, pricePer500g: 25.0 },
    faux_filet: { id: 'faux_filet', label: 'Faux-filet', emoji: '🥓', time: 65, portions500g: 4, pricePer500g: 23.0 },
    roti_boeuf: { id: 'roti_boeuf', label: 'Rôti de bœuf', emoji: '🍗', time: 70, portions500g: 5, pricePer500g: 20.5 },
    bourguignon: { id: 'bourguignon', label: 'Bœuf bourguignon', emoji: '🍲', time: 60, portions500g: 6, pricePer500g: 17.5 },
    pot_au_feu: { id: 'pot_au_feu', label: 'Pot-au-feu', emoji: '🥘', time: 60, portions500g: 6, pricePer500g: 16.5 }
  };

  const PIG_TYPES = {
    porcelet_truie: { id: 'porcelet_truie', name: 'Porcelet (future Truie)', emoji: '🐽', cost: 65, growTime: 65, growsInto: 'truie', cycleTime: 80, meatMult: 1.0 },
    porcelet_verrat: { id: 'porcelet_verrat', name: 'Porcelet (futur Verrat)', emoji: '🐗', cost: 85, growTime: 70, growsInto: 'verrat', cycleTime: 90, meatMult: 1.4 },
    truie: { id: 'truie', name: 'Truie', emoji: '🐷', cost: 110, growTime: 0, growsInto: null, cycleTime: 80, meatMult: 1.0 },
    verrat: { id: 'verrat', name: 'Verrat / Porc Charcutier', emoji: '🐖', cost: 135, growTime: 0, growsInto: null, cycleTime: 90, meatMult: 1.4 }
  };

  const PIG_WORKSHOP_MODES = {
    cotelettes_porc: { id: 'cotelettes_porc', label: 'Côtelettes de porc', emoji: '🥩', time: 50, portions500g: 5, pricePer500g: 14.5 },
    echine: { id: 'echine', label: 'Échine de porc', emoji: '🍖', time: 55, portions500g: 5, pricePer500g: 15.5 },
    travers_porc: { id: 'travers_porc', label: 'Travers de porc', emoji: '🦴', time: 55, portions500g: 4, pricePer500g: 16.0 },
    jambon_porc: { id: 'jambon_porc', label: 'Jambon de porc', emoji: '🥓', time: 75, portions500g: 4, pricePer500g: 19.5 },
    roti_porc: { id: 'roti_porc', label: 'Rôti de porc', emoji: '🍗', time: 65, portions500g: 5, pricePer500g: 17.0 },
    saucisses: { id: 'saucisses', label: 'Saucisses & Chipolatas', emoji: '🌭', time: 55, portions500g: 6, pricePer500g: 15.0 },
    rillettes_porc: { id: 'rillettes_porc', label: 'Rillettes de porc', emoji: '🫙', time: 70, portions500g: 4, pricePer500g: 18.0 },
    pate_campagne: { id: 'pate_campagne', label: 'Pâté de campagne', emoji: '🥧', time: 70, portions500g: 4, pricePer500g: 17.5 }
  };

  function formatPoultryModeQty(modeId, qty) {
    const mode = ALL_POULTRY_CUTS[modeId] || DUCK_WORKSHOP_MODES.canard_entier_maigre;
    if (mode.unitKind === '500g') {
      return formatWeight500g(qty);
    }
    return `${qty} pièce(s)`;
  }

  function formatPoultryUnitPrice(mode) {
    if (mode.unitKind === '500g') {
      return `${euro(mode.pricePerUnit * 2)} / kg (${euro(mode.pricePerUnit)} / 500 g)`;
    }
    return `${euro(mode.pricePerUnit)} / pièce`;
  }

  function normalizeOilJob(job) {
    const recipeId = OIL_RECIPES[job?.recipeId] ? job.recipeId : 'colza';
    const recipe = OIL_RECIPES[recipeId];
    const isDone = Boolean(job?.done);
    return {
      id: job?.id || Date.now() + Math.random(),
      recipeId,
      cropCost: typeof job?.cropCost === 'number' ? job.cropCost : recipe.cropCost,
      oilYield: typeof job?.oilYield === 'number' ? job.oilYield : recipe.oilYield,
      mealYield: typeof job?.mealYield === 'number' ? job.mealYield : recipe.mealYield,
      progress: isDone ? 100 : (typeof job?.progress === 'number' ? job.progress : 0),
      done: isDone
    };
  }

  function normalizeHayPlot(hp, idx) {
    return {
      id: idx,
      progress: typeof hp?.progress === 'number' && !Number.isNaN(hp.progress)
        ? Math.max(0, Math.min(100, hp.progress))
        : 0
    };
  }

  function normalizeBirdForSpecies(b, allowedIds, fallbackId) {
    const legacyReady = b && b.readyEgg ? 1 : 0;
    const readyEggs = typeof b?.readyEggs === 'number' ? b.readyEggs : legacyReady;
    const rawType = b?.typeId === 'soie' ? 'cane' : b?.typeId;
    const typeId = allowedIds.includes(rawType) ? rawType : fallbackId;
    const isRooster = HENS[typeId].role === 'rooster';
    return {
      id: b?.id || Date.now() + Math.random(),
      typeId,
      progress: isRooster ? 0 : (typeof b?.progress === 'number' ? b.progress : 0),
      readyEggs: isRooster ? 0 : readyEggs,
      usedBarley: Boolean(b?.usedBarley),
      usedMealMix: Boolean(b?.usedMealMix),
      usedGrass: Boolean(b?.usedGrass)
    };
  }

  function normalizeIncubatorSlotForSpecies(slot, species) {
    const defaultBirdId = species === 'duck' ? 'cane' : (species === 'goose' ? 'oie' : 'rousse');
    const defaultEggId = species === 'duck' ? 'oeuf_cane' : (species === 'goose' ? 'oeuf_oie' : 'oeuf_fermier');
    const birdId = HENS[slot?.henTypeId] && HENS[slot.henTypeId].species === species
      ? slot.henTypeId
      : defaultBirdId;
    const eggId = EGGS[slot?.eggId] && EGGS[slot.eggId].species === species
      ? slot.eggId
      : defaultEggId;
    const hatched = Boolean(slot?.hatched);
    return {
      id: slot?.id || Date.now() + Math.random(),
      eggId,
      henTypeId: birdId,
      progress: hatched ? 100 : (typeof slot?.progress === 'number' ? slot.progress : 0),
      hatched
    };
  }

  function normalizeWorkshopJobForSpecies(job, species) {
    const isDone = Boolean(job?.done);
    const defaultBirdId = species === 'duck' ? 'cane' : (species === 'goose' ? 'oie' : 'rousse');
    const rawBird = job?.henTypeId === 'soie' ? 'cane' : job?.henTypeId;
    const birdId = HENS[rawBird] && HENS[rawBird].species === species ? rawBird : defaultBirdId;
    const modeId = resolveCutForSpecies(species, job?.modeId);
    return {
      id: job?.id || Date.now() + Math.random(),
      henTypeId: birdId,
      modeId,
      progress: isDone ? 100 : (typeof job?.progress === 'number' ? job.progress : 0),
      done: isDone,
      waitingSelection: isDone ? false : (typeof job?.waitingSelection === 'boolean' ? job.waitingSelection : true)
    };
  }

  function normalizeCattle(c) {
    const typeId = CATTLE_TYPES[c?.typeId] ? c.typeId : 'vache_laitiere';
    const def = CATTLE_TYPES[typeId];
    return {
      id: c?.id || Date.now() + Math.random(),
      typeId,
      growth: typeof c?.growth === 'number' ? c.growth : (def.growTime > 0 ? 0 : 100),
      progress: typeof c?.progress === 'number' ? c.progress : 0,
      readyMilk: typeof c?.readyMilk === 'number' ? c.readyMilk : 0,
      fatteningLevel: typeof c?.fatteningLevel === 'number' ? c.fatteningLevel : 0,
      rationActive: typeof c?.rationActive === 'string' ? c.rationActive : null,
      fedWithSilage: Boolean(c?.fedWithSilage),
      fedWithBarley: Boolean(c?.fedWithBarley),
      fedWithMeal: Boolean(c?.fedWithMeal)
    };
  }

  function normalizeCattleWorkshopJob(job) {
    const isDone = Boolean(job?.done);
    return {
      id: job?.id || Date.now() + Math.random(),
      cattleTypeId: CATTLE_TYPES[job?.cattleTypeId] ? job.cattleTypeId : 'boeuf_charolais',
      fatteningLevel: typeof job?.fatteningLevel === 'number' ? job.fatteningLevel : 0,
      modeId: CATTLE_WORKSHOP_MODES[job?.modeId] ? job.modeId : 'steak_hache',
      progress: isDone ? 100 : (typeof job?.progress === 'number' ? job.progress : 0),
      done: isDone,
      waitingSelection: isDone ? false : (typeof job?.waitingSelection === 'boolean' ? job.waitingSelection : true)
    };
  }

  function normalizePig(p) {
    const typeId = PIG_TYPES[p?.typeId] ? p.typeId : 'truie';
    const def = PIG_TYPES[typeId];
    return {
      id: p?.id || Date.now() + Math.random(),
      typeId,
      growth: typeof p?.growth === 'number' ? p.growth : (def.growTime > 0 ? 0 : 100),
      progress: typeof p?.progress === 'number' ? p.progress : 0,
      fatteningLevel: typeof p?.fatteningLevel === 'number' ? p.fatteningLevel : 0,
      rationActive: typeof p?.rationActive === 'string' ? p.rationActive : null,
      fedWithRoots: Boolean(p?.fedWithRoots),
      fedWithBarley: Boolean(p?.fedWithBarley),
      fedWithMeal: Boolean(p?.fedWithMeal)
    };
  }

  function normalizePigWorkshopJob(job) {
    const isDone = Boolean(job?.done);
    return {
      id: job?.id || Date.now() + Math.random(),
      pigTypeId: PIG_TYPES[job?.pigTypeId] ? job.pigTypeId : 'verrat',
      fatteningLevel: typeof job?.fatteningLevel === 'number' ? job.fatteningLevel : 0,
      modeId: PIG_WORKSHOP_MODES[job?.modeId] ? job.modeId : 'cotelettes_porc',
      progress: isDone ? 100 : (typeof job?.progress === 'number' ? job.progress : 0),
      done: isDone,
      waitingSelection: isDone ? false : (typeof job?.waitingSelection === 'boolean' ? job.waitingSelection : true)
    };
  }

  function normalizeBuildingUpgradeJob(job, buildingKey) {
    if (!job || typeof job !== 'object') return null;
    const tiers = BUILDING_TIERS[buildingKey] || BUILDING_TIERS.coop;
    const targetTier = Number(job.targetTier);
    const tierDef = tiers.find((t) => t.tier === targetTier);
    if (!tierDef || tierDef.buildTime <= 0) return null;
    return {
      targetTier: tierDef.tier,
      targetCapacity: tierDef.capacity,
      buildTime: tierDef.buildTime,
      progress: typeof job.progress === 'number' && !Number.isNaN(job.progress)
        ? Math.max(0, Math.min(100, job.progress))
        : 0
    };
  }

  function createInitialState() {
    return {
      cash: 50000,
      day: 1,
      dayElapsed: 0,
      speed: 1,
      selectedSeed: 'Orge',
      showPlots: false,
      showHayPlots: false,
      showOilMillPole: false,
      showPoultryPole: false,
      showDucksPole: false,
      showGeesePole: false,
      showCattlePole: false,
      showPigPole: false,
      showShop: false,
      buildingTiers: { coop: 1, ducks: 1, geese: 1, cattle: 1, pigs: 1 },
      buildingUpgrades: { coop: null, ducks: null, geese: null, cattle: null, pigs: null },
      dailyIncome: 0,
      dailyExpense: 0,
      ledger: [],
      barleyStock: 40,
      useBarleyForPoultry: true,
      useBarleyForCattle: true,
      useBarleyForPigs: true,
      rapeseedMealStock: 10,
      useMealForCattle: true,
      useMealForPoultry: true,
      useMealForPigs: true,
      oilMillJobs: [],
      autoFeed: false,
      feedStock: 30,
      autoDuckFeed: false,
      duckFeedStock: 30,
      autoGooseFeed: false,
      gooseFeedStock: 30,
      gooseGrassStockKg: 0,
      gooseGrassBagsBought: 0,
      autoHay: false,
      hayStock: 40,
      cattleDietMode: 'auto',
      autoSwill: false,
      swillStock: 30,
      rootMixStock: 0,
      pigDietMode: 'auto',
      cornSiloLiters: 0,
      silageReadyLiters: 0,
      ensilageJob: null,
      poultryBreedTarget: 'rousse',
      poultryBreedingJob: null,
      duckBreedTarget: 'cane',
      duckBreedingJob: null,
      gooseBreedTarget: 'oie',
      gooseBreedingJob: null,
      breedTarget: 'veau_laitier',
      breedingJob: null,
      pigBreedTarget: 'porcelet_truie',
      pigBreedingJob: null,
      seeds: { radis: 5, ble: 3, carotte: 3, Maïs: 5, Betterave: 3, pomme_de_terre: 3, Tournesol: 4, Colza: 4, Orge: 6, Pissenlit: 2, Trefle: 2, Avoine: 2 },
      barn: { oeuf_fermier: 2, oeuf_cane: 1, oeuf_oie: 1, Colza: 10, Tournesol: 10 },
      market: {},
      plots: Array.from({ length: 20 }, (_, i) => ({
        id: i,
        unlocked: i < 6,
        unlockCost: 40 + i * 25,
        cropId: null,
        progress: 0,
        watered: false
      })),
      hayPlots: Array.from({ length: HAY_PLOT_COUNT }, (_, i) => ({
        id: i,
        progress: 0
      })),
      coopUnlocked: true,
      hens: [
        { id: 1, typeId: 'rousse', progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false },
        { id: 2, typeId: 'coq', progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false }
      ],
      ducks: [
        { id: 3, typeId: 'cane', progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false },
        { id: 4, typeId: 'canard', progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false }
      ],
      geese: [
        { id: 5, typeId: 'oie', progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false },
        { id: 6, typeId: 'jars', progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false }
      ],
      incubator: [],
      duckIncubator: [],
      gooseIncubator: [],
      workshop: [],
      duckWorkshop: [],
      gooseWorkshop: [],
      cattle: [
        { id: 101, typeId: 'vache_laitiere', growth: 100, progress: 0, readyMilk: 0, fatteningLevel: 0, rationActive: null, fedWithSilage: false, fedWithBarley: false, fedWithMeal: false },
        { id: 102, typeId: 'boeuf_charolais', growth: 100, progress: 0, readyMilk: 0, fatteningLevel: 0, rationActive: null, fedWithSilage: false, fedWithBarley: false, fedWithMeal: false }
      ],
      dairyJobs: [],
      cattleWorkshop: [],
      pigs: [
        { id: 201, typeId: 'truie', growth: 100, progress: 0, fatteningLevel: 0, rationActive: null, fedWithRoots: false, fedWithBarley: false, fedWithMeal: false },
        { id: 202, typeId: 'verrat', growth: 100, progress: 0, fatteningLevel: 0, rationActive: null, fedWithRoots: false, fedWithBarley: false, fedWithMeal: false }
      ],
      pigWorkshop: []
    };
  }

  let state = loadState();
  let statusTimer = null;

  function spendCash(amount, label) {
    const val = Number(amount || 0);
    if (val <= 0) return;
    state.cash -= val;
    state.dailyExpense = (state.dailyExpense || 0) + val;
    if (!Array.isArray(state.ledger)) state.ledger = [];
    state.ledger.unshift({
      type: 'expense',
      label,
      amount: val,
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    });
    if (state.ledger.length > MAX_LEDGER_ENTRIES) {
      state.ledger.length = MAX_LEDGER_ENTRIES;
    }
    saveState();
  }

  function earnCash(amount, label) {
    const val = Number(amount || 0);
    if (val <= 0) return;
    state.cash += val;
    state.dailyIncome = (state.dailyIncome || 0) + val;
    if (!Array.isArray(state.ledger)) state.ledger = [];
    state.ledger.unshift({
      type: 'income',
      label,
      amount: val,
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    });
    if (state.ledger.length > MAX_LEDGER_ENTRIES) {
      state.ledger.length = MAX_LEDGER_ENTRIES;
    }
    saveState();
  }

  function resetDailyLedgerForNewDay() {
    state.dailyIncome = 0;
    state.dailyExpense = 0;
    state.ledger = [];
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
        || localStorage.getItem(LEGACY_STORAGE_KEY)
        || localStorage.getItem(LEGACY_V32_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      const base = createInitialState();
      const cornLiters = typeof parsed.cornSiloLiters === 'number' && !Number.isNaN(parsed.cornSiloLiters)
        ? Math.max(0, parsed.cornSiloLiters)
        : base.cornSiloLiters;
      const silageLiters = typeof parsed.silageReadyLiters === 'number' && !Number.isNaN(parsed.silageReadyLiters)
        ? Math.max(0, parsed.silageReadyLiters)
        : base.silageReadyLiters;

      const rawHayPlots = Array.isArray(parsed.hayPlots) ? parsed.hayPlots : base.hayPlots;
      const normalizedHayPlots = Array.from({ length: HAY_PLOT_COUNT }, (_, i) =>
        normalizeHayPlot(rawHayPlots[i], i)
      );

      const normalizedHens = Array.isArray(parsed.hens)
        ? parsed.hens.map((b) => normalizeBirdForSpecies(b, CHICKEN_IDS, 'rousse'))
        : base.hens;

      const normalizedDucks = Array.isArray(parsed.ducks)
        ? parsed.ducks.map((b) => normalizeBirdForSpecies(b, DUCK_IDS, 'cane'))
        : base.ducks;

      const normalizedGeese = Array.isArray(parsed.geese)
        ? parsed.geese.map((b) => normalizeBirdForSpecies(b, GOOSE_IDS, 'oie'))
        : base.geese;

      const rawInc = Array.isArray(parsed.incubator) ? parsed.incubator : [];
      const rawDuckInc = Array.isArray(parsed.duckIncubator) ? parsed.duckIncubator : [];
      const rawGooseInc = Array.isArray(parsed.gooseIncubator) ? parsed.gooseIncubator : [];

      const chickenIncubator = [
        ...rawInc.filter((s) => !DUCK_IDS.includes(s?.henTypeId) && !GOOSE_IDS.includes(s?.henTypeId) && s?.eggId !== 'oeuf_cane' && s?.eggId !== 'oeuf_oie'),
        ...rawDuckInc.filter((s) => CHICKEN_IDS.includes(s?.henTypeId) || s?.eggId === 'oeuf_fermier')
      ]
        .slice(0, MAX_INCUBATOR_SLOTS)
        .map((s) => normalizeIncubatorSlotForSpecies(s, 'chicken'));

      const duckIncubator = [
        ...rawDuckInc.filter((s) => DUCK_IDS.includes(s?.henTypeId) || s?.eggId === 'oeuf_cane'),
        ...rawInc.filter((s) => DUCK_IDS.includes(s?.henTypeId) || s?.eggId === 'oeuf_cane')
      ]
        .slice(0, MAX_INCUBATOR_SLOTS)
        .map((s) => normalizeIncubatorSlotForSpecies(s, 'duck'));

      const gooseIncubator = rawGooseInc
        .slice(0, MAX_INCUBATOR_SLOTS)
        .map((s) => normalizeIncubatorSlotForSpecies(s, 'goose'));

      const rawWs = Array.isArray(parsed.workshop) ? parsed.workshop : [];
      const rawDuckWs = Array.isArray(parsed.duckWorkshop) ? parsed.duckWorkshop : [];
      const rawGooseWs = Array.isArray(parsed.gooseWorkshop) ? parsed.gooseWorkshop : [];

      const chickenWorkshop = [
        ...rawWs.filter((j) => !DUCK_IDS.includes(j?.henTypeId) && !GOOSE_IDS.includes(j?.henTypeId) && j?.henTypeId !== 'soie' && !DUCK_WORKSHOP_MODES[j?.modeId] && !GOOSE_WORKSHOP_MODES[j?.modeId]),
        ...rawDuckWs.filter((j) => CHICKEN_IDS.includes(j?.henTypeId) || Boolean(CHICKEN_WORKSHOP_MODES[j?.modeId]))
      ]
        .slice(0, MAX_WORKSHOP_JOBS)
        .map((j) => normalizeWorkshopJobForSpecies(j, 'chicken'));

      const duckWorkshop = [
        ...rawDuckWs.filter((j) => DUCK_IDS.includes(j?.henTypeId) || j?.henTypeId === 'soie' || Boolean(DUCK_WORKSHOP_MODES[j?.modeId])),
        ...rawWs.filter((j) => DUCK_IDS.includes(j?.henTypeId) || j?.henTypeId === 'soie' || Boolean(DUCK_WORKSHOP_MODES[j?.modeId]))
      ]
        .slice(0, MAX_WORKSHOP_JOBS)
        .map((j) => normalizeWorkshopJobForSpecies(j, 'duck'));

      const gooseWorkshop = rawGooseWs
        .slice(0, MAX_WORKSHOP_JOBS)
        .map((j) => normalizeWorkshopJobForSpecies(j, 'goose'));

      const rawTiers = parsed.buildingTiers || {};
      const normalizedTiers = {
        coop: Math.max(1, Math.min(BUILDING_TIERS.coop.length, Number(rawTiers.coop) || 1)),
        ducks: Math.max(1, Math.min(BUILDING_TIERS.ducks.length, Number(rawTiers.ducks) || 1)),
        geese: Math.max(1, Math.min(BUILDING_TIERS.geese.length, Number(rawTiers.geese) || 1)),
        cattle: Math.max(1, Math.min(BUILDING_TIERS.cattle.length, Number(rawTiers.cattle) || 1)),
        pigs: Math.max(1, Math.min(BUILDING_TIERS.pigs.length, Number(rawTiers.pigs) || 1))
      };

      const rawUpgrades = parsed.buildingUpgrades || {};
      const normalizedUpgrades = {
        coop: normalizeBuildingUpgradeJob(rawUpgrades.coop, 'coop'),
        ducks: normalizeBuildingUpgradeJob(rawUpgrades.ducks, 'ducks'),
        geese: normalizeBuildingUpgradeJob(rawUpgrades.geese, 'geese'),
        cattle: normalizeBuildingUpgradeJob(rawUpgrades.cattle, 'cattle'),
        pigs: normalizeBuildingUpgradeJob(rawUpgrades.pigs, 'pigs')
      };

      const rawOilJobs = Array.isArray(parsed.oilMillJobs) ? parsed.oilMillJobs : [];
      const normalizedOilJobs = rawOilJobs.slice(0, MAX_OIL_MILL_JOBS).map(normalizeOilJob);

      const mergedBarn = { ...(parsed.barn || {}) };
      const initialBarleyFromBarn = typeof mergedBarn.Orge === 'number' && mergedBarn.Orge > 0 ? mergedBarn.Orge : 0;
      if (initialBarleyFromBarn > 0) delete mergedBarn.Orge;

      const resolvedBarleyStock = typeof parsed.barleyStock === 'number' && !Number.isNaN(parsed.barleyStock)
        ? Math.max(0, parsed.barleyStock + initialBarleyFromBarn)
        : Math.max(0, base.barleyStock + initialBarleyFromBarn);

      return {
        ...base,
        ...parsed,
        buildingTiers: normalizedTiers,
        buildingUpgrades: normalizedUpgrades,
        cash: typeof parsed.cash === 'number' && !Number.isNaN(parsed.cash) ? parsed.cash : base.cash,
        dailyIncome: typeof parsed.dailyIncome === 'number' && !Number.isNaN(parsed.dailyIncome) ? parsed.dailyIncome : 0,
        dailyExpense: typeof parsed.dailyExpense === 'number' && !Number.isNaN(parsed.dailyExpense) ? parsed.dailyExpense : 0,
        ledger: Array.isArray(parsed.ledger) ? parsed.ledger.slice(0, MAX_LEDGER_ENTRIES) : [],
        barleyStock: resolvedBarleyStock,
        useBarleyForPoultry: typeof parsed.useBarleyForPoultry === 'boolean' ? parsed.useBarleyForPoultry : true,
        useBarleyForCattle: typeof parsed.useBarleyForCattle === 'boolean' ? parsed.useBarleyForCattle : true,
        useBarleyForPigs: typeof parsed.useBarleyForPigs === 'boolean' ? parsed.useBarleyForPigs : true,
        rapeseedMealStock: typeof parsed.rapeseedMealStock === 'number' && !Number.isNaN(parsed.rapeseedMealStock)
          ? Math.max(0, parsed.rapeseedMealStock)
          : base.rapeseedMealStock,
        useMealForCattle: typeof parsed.useMealForCattle === 'boolean' ? parsed.useMealForCattle : true,
        useMealForPoultry: typeof parsed.useMealForPoultry === 'boolean' ? parsed.useMealForPoultry : true,
        useMealForPigs: typeof parsed.useMealForPigs === 'boolean' ? parsed.useMealForPigs : true,
        oilMillJobs: normalizedOilJobs,
        autoDuckFeed: typeof parsed.autoDuckFeed === 'boolean' ? parsed.autoDuckFeed : false,
        duckFeedStock: typeof parsed.duckFeedStock === 'number' && !Number.isNaN(parsed.duckFeedStock) ? Math.max(0, parsed.duckFeedStock) : 30,
        autoGooseFeed: typeof parsed.autoGooseFeed === 'boolean' ? parsed.autoGooseFeed : false,
        gooseFeedStock: typeof parsed.gooseFeedStock === 'number' && !Number.isNaN(parsed.gooseFeedStock) ? Math.max(0, parsed.gooseFeedStock) : 30,
        gooseGrassStockKg: typeof parsed.gooseGrassStockKg === 'number' && !Number.isNaN(parsed.gooseGrassStockKg)
          ? Math.max(0, parsed.gooseGrassStockKg)
          : 0,
        gooseGrassBagsBought: typeof parsed.gooseGrassBagsBought === 'number' && !Number.isNaN(parsed.gooseGrassBagsBought)
          ? Math.max(0, parsed.gooseGrassBagsBought)
          : 0,
        rootMixStock: typeof parsed.rootMixStock === 'number' && !Number.isNaN(parsed.rootMixStock) ? Math.max(0, parsed.rootMixStock) : 0,
        pigDietMode: ['auto', 'roots', 'swill'].includes(parsed.pigDietMode) ? parsed.pigDietMode : 'auto',
        cornSiloLiters: cornLiters,
        silageReadyLiters: silageLiters,
        ensilageJob: parsed.ensilageJob || null,
        cattleDietMode: ['auto', 'silage', 'hay'].includes(parsed.cattleDietMode) ? parsed.cattleDietMode : 'auto',
        poultryBreedTarget: CHICKEN_IDS.includes(parsed.poultryBreedTarget) ? parsed.poultryBreedTarget : 'rousse',
        poultryBreedingJob: parsed.poultryBreedingJob || null,
        duckBreedTarget: DUCK_IDS.includes(parsed.duckBreedTarget) ? parsed.duckBreedTarget : 'cane',
        duckBreedingJob: parsed.duckBreedingJob || null,
        gooseBreedTarget: GOOSE_IDS.includes(parsed.gooseBreedTarget) ? parsed.gooseBreedTarget : 'oie',
        gooseBreedingJob: parsed.gooseBreedingJob || null,
        breedTarget: parsed.breedTarget === 'taurillon' ? 'taurillon' : 'veau_laitier',
        breedingJob: parsed.breedingJob || null,
        pigBreedTarget: parsed.pigBreedTarget === 'porcelet_verrat' ? 'porcelet_verrat' : 'porcelet_truie',
        pigBreedingJob: parsed.pigBreedingJob || null,
        showPlots: typeof parsed.showPlots === 'boolean' ? parsed.showPlots : false,
        showHayPlots: typeof parsed.showHayPlots === 'boolean' ? parsed.showHayPlots : false,
        showOilMillPole: typeof parsed.showOilMillPole === 'boolean' ? parsed.showOilMillPole : false,
        showPoultryPole: typeof parsed.showPoultryPole === 'boolean' ? parsed.showPoultryPole : false,
        showDucksPole: typeof parsed.showDucksPole === 'boolean' ? parsed.showDucksPole : false,
        showGeesePole: typeof parsed.showGeesePole === 'boolean' ? parsed.showGeesePole : false,
        showCattlePole: typeof parsed.showCattlePole === 'boolean' ? parsed.showCattlePole : false,
        showPigPole: typeof parsed.showPigPole === 'boolean' ? parsed.showPigPole : false,
        showShop: typeof parsed.showShop === 'boolean' ? parsed.showShop : false,
        seeds: { ...base.seeds, ...(parsed.seeds || {}) },
        barn: mergedBarn,
        market: { ...(parsed.market || {}) },
        hayPlots: normalizedHayPlots,
        hens: normalizedHens,
        ducks: normalizedDucks,
        geese: normalizedGeese,
        incubator: chickenIncubator,
        duckIncubator,
        gooseIncubator,
        workshop: chickenWorkshop,
        duckWorkshop,
        gooseWorkshop,
        cattle: Array.isArray(parsed.cattle) ? parsed.cattle.map(normalizeCattle) : base.cattle,
        dairyJobs: Array.isArray(parsed.dairyJobs) ? parsed.dairyJobs : [],
        cattleWorkshop: Array.isArray(parsed.cattleWorkshop) ? parsed.cattleWorkshop.map(normalizeCattleWorkshopJob) : [],
        pigs: Array.isArray(parsed.pigs) ? parsed.pigs.map(normalizePig) : base.pigs,
        pigWorkshop: Array.isArray(parsed.pigWorkshop) ? parsed.pigWorkshop.map(normalizePigWorkshopJob) : []
      };
    } catch {
      return createInitialState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  function euro(n) {
    const formatted = Number(n || 0).toFixed(2).replace('.', ',');
    const parts = formatted.split(',');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return parts.join(',') + ' €';
  }

  function formatWeight500g(portions500g) {
    const grams = portions500g * 500;
    if (grams >= 1000) {
      const kg = (grams / 1000).toString().replace('.', ',');
      return `${kg} kg (${portions500g}×500g)`;
    }
    return `${grams} g (1×500g)`;
  }

  function getTotalSiloUsedLiters() {
    const fermentingL = state.ensilageJob ? (state.ensilageJob.liters || ENSILAGE_BATCH_L) : 0;
    return (state.cornSiloLiters || 0) + (state.silageReadyLiters || 0) + fermentingL;
  }

  function notify(msg, tone = 'info') {
    const box = document.getElementById('statusBox');
    if (!box) return;
    box.textContent = msg;
    box.className = 'rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-semibold border ' + (
      tone === 'error'
        ? 'bg-rose-50 border-rose-300 text-rose-900'
        : tone === 'success'
        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
        : 'bg-amber-50 border-amber-300 text-amber-900'
    );
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => box.classList.add('hidden'), 3000);
  }

  function tryConsumeBarley(targetGroup) {
    if ((state.barleyStock || 0) <= 0) return false;
    if (targetGroup === 'poultry' && !state.useBarleyForPoultry) return false;
    if (targetGroup === 'cattle' && !state.useBarleyForCattle) return false;
    if (targetGroup === 'pigs' && !state.useBarleyForPigs) return false;

    state.barleyStock -= 1;
    return true;
  }

  function tryConsumeRapeseedMeal(targetGroup) {
    if ((state.rapeseedMealStock || 0) <= 0) return false;
    if (targetGroup === 'cattle' && !state.useMealForCattle) return false;
    if (targetGroup === 'poultry' && !state.useMealForPoultry) return false;
    if (targetGroup === 'pigs' && !state.useMealForPigs) return false;

    state.rapeseedMealStock -= 1;
    return true;
  }

  function startOilPressing(recipeId) {
    const recipe = OIL_RECIPES[recipeId];
    if (!recipe) return;

    if (state.oilMillJobs.length >= MAX_OIL_MILL_JOBS) {
      return notify(`L’Huilerie est pleine (${MAX_OIL_MILL_JOBS} presses max en cours).`, 'error');
    }

    const availCrop = state.barn[recipe.cropId] || 0;
    if (availCrop < recipe.cropCost) {
      return notify(
        `Il faut ${recipe.cropCost} ${CROPS[recipe.cropId]?.name || recipe.cropId} en grange (stock actuel : ${availCrop}).`,
        'error'
      );
    }

    state.barn[recipe.cropId] -= recipe.cropCost;
    if (state.barn[recipe.cropId] <= 0) delete state.barn[recipe.cropId];

    state.oilMillJobs.push({
      id: Date.now() + Math.random(),
      recipeId: recipe.id,
      cropCost: recipe.cropCost,
      oilYield: recipe.oilYield,
      mealYield: recipe.mealYield,
      progress: 0,
      done: false
    });

    const mealMsg = recipe.mealYield > 0 ? ` + ${recipe.mealYield} Tourteau de Colza` : '';
    notify(`Pressage lancé : ${recipe.oilName}${mealMsg} (${recipe.time} s) !`, 'success');
    renderStructure();
    saveState();
  }

  function collectOilMillJob(jobIndex) {
    const job = state.oilMillJobs[jobIndex];
    if (!job || !job.done) return;
    const recipe = OIL_RECIPES[job.recipeId] || OIL_RECIPES.colza;

    state.barn[recipe.oilId] = (state.barn[recipe.oilId] || 0) + job.oilYield;
    if (job.mealYield > 0) {
      state.rapeseedMealStock = (state.rapeseedMealStock || 0) + job.mealYield;
    }

    const mealText = job.mealYield > 0 ? ` et +${job.mealYield} Tourteau de Colza` : '';
    notify(`+${job.oilYield} ${recipe.oilName} en grange${mealText} !`, 'success');
    state.oilMillJobs.splice(jobIndex, 1);
    renderStructure();
    saveState();
  }

  function startBuildingUpgrade(buildingKey) {
    const tiers = BUILDING_TIERS[buildingKey];
    const meta = BUILDING_META[buildingKey];
    if (!tiers || !meta) return;

    if (state.buildingUpgrades[buildingKey]) {
      return notify(`Un chantier d’agrandissement est déjà en cours pour : ${meta.name}.`, 'info');
    }

    const currentTier = getBuildingTier(buildingKey);
    if (currentTier >= tiers.length) {
      return notify(`${meta.name} est déjà au palier maximal (Palier ${tiers.length}).`, 'info');
    }

    const currentCapacity = getBuildingCapacity(buildingKey);
    const currentCount = buildingKey === 'coop'
      ? state.hens.length
      : buildingKey === 'ducks'
      ? state.ducks.length
      : buildingKey === 'geese'
      ? state.geese.length
      : buildingKey === 'cattle'
      ? state.cattle.length
      : state.pigs.length;

    const requiredCount = getUnlockAnimalThreshold(currentCapacity);
    if (currentCount < requiredCount) {
      return notify(
        `Il faut au moins ${requiredCount} / ${currentCapacity} ${meta.unitPlural} (85 %) pour débloquer l’agrandissement.`,
        'error'
      );
    }

    const nextTierDef = tiers[currentTier];
    if (state.cash < nextTierDef.cost) {
      return notify(`Fonds insuffisants (${euro(nextTierDef.cost)} requis pour le Palier ${nextTierDef.tier}).`, 'error');
    }

    spendCash(nextTierDef.cost, `Extension ${meta.name} → Palier ${nextTierDef.tier} (${nextTierDef.capacity} places)`);
    state.buildingUpgrades[buildingKey] = {
      targetTier: nextTierDef.tier,
      targetCapacity: nextTierDef.capacity,
      buildTime: nextTierDef.buildTime,
      progress: 0
    };
    notify(
      `🏗️ Chantier lancé : ${meta.name} → Palier ${nextTierDef.tier} (${nextTierDef.capacity} places, ${nextTierDef.buildTime} s) !`,
      'success'
    );
    renderStructure();
    saveState();
  }

  function renderBuildingUpgradePanel(buildingKey, currentCount) {
    const tiers = BUILDING_TIERS[buildingKey];
    const meta = BUILDING_META[buildingKey];
    const currentTier = getBuildingTier(buildingKey);
    const currentCapacity = getBuildingCapacity(buildingKey);
    const activeJob = state.buildingUpgrades[buildingKey];

    if (activeJob) {
      return `
        <div class="border-2 border-indigo-300 bg-indigo-50/70 rounded-2xl p-3 space-y-2 text-xs">
          <div class="flex items-center justify-between font-bold text-indigo-950">
            <span>🏗️ Chantier en cours : Palier ${activeJob.targetTier} (${currentCapacity} → ${activeJob.targetCapacity} places)</span>
            <span><span data-bldg-upg-pct="${buildingKey}">${Math.floor(activeJob.progress)}</span>%</span>
          </div>
          <div class="w-full h-2 bg-indigo-200/80 rounded-full overflow-hidden">
            <div data-bldg-upg-bar="${buildingKey}" class="h-full bg-indigo-600 transition-all duration-150" style="width:${Math.min(100, activeJob.progress)}%"></div>
          </div>
          <div class="text-[11px] text-indigo-900">
            Validation automatique de la nouvelle capacité à 100 % (${activeJob.buildTime} s).
          </div>
        </div>
      `;
    }

    if (currentTier >= tiers.length) {
      return `
        <div class="border border-stone-200 bg-stone-50/80 rounded-2xl px-3 py-2 text-xs flex items-center justify-between text-stone-700">
          <span class="font-bold">🏆 Palier ${currentTier} / ${tiers.length} (Capacité maximale : ${currentCapacity} ${meta.unitPlural})</span>
          <span class="text-[11px] font-semibold text-emerald-800">Bâtiment au complet</span>
        </div>
      `;
    }

    const nextTierDef = tiers[currentTier];
    const requiredCount = getUnlockAnimalThreshold(currentCapacity);
    const unlocked = currentCount >= requiredCount;

    if (!unlocked) {
      return `
        <div class="border border-stone-200 bg-stone-50/80 rounded-2xl px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 text-stone-700">
          <span>
            🏗️ <strong>Palier ${currentTier} / ${tiers.length}</strong> • Prochaine extension : <strong>Palier ${nextTierDef.tier} (${nextTierDef.capacity} places)</strong>
          </span>
          <span class="px-2.5 py-0.5 rounded-full bg-white border border-stone-300 text-[11px] font-bold text-stone-800">
            🔒 Débloqué dès ${requiredCount} / ${currentCapacity} ${meta.unitPlural} (85 %)
          </span>
        </div>
      `;
    }

    return `
      <div class="border-2 border-indigo-300 bg-indigo-50/70 rounded-2xl p-3 text-xs flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="font-bold text-indigo-950">
            🏗️ Agrandissement débloqué ! Palier ${currentTier} → Palier ${nextTierDef.tier} (${currentCapacity} → ${nextTierDef.capacity} places)
          </div>
          <div class="text-[11px] text-indigo-900">
            Seuil atteint (${currentCount}/${currentCapacity}) • Durée du chantier : ${nextTierDef.buildTime} s
          </div>
        </div>
        <button type="button" data-upgrade-building="${buildingKey}" ${state.cash >= nextTierDef.cost ? '' : 'disabled'}
          class="btn-farm px-3 py-2 rounded-xl bg-indigo-700 text-white font-bold">
          🏗️ Agrandir (${euro(nextTierDef.cost)} • ${nextTierDef.buildTime} s)
        </button>
      </div>
    `;
  }

  function getItemInfo(id) {
    if (id === 'huile_colza') {
      return { name: 'Huile de Colza', emoji: '🫗', sell: OIL_RECIPES.colza.oilSell, is500g: false };
    }
    if (id === 'huile_tournesol') {
      return { name: 'Huile de Tournesol', emoji: '🌻', sell: OIL_RECIPES.tournesol.oilSell, is500g: false };
    }
    if (id === 'ensilage_mais') {
      return { name: 'Ensilage de Maïs', emoji: '🌿🌽', sell: 24, is500g: false };
    }
    if (CROPS[id]) return { name: CROPS[id].name, emoji: CROPS[id].emoji, sell: CROPS[id].sell, is500g: false };
    if (EGGS[id]) return { name: EGGS[id].name, emoji: EGGS[id].emoji, sell: EGGS[id].sell, is500g: false };
    if (DAIRY_PRODUCTS[id]) return { name: DAIRY_PRODUCTS[id].name, emoji: DAIRY_PRODUCTS[id].emoji, sell: DAIRY_PRODUCTS[id].sell, is500g: false };
    if (ALL_POULTRY_CUTS[id]) {
      const m = ALL_POULTRY_CUTS[id];
      return { name: m.label, emoji: m.emoji, sell: m.pricePerUnit, is500g: m.unitKind === '500g' };
    }
    if (CATTLE_WORKSHOP_MODES[id]) {
      const m = CATTLE_WORKSHOP_MODES[id];
      return { name: m.label, emoji: m.emoji, sell: m.pricePer500g, is500g: true };
    }
    if (PIG_WORKSHOP_MODES[id]) {
      const m = PIG_WORKSHOP_MODES[id];
      return { name: m.label, emoji: m.emoji, sell: m.pricePer500g, is500g: true };
    }
    return { name: id, emoji: '📦', sell: 10, is500g: false };
  }

  function onHayPlotClick(idx) {
    const hp = state.hayPlots[idx];
    if (!hp) return;
    if (hp.progress < 100) {
      return notify(`Parcelle Foin #${idx + 1} en repousse (${Math.floor(hp.progress)}%). Elle repousse toute seule !`, 'info');
    }
    state.hayStock += HAY_HARVEST_QTY;
    hp.progress = 0;
    notify(`+${HAY_HARVEST_QTY} Foin récolté sur la parcelle #${idx + 1} ! Repousse automatique en cours...`, 'success');
    renderStructure();
    saveState();
  }

  function harvestAllReadyHayPlots() {
    let harvestedPlots = 0;
    state.hayPlots.forEach((hp) => {
      if (hp.progress >= 100) {
        state.hayStock += HAY_HARVEST_QTY;
        hp.progress = 0;
        harvestedPlots += 1;
      }
    });
    if (harvestedPlots > 0) {
      notify(`+${harvestedPlots * HAY_HARVEST_QTY} Foin récolté sur ${harvestedPlots} parcelle(s) ! Repousse automatique lancée.`, 'success');
      renderStructure();
      saveState();
    } else {
      notify('Aucune parcelle de foin prête à être fauchée pour le moment.', 'info');
    }
  }

  function startEnsilageFermentation() {
    if (state.ensilageJob) {
      return notify('Une fermentation d’ensilage est déjà en cours dans le silo.', 'info');
    }
    if ((state.cornSiloLiters || 0) < ENSILAGE_BATCH_L) {
      return notify(`Il faut au moins ${ENSILAGE_BATCH_L} L de Maïs brut dans le silo pour lancer l’ensilage.`, 'error');
    }
    if (getTotalSiloUsedLiters() > CORN_SILO_CAPACITY_L) {
      return notify(`Le Silo Maïs a atteint sa capacité maximale (${CORN_SILO_CAPACITY_L} L).`, 'error');
    }
    state.cornSiloLiters -= ENSILAGE_BATCH_L;
    state.ensilageJob = {
      liters: ENSILAGE_BATCH_L,
      progress: 0,
      done: false
    };
    notify(`Fermentation d’ensilage lancée (${ENSILAGE_BATCH_L} L de maïs sous bâche, ${ENSILAGE_FERMENT_SECONDS} s) !`, 'success');
    renderStructure();
    saveState();
  }

  function collectFermentedEnsilage() {
    const job = state.ensilageJob;
    if (!job || !job.done) return;
    const requested = job.liters || ENSILAGE_BATCH_L;
    const fermentingNow = requested;
    const nonFermentUsed = (state.cornSiloLiters || 0) + (state.silageReadyLiters || 0);
    const maxAllowedAdd = Math.max(0, CORN_SILO_CAPACITY_L - (nonFermentUsed + fermentingNow));
    const added = Math.min(requested, maxAllowedAdd);
    if (added <= 0) {
      return notify(`Pas assez de place dans le silo (${CORN_SILO_CAPACITY_L} L max).`, 'error');
    }
    state.silageReadyLiters = (state.silageReadyLiters || 0) + added;
    state.ensilageJob = null;
    notify(`+${added} L d’Ensilage de Maïs prêt pour l’Étable (+25% vitesse bovins) !`, 'success');
    renderStructure();
    saveState();
  }

  function engageCattleRation(animal) {
    const mode = state.cattleDietMode;
    const barleyBoost = tryConsumeBarley('cattle');
    const mealBoost = tryConsumeRapeseedMeal('cattle');
    animal.fedWithBarley = barleyBoost;
    animal.fedWithMeal = mealBoost;

    if (mode !== 'hay' && (state.silageReadyLiters || 0) >= ENSILAGE_FEED_STEP_L) {
      state.silageReadyLiters -= ENSILAGE_FEED_STEP_L;
      animal.rationActive = 'silage';
      animal.fedWithSilage = true;
      return true;
    }
    if (mode !== 'silage' && state.hayStock >= 1) {
      state.hayStock -= 1;
      animal.rationActive = 'hay';
      animal.fedWithSilage = false;
      return true;
    }
    animal.rationActive = (barleyBoost || mealBoost) ? 'energy_supplement' : null;
    animal.fedWithSilage = false;
    return barleyBoost || mealBoost;
  }

  function craftPigRootMix() {
    const carrots = state.barn.carotte || 0;
    const beets = state.barn.Betterave || 0;
    const potatoes = state.barn.pomme_de_terre || 0;

    if (carrots < ROOT_MIX_VEG_COST || beets < ROOT_MIX_VEG_COST || potatoes < ROOT_MIX_VEG_COST) {
      return notify(
        `Il faut ${ROOT_MIX_VEG_COST} Carottes, ${ROOT_MIX_VEG_COST} Betteraves et ${ROOT_MIX_VEG_COST} Pommes de terre en grange.`,
        'error'
      );
    }

    state.barn.carotte -= ROOT_MIX_VEG_COST;
    if (state.barn.carotte <= 0) delete state.barn.carotte;

    state.barn.Betterave -= ROOT_MIX_VEG_COST;
    if (state.barn.Betterave <= 0) delete state.barn.Betterave;

    state.barn.pomme_de_terre -= ROOT_MIX_VEG_COST;
    if (state.barn.pomme_de_terre <= 0) delete state.barn.pomme_de_terre;

    state.rootMixStock = (state.rootMixStock || 0) + ROOT_MIX_YIELD;
    notify(`+${ROOT_MIX_YIELD} rations de Mélange Légumes-Racines préparées pour les cochons (+20% vitesse) !`, 'success');
    renderStructure();
    saveState();
  }

  function engagePigRation(pig) {
    const mode = state.pigDietMode || 'auto';
    const barleyBoost = tryConsumeBarley('pigs');
    const mealBoost = tryConsumeRapeseedMeal('pigs');
    pig.fedWithBarley = barleyBoost;
    pig.fedWithMeal = mealBoost;

    if (mode !== 'swill' && (state.rootMixStock || 0) >= 1) {
      state.rootMixStock -= 1;
      pig.rationActive = 'roots';
      pig.fedWithRoots = true;
      return true;
    }
    if (mode !== 'roots' && (state.swillStock || 0) >= 1) {
      state.swillStock -= 1;
      pig.rationActive = 'swill';
      pig.fedWithRoots = false;
      return true;
    }
    pig.rationActive = (barleyBoost || mealBoost) ? 'energy_supplement' : null;
    pig.fedWithRoots = false;
    return barleyBoost || mealBoost;
  }

  function getCoopReadyEggs() { return state.hens.reduce((sum, h) => sum + (h.readyEggs || 0), 0); }
  function getDuckReadyEggs() { return state.ducks.reduce((sum, d) => sum + (d.readyEggs || 0), 0); }
  function getGooseReadyEggs() { return state.geese.reduce((sum, g) => sum + (g.readyEggs || 0), 0); }
  function hasCoopRooster() { return state.hens.some((h) => h.typeId === 'coq'); }
  function hasDuckMale() { return state.ducks.some((d) => d.typeId === 'canard'); }
  function hasGooseMale() { return state.geese.some((g) => g.typeId === 'jars'); }
  function hasAdultCow() { return state.cattle.some((c) => c.typeId === 'vache_laitiere' && (c.growth || 0) >= 100); }
  function hasAdultBull() { return state.cattle.some((c) => c.typeId === 'boeuf_charolais' && (c.growth || 0) >= 100); }
  function hasAdultSow() { return state.pigs.some((p) => p.typeId === 'truie' && (p.growth || 0) >= 100); }
  function hasAdultBoar() { return state.pigs.some((p) => p.typeId === 'verrat' && (p.growth || 0) >= 100); }
  function getYoungCattleCount() { return state.cattle.filter((c) => CATTLE_TYPES[c.typeId] && CATTLE_TYPES[c.typeId].growTime > 0 && c.growth < 100).length; }
  function getYoungPigCount() { return state.pigs.filter((p) => PIG_TYPES[p.typeId] && PIG_TYPES[p.typeId].growTime > 0 && p.growth < 100).length; }
  function getReadyPlotsCount() { return state.plots.filter((p) => p.unlocked && p.cropId && p.progress >= 100).length; }
  function getReadyHayPlotsCount() { return state.hayPlots.filter((hp) => hp.progress >= 100).length; }

  function updateSectionVisibilityUI() {
    const map = [
      ['plotsSection', 'btnTogglePlots', 'btnTogglePlotsLabel', state.showPlots, '🌱 Masquer Parcelles', '🌱 Afficher Parcelles', 'bg-emerald-700 text-white border-emerald-800', 'bg-emerald-50 text-emerald-950 border-emerald-300 hover:bg-emerald-100'],
      ['hayPlotsSection', 'btnToggleHayPlots', 'btnToggleHayPlotsLabel', state.showHayPlots, '🌿 Masquer Parcelles Foin', '🌿 Afficher Parcelles Foin', 'bg-lime-700 text-white border-lime-800', 'bg-lime-50 text-lime-950 border-lime-300 hover:bg-lime-100'],
      ['oilMillSection', 'btnToggleOilMillPole', 'btnToggleOilMillLabel', state.showOilMillPole, '🛢️ Masquer Huilerie', '🛢️ Afficher Huilerie', 'bg-yellow-700 text-white border-yellow-800', 'bg-yellow-50 text-yellow-950 border-yellow-300 hover:bg-yellow-100'],
      ['poultryPoleSection', 'btnTogglePoultryPole', 'btnTogglePoultryLabel', state.showPoultryPole, '🐔 Masquer Poulailler', '🐔 Afficher Poulailler', 'bg-amber-700 text-white border-amber-800', 'bg-amber-50 text-amber-950 border-amber-300 hover:bg-amber-100'],
      ['ducksPoleSection', 'btnToggleDucksPole', 'btnToggleDucksLabel', state.showDucksPole, '🦆 Masquer Canards', '🦆 Afficher Canards', 'bg-cyan-700 text-white border-cyan-800', 'bg-cyan-50 text-cyan-950 border-cyan-300 hover:bg-cyan-100'],
      ['geesePoleSection', 'btnToggleGeesePole', 'btnToggleGeeseLabel', state.showGeesePole, '🪿 Masquer Oies', '🪿 Afficher Oies', 'bg-violet-700 text-white border-violet-800', 'bg-violet-50 text-violet-950 border-violet-300 hover:bg-violet-100'],
      ['cattlePoleSection', 'btnToggleCattlePole', 'btnToggleCattleLabel', state.showCattlePole, '🐄 Masquer Bovins', '🐄 Afficher Bovins', 'bg-sky-700 text-white border-sky-800', 'bg-sky-50 text-sky-950 border-sky-300 hover:bg-sky-100'],
      ['pigPoleSection', 'btnTogglePigPole', 'btnTogglePigLabel', state.showPigPole, '🐷 Masquer Cochons', '🐷 Afficher Cochons', 'bg-pink-700 text-white border-pink-800', 'bg-pink-50 text-pink-950 border-pink-300 hover:bg-pink-100'],
      ['shopSection', 'btnToggleShop', 'btnToggleShopLabel', state.showShop, '🛒 Masquer Boutique', '🛒 Afficher Boutique', 'bg-amber-700 text-white border-amber-800', 'bg-amber-50 text-amber-950 border-amber-300 hover:bg-amber-100']
    ];

    map.forEach(([secId, btnId, lblId, visible, hideTxt, showTxt, activeCls, idleCls]) => {
      document.getElementById(secId)?.classList.toggle('hidden', !visible);
      const lbl = document.getElementById(lblId);
      if (lbl) lbl.textContent = visible ? hideTxt : showTxt;
      const btn = document.getElementById(btnId);
      if (btn) {
        btn.className = `btn-farm flex-1 min-w-[165px] px-3.5 py-2.5 rounded-2xl text-xs font-bold border flex items-center justify-between gap-2 ${visible ? activeCls : idleCls}`;
      }
    });

    updateToggleBadges();
  }

  function updateToggleBadges() {
    const readyPlots = getReadyPlotsCount();
    const readyHayPlots = getReadyHayPlotsCount();
    const doneOilJobs = state.oilMillJobs.filter((j) => j.done).length;
    const coopReadyEggs = getCoopReadyEggs();
    const duckReadyEggs = getDuckReadyEggs();
    const gooseReadyEggs = getGooseReadyEggs();
    const hatchedChickenCount = state.incubator.filter((s) => s.hatched).length;
    const hatchedDuckCount = state.duckIncubator.filter((s) => s.hatched).length;
    const hatchedGooseCount = state.gooseIncubator.filter((s) => s.hatched).length;
    const doneChickenJobs = state.workshop.filter((j) => j.done).length;
    const doneDuckJobs = state.duckWorkshop.filter((j) => j.done).length;
    const doneGooseJobs = state.gooseWorkshop.filter((j) => j.done).length;
    const poultryBreedReady = Boolean(state.poultryBreedingJob && state.poultryBreedingJob.done);
    const duckBreedReady = Boolean(state.duckBreedingJob && state.duckBreedingJob.done);
    const gooseBreedReady = Boolean(state.gooseBreedingJob && state.gooseBreedingJob.done);

    const youngCattleCount = getYoungCattleCount();
    const readyMilk = state.cattle.reduce((sum, c) => sum + (c.readyMilk || 0), 0);
    const breedReady = Boolean(state.breedingJob && state.breedingJob.done);
    const doneDairyJobs = state.dairyJobs.filter((j) => j.done).length;
    const doneCattleJobs = state.cattleWorkshop.filter((j) => j.done).length;

    const youngPigCount = getYoungPigCount();
    const pigBreedReady = Boolean(state.pigBreedingJob && state.pigBreedingJob.done);
    const donePigJobs = state.pigWorkshop.filter((j) => j.done).length;

    const coopCap = getBuildingCapacity('coop');
    const ducksCap = getBuildingCapacity('ducks');
    const geeseCap = getBuildingCapacity('geese');
    const cattleCap = getBuildingCapacity('cattle');
    const pigsCap = getBuildingCapacity('pigs');

    const plotsBadge = document.getElementById('plotsReadyBadge');
    if (plotsBadge) plotsBadge.textContent = readyPlots > 0 ? `${readyPlots} mûre(s)` : `${state.barleyStock || 0} orge`;

    const hayPlotsBadge = document.getElementById('hayPlotsReadyBadge');
    if (hayPlotsBadge) hayPlotsBadge.textContent = readyHayPlots > 0 ? `${readyHayPlots} prête(s)` : `${state.hayStock} foin`;

    const hayInlineStock = document.getElementById('hayPlotsStockInline');
    if (hayInlineStock) hayInlineStock.textContent = String(state.hayStock);

    const oilBadge = document.getElementById('oilMillSummaryBadge');
    if (oilBadge) oilBadge.textContent = doneOilJobs > 0 ? `${doneOilJobs} prête(s)` : `${state.rapeseedMealStock || 0} tourteau`;

    const poultryBadge = document.getElementById('poultrySummaryBadge');
    if (poultryBadge) {
      const parts = [];
      if (state.buildingUpgrades.coop) parts.push('chantier');
      if (poultryBreedReady) parts.push('naissance prête');
      if (coopReadyEggs > 0) parts.push(`${coopReadyEggs} œuf(s)`);
      if (hatchedChickenCount > 0) parts.push(`${hatchedChickenCount} couveuse`);
      if (doneChickenJobs > 0) parts.push(`${doneChickenJobs} atelier`);
      poultryBadge.textContent = parts.length > 0 ? parts.join(' • ') : `${state.hens.length}/${coopCap}`;
    }

    const ducksBadge = document.getElementById('ducksSummaryBadge');
    if (ducksBadge) {
      const parts = [];
      if (state.buildingUpgrades.ducks) parts.push('chantier');
      if (duckBreedReady) parts.push('caneton prêt');
      if (duckReadyEggs > 0) parts.push(`${duckReadyEggs} œuf(s) cane`);
      if (hatchedDuckCount > 0) parts.push(`${hatchedDuckCount} couveuse`);
      if (doneDuckJobs > 0) parts.push(`${doneDuckJobs} atelier`);
      ducksBadge.textContent = parts.length > 0 ? parts.join(' • ') : `${state.ducks.length}/${ducksCap}`;
    }

    const geeseBadge = document.getElementById('geeseSummaryBadge');
    if (geeseBadge) {
      const parts = [];
      if (state.buildingUpgrades.geese) parts.push('chantier');
      if (gooseBreedReady) parts.push('oison prêt');
      if (gooseReadyEggs > 0) parts.push(`${gooseReadyEggs} œuf(s) oie`);
      if (hatchedGooseCount > 0) parts.push(`${hatchedGooseCount} couveuse`);
      if (doneGooseJobs > 0) parts.push(`${doneGooseJobs} atelier`);
      if ((state.gooseGrassStockKg || 0) > 0) parts.push(`${Math.floor(state.gooseGrassStockKg)} kg graminés`);
      geeseBadge.textContent = parts.length > 0 ? parts.join(' • ') : `${state.geese.length}/${geeseCap}`;
    }

    const cattleBadge = document.getElementById('cattleSummaryBadge');
    if (cattleBadge) {
      const parts = [];
      if (state.buildingUpgrades.cattle) parts.push('chantier');
      if (breedReady) parts.push('naissance prête');
      if (youngCattleCount > 0) parts.push(`${youngCattleCount} jeune(s)`);
      if (readyMilk > 0) parts.push(`${readyMilk} lait`);
      if (doneDairyJobs > 0) parts.push(`${doneDairyJobs} laiterie`);
      if (doneCattleJobs > 0) parts.push(`${doneCattleJobs} découpe`);
      cattleBadge.textContent = parts.length > 0 ? parts.join(' • ') : `${state.cattle.length}/${cattleCap}`;
    }

    const pigBadge = document.getElementById('pigSummaryBadge');
    if (pigBadge) {
      const parts = [];
      if (state.buildingUpgrades.pigs) parts.push('chantier');
      if (pigBreedReady) parts.push('portée prête');
      if (youngPigCount > 0) parts.push(`${youngPigCount} porcelet(s)`);
      if (donePigJobs > 0) parts.push(`${donePigJobs} charcuterie`);
      pigBadge.textContent = parts.length > 0 ? parts.join(' • ') : `${state.pigs.length}/${pigsCap}`;
    }

    const shopBadge = document.getElementById('shopSummaryBadge');
    if (shopBadge) {
      const totalSeeds = Object.values(state.seeds || {}).reduce((sum, n) => sum + (n || 0), 0);
      shopBadge.textContent = `${totalSeeds} graine(s)`;
    }
  }

  function onPlotClick(idx) {
    const plot = state.plots[idx];
    if (!plot) return;

    if (!plot.unlocked) {
      if (state.cash < plot.unlockCost) return notify('Pas assez d’argent pour débloquer la parcelle.', 'error');
      spendCash(plot.unlockCost, `Déblocage parcelle #${idx + 1}`);
      plot.unlocked = true;
      notify(`Parcelle #${idx + 1} débloquée !`, 'success');
      renderStructure();
      saveState();
      return;
    }

    if (plot.cropId && plot.progress >= 100) {
      const crop = CROPS[plot.cropId];

      if (crop.id === 'Maïs') {
        const remainingSpace = CORN_SILO_CAPACITY_L - getTotalSiloUsedLiters();
        if (remainingSpace <= 0) {
          return notify(`Le Silo Maïs est plein (${CORN_SILO_CAPACITY_L} L) !`, 'error');
        }
        const addedLiters = Math.min(HARVEST_QTY, remainingSpace);
        state.cornSiloLiters += addedLiters;
        plot.cropId = null;
        plot.progress = 0;
        plot.watered = false;
        notify(`+${addedLiters} L de Maïs stockés dans le Silo Maïs (${getTotalSiloUsedLiters()} / ${CORN_SILO_CAPACITY_L} L) !`, 'success');
        renderStructure();
        saveState();
        return;
      }

      if (crop.id === 'Orge') {
        state.barleyStock = (state.barleyStock || 0) + HARVEST_QTY;
        plot.cropId = null;
        plot.progress = 0;
        plot.watered = false;
        notify(`+${HARVEST_QTY} Orge (base énergétique polyvalente) ajoutée au stock (${state.barleyStock}) !`, 'success');
        renderStructure();
        saveState();
        return;
      }

      state.barn[crop.id] = (state.barn[crop.id] || 0) + HARVEST_QTY;
      plot.cropId = null;
      plot.progress = 0;
      plot.watered = false;
      notify(`+${HARVEST_QTY} ${crop.name} mis en grange !`, 'success');
      renderStructure();
      saveState();
      return;
    }

    if (!plot.cropId) {
      const seedId = state.selectedSeed;
      if ((state.seeds[seedId] || 0) <= 0) {
        return notify('Plus de graines en stock pour cette culture. Achète-en dans la Boutique.', 'error');
      }
      state.seeds[seedId] -= 1;
      plot.cropId = seedId;
      plot.progress = 0;
      plot.watered = true;
      renderStructure();
      saveState();
      return;
    }

    plot.watered = true;
    renderStructure();
    saveState();
  }

  // --- POULAILLER ---

  function startCoopBreeding() {
    const coopCap = getBuildingCapacity('coop');
    if (state.poultryBreedingJob) return notify('Un accouplement est déjà en cours au poulailler.', 'info');
    if (!hasCoopRooster()) return notify('Il faut un Coq Fermier au poulailler pour lancer l’accouplement.', 'error');
    if (state.hens.length >= coopCap) return notify(`Le poulailler est plein (${coopCap}/${coopCap}).`, 'error');
    const targetId = CHICKEN_IDS.includes(state.poultryBreedTarget) ? state.poultryBreedTarget : 'rousse';
    state.poultryBreedingJob = { targetTypeId: targetId, progress: 0, done: false };
    notify(`Accouplement lancé au poulailler (${HENS[targetId].name}) !`, 'success');
    renderStructure();
    saveState();
  }

  function collectBornCoopBird() {
    const coopCap = getBuildingCapacity('coop');
    const job = state.poultryBreedingJob;
    if (!job || !job.done) return;
    if (state.hens.length >= coopCap) return notify(`Le poulailler est plein (${coopCap}/${coopCap}).`, 'error');
    const targetDef = HENS[job.targetTypeId] || HENS.rousse;
    state.hens.push({ id: Date.now() + Math.random(), typeId: targetDef.id, progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false });
    state.poultryBreedingJob = null;
    notify(`🎉 ${targetDef.name} rejoint le poulailler !`, 'success');
    renderStructure();
    saveState();
  }

  function buyCoopBird(typeId) {
    if (!CHICKEN_IDS.includes(typeId)) return;
    const coopCap = getBuildingCapacity('coop');
    const hen = HENS[typeId];
    if (state.hens.length >= coopCap) return notify(`Poulailler plein (${coopCap} max).`, 'error');
    if (state.cash < hen.cost) return notify('Fonds insuffisants pour acheter cet animal.', 'error');
    spendCash(hen.cost, `Achat ${hen.name}`);
    state.hens.push({ id: Date.now() + Math.random(), typeId, progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false });
    notify(`${hen.name} ajouté(e) au poulailler.`, 'success');
    renderStructure();
    saveState();
  }

  function sendCoopBirdToWorkshop(henIndex) {
    const hen = state.hens[henIndex];
    if (!hen) return;
    if (state.workshop.length >= MAX_WORKSHOP_JOBS) return notify(`L’Atelier Poules est plein (${MAX_WORKSHOP_JOBS} postes max).`, 'error');
    const [removed] = state.hens.splice(henIndex, 1);
    state.workshop.push({
      id: Date.now() + Math.random(),
      henTypeId: removed.typeId,
      modeId: getDefaultCutForSpecies('chicken'),
      progress: 0,
      done: false,
      waitingSelection: true
    });
    notify(`${HENS[removed.typeId].name} envoyé(e) à l’Atelier Poules : choisis une découpe poule puis clique sur Lancer.`, 'info');
    renderStructure();
    saveState();
  }

  function collectCoopEggs() {
    let count = 0;
    state.hens.forEach((h) => {
      if ((h.readyEggs || 0) > 0 && HENS[h.typeId].eggId) {
        const eggId = HENS[h.typeId].eggId;
        state.barn[eggId] = (state.barn[eggId] || 0) + h.readyEggs;
        count += h.readyEggs;
        h.readyEggs = 0;
      }
    });
    if (count > 0) {
      notify(`${count} œuf(s) fermier(s) envoyé(s) dans la grange.`, 'success');
      renderStructure();
      saveState();
    } else {
      notify('Aucun œuf prêt au poulailler pour le moment.', 'info');
    }
  }

  function buyFeed() {
    if (state.cash < 4) return notify('Il faut 4,00 € pour un sac de grain.', 'error');
    spendCash(4, 'Achat +10 Grain Poulailler');
    state.feedStock += 10;
    renderStructure();
    saveState();
  }

  function buyBarleyBatch() {
    if (state.cash < 8) return notify('Il faut 8,00 € pour 10 unités d’Orge.', 'error');
    spendCash(8, 'Achat +10 Orge (Énergie)');
    state.barleyStock = (state.barleyStock || 0) + 10;
    notify('+10 Orge ajoutée au stock énergétique (volailles, ruminants, porcs).', 'success');
    renderStructure();
    saveState();
  }

  function putChickenEggInIncubator() {
    const eggId = 'oeuf_fermier';
    const avail = state.barn[eggId] || 0;
    if (avail <= 0) return notify('Aucun Œuf Fermier en grange. Ramasse d’abord les œufs au poulailler.', 'error');
    if (state.incubator.length >= MAX_INCUBATOR_SLOTS) return notify(`La Couveuse Poules est pleine (${MAX_INCUBATOR_SLOTS} places max).`, 'error');
    state.barn[eggId] -= 1;
    if (state.barn[eggId] <= 0) delete state.barn[eggId];
    state.incubator.push({ id: Date.now() + Math.random(), eggId, henTypeId: EGGS[eggId].henId, progress: 0, hatched: false });
    notify('Œuf Fermier placé dans la Couveuse Poules !', 'success');
    renderStructure();
    saveState();
  }

  function handleChickenHatchAction(idx, action) {
    const coopCap = getBuildingCapacity('coop');
    const slot = state.incubator[idx];
    if (!slot || !slot.hatched) return;
    const henDef = HENS[slot.henTypeId] || HENS.rousse;
    if (action === 'coop') {
      if (state.hens.length >= coopCap) return notify(`Le poulailler est plein (${coopCap}/${coopCap}).`, 'error');
      state.hens.push({ id: Date.now() + Math.random(), typeId: henDef.id, progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false });
      notify(`${henDef.name} placé(e) dans le poulailler !`, 'success');
    } else if (action === 'sell') {
      earnCash(henDef.resale, `Vente ${henDef.name} (Couveuse Poules)`);
      notify(`${henDef.name} vendu(e) pour ${euro(henDef.resale)} !`, 'success');
    }
    state.incubator.splice(idx, 1);
    renderStructure();
    saveState();
  }

  function getChickenJobQty(job) {
    const henDef = HENS[job.henTypeId] || HENS.rousse;
    const modeId = resolveCutForSpecies('chicken', job.modeId);
    const mode = CHICKEN_WORKSHOP_MODES[modeId];
    return mode.qty + (henDef && henDef.mult > 1 ? 1 : 0);
  }

  function syncChickenWorkshopJobCard(jobIndex) {
    const job = state.workshop[jobIndex];
    if (!job) return;
    const henDef = HENS[job.henTypeId] || HENS.rousse;
    const validModeId = resolveCutForSpecies('chicken', job.modeId);
    job.modeId = validModeId;
    const mode = CHICKEN_WORKSHOP_MODES[validModeId];
    const totalQty = getChickenJobQty(job);

    const titleEl = document.querySelector(`[data-ws-title="${jobIndex}"]`);
    const infoEl = document.querySelector(`[data-ws-info="${jobIndex}"]`);
    const startBtn = document.querySelector(`[data-ws-start="${jobIndex}"]`);

    if (titleEl) {
      titleEl.innerHTML = `${henDef.emoji} ${henDef.name} → ${mode.emoji} ${mode.label} ${
        (!job.done && job.waitingSelection) ? '<span class="ml-1.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px]">En attente de lancement</span>' : ''
      }`;
    }
    if (infoEl) infoEl.innerHTML = `Rendement : <strong>${formatPoultryModeQty(mode.id, totalQty)}</strong> (${formatPoultryUnitPrice(mode)} • ${mode.time} s)`;
    if (startBtn) startBtn.textContent = `▶ Lancer (${mode.label})`;

    document.querySelectorAll(`[data-ws-mode-btn^="${jobIndex}:"]`).forEach((btn) => {
      const btnModeId = btn.dataset.wsModeBtn.split(':')[1];
      btn.className = btnModeId === job.modeId
        ? 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-rose-700 text-white border-rose-800 cursor-pointer'
        : 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-amber-50/70 hover:bg-amber-100 text-[#2c2118] border-[#e2d2b5] cursor-pointer';
    });
  }

  function selectChickenWorkshopModeButton(jobIndex, newModeId) {
    const job = state.workshop[jobIndex];
    if (!job || job.done || !CHICKEN_WORKSHOP_MODES[newModeId]) return;
    job.modeId = newModeId;
    job.progress = 0;
    job.waitingSelection = true;
    syncChickenWorkshopJobCard(jobIndex);
    saveState();
  }

  function startChickenWorkshopJob(jobIndex) {
    const job = state.workshop[jobIndex];
    if (!job || job.done) return;
    job.modeId = resolveCutForSpecies('chicken', job.modeId);
    job.waitingSelection = false;
    job.progress = 0;
    notify(`Découpe poule lancée : ${CHICKEN_WORKSHOP_MODES[job.modeId].label}.`, 'info');
    renderStructure();
    saveState();
  }

  function cancelChickenWorkshopJob(jobIndex) {
    const coopCap = getBuildingCapacity('coop');
    const job = state.workshop[jobIndex];
    if (!job || job.done) return;
    if (state.hens.length >= coopCap) return notify(`Le poulailler est plein (${coopCap}/${coopCap}).`, 'error');
    const birdType = CHICKEN_IDS.includes(job.henTypeId) ? job.henTypeId : 'rousse';
    state.workshop.splice(jobIndex, 1);
    state.hens.push({ id: Date.now() + Math.random(), typeId: birdType, progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false });
    notify('Animal renvoyé au poulailler.', 'info');
    renderStructure();
    saveState();
  }

  function collectChickenWorkshopJob(jobIndex) {
    const job = state.workshop[jobIndex];
    if (!job || !job.done) return;
    const validModeId = resolveCutForSpecies('chicken', job.modeId);
    const mode = CHICKEN_WORKSHOP_MODES[validModeId];
    const totalQty = getChickenJobQty(job);
    state.market[mode.id] = (state.market[mode.id] || 0) + totalQty;
    notify(`+${formatPoultryModeQty(mode.id, totalQty)} de ${mode.label} envoyé au marché ! Clique sur « Tout vendre » pour encaisser.`, 'success');
    state.workshop.splice(jobIndex, 1);
    renderStructure();
    saveState();
  }

  // --- ENCLOS CANARDS ---

  function startDuckBreeding() {
    const ducksCap = getBuildingCapacity('ducks');
    if (state.duckBreedingJob) return notify('Un accouplement est déjà en cours chez les canards.', 'info');
    if (!hasDuckMale()) return notify('Il faut un Canard Mâle dans l’enclos canards pour lancer l’accouplement.', 'error');
    if (state.ducks.length >= ducksCap) return notify(`L’enclos canards est plein (${ducksCap}/${ducksCap}).`, 'error');
    const targetId = DUCK_IDS.includes(state.duckBreedTarget) ? state.duckBreedTarget : 'cane';
    state.duckBreedingJob = { targetTypeId: targetId, progress: 0, done: false };
    notify(`Accouplement lancé chez les canards (${HENS[targetId].name}) !`, 'success');
    renderStructure();
    saveState();
  }

  function collectBornDuck() {
    const ducksCap = getBuildingCapacity('ducks');
    const job = state.duckBreedingJob;
    if (!job || !job.done) return;
    if (state.ducks.length >= ducksCap) return notify(`L’enclos canards est plein (${ducksCap}/${ducksCap}).`, 'error');
    const targetDef = HENS[job.targetTypeId] || HENS.cane;
    state.ducks.push({ id: Date.now() + Math.random(), typeId: targetDef.id, progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false });
    state.duckBreedingJob = null;
    notify(`🎉 ${targetDef.name} rejoint l’enclos des canards !`, 'success');
    renderStructure();
    saveState();
  }

  function buyDuckBird(typeId) {
    if (!DUCK_IDS.includes(typeId)) return;
    const ducksCap = getBuildingCapacity('ducks');
    const duck = HENS[typeId];
    if (state.ducks.length >= ducksCap) return notify(`Enclos canards plein (${ducksCap} max).`, 'error');
    if (state.cash < duck.cost) return notify('Fonds insuffisants pour acheter ce canard.', 'error');
    spendCash(duck.cost, `Achat ${duck.name}`);
    state.ducks.push({ id: Date.now() + Math.random(), typeId, progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false });
    notify(`${duck.name} ajouté(e) à l’enclos des canards.`, 'success');
    renderStructure();
    saveState();
  }

  function sendDuckToWorkshop(duckIndex) {
    const duck = state.ducks[duckIndex];
    if (!duck) return;
    if (state.duckWorkshop.length >= MAX_WORKSHOP_JOBS) return notify(`L’Atelier Canards est plein (${MAX_WORKSHOP_JOBS} postes max).`, 'error');
    const [removed] = state.ducks.splice(duckIndex, 1);
    state.duckWorkshop.push({
      id: Date.now() + Math.random(),
      henTypeId: removed.typeId,
      modeId: getDefaultCutForSpecies('duck'),
      progress: 0,
      done: false,
      waitingSelection: true
    });
    notify(`${HENS[removed.typeId].name} envoyé(e) à l’Atelier Canards : choisis une découpe canard puis clique sur Lancer.`, 'info');
    renderStructure();
    saveState();
  }

  function collectDuckEggs() {
    let count = 0;
    state.ducks.forEach((d) => {
      if ((d.readyEggs || 0) > 0 && HENS[d.typeId].eggId) {
        const eggId = HENS[d.typeId].eggId;
        state.barn[eggId] = (state.barn[eggId] || 0) + d.readyEggs;
        count += d.readyEggs;
        d.readyEggs = 0;
      }
    });
    if (count > 0) {
      notify(`${count} œuf(s) de cane envoyé(s) dans la grange.`, 'success');
      renderStructure();
      saveState();
    } else {
      notify('Aucun œuf de cane prêt pour le moment.', 'info');
    }
  }

  function buyDuckFeed() {
    if (state.cash < 5) return notify('Il faut 5,00 € pour un sac de grain canards.', 'error');
    spendCash(5, 'Achat +10 Grain Canards');
    state.duckFeedStock = (state.duckFeedStock || 0) + 10;
    renderStructure();
    saveState();
  }

  function putDuckEggInIncubator() {
    const eggId = 'oeuf_cane';
    const avail = state.barn[eggId] || 0;
    if (avail <= 0) return notify('Aucun Œuf de Cane en grange. Ramasse d’abord les œufs dans l’enclos canards.', 'error');
    if (state.duckIncubator.length >= MAX_INCUBATOR_SLOTS) return notify(`La Couveuse Canards est pleine (${MAX_INCUBATOR_SLOTS} places max).`, 'error');
    state.barn[eggId] -= 1;
    if (state.barn[eggId] <= 0) delete state.barn[eggId];
    state.duckIncubator.push({ id: Date.now() + Math.random(), eggId, henTypeId: EGGS[eggId].henId, progress: 0, hatched: false });
    notify('Œuf de Cane placé dans la Couveuse Canards !', 'success');
    renderStructure();
    saveState();
  }

  function handleDuckHatchAction(idx, action) {
    const ducksCap = getBuildingCapacity('ducks');
    const slot = state.duckIncubator[idx];
    if (!slot || !slot.hatched) return;
    const duckDef = HENS[slot.henTypeId] || HENS.cane;
    if (action === 'pen') {
      if (state.ducks.length >= ducksCap) return notify(`L’enclos canards est plein (${ducksCap}/${ducksCap}).`, 'error');
      state.ducks.push({ id: Date.now() + Math.random(), typeId: duckDef.id, progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false });
      notify(`${duckDef.name} placé(e) dans l’enclos des canards !`, 'success');
    } else if (action === 'sell') {
      earnCash(duckDef.resale, `Vente ${duckDef.name} (Couveuse Canards)`);
      notify(`${duckDef.name} vendu(e) pour ${euro(duckDef.resale)} !`, 'success');
    }
    state.duckIncubator.splice(idx, 1);
    renderStructure();
    saveState();
  }

  function getDuckJobQty(job) {
    const duckDef = HENS[job.henTypeId] || HENS.cane;
    const modeId = resolveCutForSpecies('duck', job.modeId);
    const mode = DUCK_WORKSHOP_MODES[modeId];
    return mode.qty + (duckDef && duckDef.mult > 1 ? 1 : 0);
  }

  function syncDuckWorkshopJobCard(jobIndex) {
    const job = state.duckWorkshop[jobIndex];
    if (!job) return;
    const duckDef = HENS[job.henTypeId] || HENS.cane;
    const validModeId = resolveCutForSpecies('duck', job.modeId);
    job.modeId = validModeId;
    const mode = DUCK_WORKSHOP_MODES[validModeId];
    const totalQty = getDuckJobQty(job);

    const titleEl = document.querySelector(`[data-dws-title="${jobIndex}"]`);
    const infoEl = document.querySelector(`[data-dws-info="${jobIndex}"]`);
    const startBtn = document.querySelector(`[data-dws-start="${jobIndex}"]`);

    if (titleEl) {
      titleEl.innerHTML = `${duckDef.emoji} ${duckDef.name} → ${mode.emoji} ${mode.label} ${
        (!job.done && job.waitingSelection) ? '<span class="ml-1.5 px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-950 text-[10px]">En attente de lancement</span>' : ''
      }`;
    }
    if (infoEl) infoEl.innerHTML = `Rendement : <strong>${formatPoultryModeQty(mode.id, totalQty)}</strong> (${formatPoultryUnitPrice(mode)} • ${mode.time} s)`;
    if (startBtn) startBtn.textContent = `▶ Lancer (${mode.label})`;

    document.querySelectorAll(`[data-dws-mode-btn^="${jobIndex}:"]`).forEach((btn) => {
      const btnModeId = btn.dataset.dwsModeBtn.split(':')[1];
      btn.className = btnModeId === job.modeId
        ? 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-cyan-700 text-white border-cyan-800 cursor-pointer'
        : 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-cyan-50/70 hover:bg-cyan-100 text-[#2c2118] border-cyan-200 cursor-pointer';
    });
  }

  function selectDuckWorkshopModeButton(jobIndex, newModeId) {
    const job = state.duckWorkshop[jobIndex];
    if (!job || job.done || !DUCK_WORKSHOP_MODES[newModeId]) return;
    job.modeId = newModeId;
    job.progress = 0;
    job.waitingSelection = true;
    syncDuckWorkshopJobCard(jobIndex);
    saveState();
  }

  function startDuckWorkshopJob(jobIndex) {
    const job = state.duckWorkshop[jobIndex];
    if (!job || job.done) return;
    job.modeId = resolveCutForSpecies('duck', job.modeId);
    job.waitingSelection = false;
    job.progress = 0;
    notify(`Découpe canard lancée : ${DUCK_WORKSHOP_MODES[job.modeId].label}.`, 'info');
    renderStructure();
    saveState();
  }

  function cancelDuckWorkshopJob(jobIndex) {
    const ducksCap = getBuildingCapacity('ducks');
    const job = state.duckWorkshop[jobIndex];
    if (!job || job.done) return;
    if (state.ducks.length >= ducksCap) return notify(`L’enclos canards est plein (${ducksCap}/${ducksCap}).`, 'error');
    const birdType = DUCK_IDS.includes(job.henTypeId) ? job.henTypeId : 'cane';
    state.duckWorkshop.splice(jobIndex, 1);
    state.ducks.push({ id: Date.now() + Math.random(), typeId: birdType, progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false });
    notify('Canard renvoyé dans l’enclos des canards.', 'info');
    renderStructure();
    saveState();
  }

  function collectDuckWorkshopJob(jobIndex) {
    const job = state.duckWorkshop[jobIndex];
    if (!job || !job.done) return;
    const validModeId = resolveCutForSpecies('duck', job.modeId);
    const mode = DUCK_WORKSHOP_MODES[validModeId];
    const totalQty = getDuckJobQty(job);
    state.market[mode.id] = (state.market[mode.id] || 0) + totalQty;
    notify(`+${formatPoultryModeQty(mode.id, totalQty)} de ${mode.label} envoyé au marché ! Clique sur « Tout vendre » pour encaisser.`, 'success');
    state.duckWorkshop.splice(jobIndex, 1);
    renderStructure();
    saveState();
  }

  // --- ENCLOS OIES + GRAMINÉS 25 KG (50 €) ---

  function buyGooseGrassBag() {
    if (state.cash < GOOSE_GRASS_BAG_PRICE) {
      return notify(`Il faut ${euro(GOOSE_GRASS_BAG_PRICE)} pour un sac de graminés de ${GOOSE_GRASS_BAG_KG} kg.`, 'error');
    }
    spendCash(GOOSE_GRASS_BAG_PRICE, `Achat 1 sac graminés Oies (${GOOSE_GRASS_BAG_KG} kg)`);
    state.gooseGrassStockKg = (state.gooseGrassStockKg || 0) + GOOSE_GRASS_BAG_KG;
    state.gooseGrassBagsBought = (state.gooseGrassBagsBought || 0) + 1;
    notify(
      `+${GOOSE_GRASS_BAG_KG} kg de graminés ajoutés pour les oies (stock : ${Math.floor(state.gooseGrassStockKg * 10) / 10} kg • +15% vitesse) !`,
      'success'
    );
    renderStructure();
    saveState();
  }

  function startGooseBreeding() {
    const geeseCap = getBuildingCapacity('geese');
    if (state.gooseBreedingJob) return notify('Un accouplement est déjà en cours chez les oies.', 'info');
    if (!hasGooseMale()) return notify('Il faut un Jars (Oie Mâle) dans l’enclos oies pour lancer l’accouplement.', 'error');
    if (state.geese.length >= geeseCap) return notify(`L’enclos oies est plein (${geeseCap}/${geeseCap}).`, 'error');
    const targetId = GOOSE_IDS.includes(state.gooseBreedTarget) ? state.gooseBreedTarget : 'oie';
    state.gooseBreedingJob = { targetTypeId: targetId, progress: 0, done: false };
    notify(`Accouplement lancé chez les oies (${HENS[targetId].name}) !`, 'success');
    renderStructure();
    saveState();
  }

  function collectBornGoose() {
    const geeseCap = getBuildingCapacity('geese');
    const job = state.gooseBreedingJob;
    if (!job || !job.done) return;
    if (state.geese.length >= geeseCap) return notify(`L’enclos oies est plein (${geeseCap}/${geeseCap}).`, 'error');
    const targetDef = HENS[job.targetTypeId] || HENS.oie;
    state.geese.push({ id: Date.now() + Math.random(), typeId: targetDef.id, progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false });
    state.gooseBreedingJob = null;
    notify(`🎉 ${targetDef.name} rejoint l’enclos des oies !`, 'success');
    renderStructure();
    saveState();
  }

  function buyGooseBird(typeId) {
    if (!GOOSE_IDS.includes(typeId)) return;
    const geeseCap = getBuildingCapacity('geese');
    const goose = HENS[typeId];
    if (state.geese.length >= geeseCap) return notify(`Enclos oies plein (${geeseCap} max).`, 'error');
    if (state.cash < goose.cost) return notify('Fonds insuffisants pour acheter cette oie.', 'error');
    spendCash(goose.cost, `Achat ${goose.name}`);
    state.geese.push({ id: Date.now() + Math.random(), typeId, progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false });
    notify(`${goose.name} ajouté(e) à l’enclos des oies.`, 'success');
    renderStructure();
    saveState();
  }

  function sendGooseToWorkshop(gooseIndex) {
    const goose = state.geese[gooseIndex];
    if (!goose) return;
    if (state.gooseWorkshop.length >= MAX_WORKSHOP_JOBS) return notify(`L’Atelier Oies est plein (${MAX_WORKSHOP_JOBS} postes max).`, 'error');
    const [removed] = state.geese.splice(gooseIndex, 1);
    state.gooseWorkshop.push({
      id: Date.now() + Math.random(),
      henTypeId: removed.typeId,
      modeId: getDefaultCutForSpecies('goose'),
      progress: 0,
      done: false,
      waitingSelection: true
    });
    notify(`${HENS[removed.typeId].name} envoyé(e) à l’Atelier Oies : choisis une découpe oie puis clique sur Lancer.`, 'info');
    renderStructure();
    saveState();
  }

  function collectGooseEggs() {
    let count = 0;
    state.geese.forEach((g) => {
      if ((g.readyEggs || 0) > 0 && HENS[g.typeId].eggId) {
        const eggId = HENS[g.typeId].eggId;
        state.barn[eggId] = (state.barn[eggId] || 0) + g.readyEggs;
        count += g.readyEggs;
        g.readyEggs = 0;
      }
    });
    if (count > 0) {
      notify(`${count} œuf(s) d’oie envoyé(s) dans la grange.`, 'success');
      renderStructure();
      saveState();
    } else {
      notify('Aucun œuf d’oie prêt pour le moment.', 'info');
    }
  }

  function buyGooseFeed() {
    if (state.cash < 6) return notify('Il faut 6,00 € pour un sac de grain oies.', 'error');
    spendCash(6, 'Achat +10 Grain Oies');
    state.gooseFeedStock = (state.gooseFeedStock || 0) + 10;
    renderStructure();
    saveState();
  }

  function putGooseEggInIncubator() {
    const eggId = 'oeuf_oie';
    const avail = state.barn[eggId] || 0;
    if (avail <= 0) return notify('Aucun Œuf d’Oie en grange. Ramasse d’abord les œufs dans l’enclos oies.', 'error');
    if (state.gooseIncubator.length >= MAX_INCUBATOR_SLOTS) return notify(`La Couveuse Oies est pleine (${MAX_INCUBATOR_SLOTS} places max).`, 'error');
    state.barn[eggId] -= 1;
    if (state.barn[eggId] <= 0) delete state.barn[eggId];
    state.gooseIncubator.push({ id: Date.now() + Math.random(), eggId, henTypeId: EGGS[eggId].henId, progress: 0, hatched: false });
    notify('Œuf d’Oie placé dans la Couveuse Oies !', 'success');
    renderStructure();
    saveState();
  }

  function handleGooseHatchAction(idx, action) {
    const geeseCap = getBuildingCapacity('geese');
    const slot = state.gooseIncubator[idx];
    if (!slot || !slot.hatched) return;
    const gooseDef = HENS[slot.henTypeId] || HENS.oie;
    if (action === 'pen') {
      if (state.geese.length >= geeseCap) return notify(`L’enclos oies est plein (${geeseCap}/${geeseCap}).`, 'error');
      state.geese.push({ id: Date.now() + Math.random(), typeId: gooseDef.id, progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false });
      notify(`${gooseDef.name} placé(e) dans l’enclos des oies !`, 'success');
    } else if (action === 'sell') {
      earnCash(gooseDef.resale, `Vente ${gooseDef.name} (Couveuse Oies)`);
      notify(`${gooseDef.name} vendu(e) pour ${euro(gooseDef.resale)} !`, 'success');
    }
    state.gooseIncubator.splice(idx, 1);
    renderStructure();
    saveState();
  }

  function getGooseJobQty(job) {
    const gooseDef = HENS[job.henTypeId] || HENS.oie;
    const modeId = resolveCutForSpecies('goose', job.modeId);
    const mode = GOOSE_WORKSHOP_MODES[modeId];
    return mode.qty + (gooseDef && gooseDef.mult > 1 ? 1 : 0);
  }

  function syncGooseWorkshopJobCard(jobIndex) {
    const job = state.gooseWorkshop[jobIndex];
    if (!job) return;
    const gooseDef = HENS[job.henTypeId] || HENS.oie;
    const validModeId = resolveCutForSpecies('goose', job.modeId);
    job.modeId = validModeId;
    const mode = GOOSE_WORKSHOP_MODES[validModeId];
    const totalQty = getGooseJobQty(job);

    const titleEl = document.querySelector(`[data-gws-title="${jobIndex}"]`);
    const infoEl = document.querySelector(`[data-gws-info="${jobIndex}"]`);
    const startBtn = document.querySelector(`[data-gws-start="${jobIndex}"]`);

    if (titleEl) {
      titleEl.innerHTML = `${gooseDef.emoji} ${gooseDef.name} → ${mode.emoji} ${mode.label} ${
        (!job.done && job.waitingSelection) ? '<span class="ml-1.5 px-2 py-0.5 rounded-full bg-violet-100 text-violet-950 text-[10px]">En attente de lancement</span>' : ''
      }`;
    }
    if (infoEl) infoEl.innerHTML = `Rendement : <strong>${formatPoultryModeQty(mode.id, totalQty)}</strong> (${formatPoultryUnitPrice(mode)} • ${mode.time} s)`;
    if (startBtn) startBtn.textContent = `▶ Lancer (${mode.label})`;

    document.querySelectorAll(`[data-gws-mode-btn^="${jobIndex}:"]`).forEach((btn) => {
      const btnModeId = btn.dataset.gwsModeBtn.split(':')[1];
      btn.className = btnModeId === job.modeId
        ? 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-violet-700 text-white border-violet-800 cursor-pointer'
        : 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-violet-50/70 hover:bg-violet-100 text-[#2c2118] border-violet-200 cursor-pointer';
    });
  }

  function selectGooseWorkshopModeButton(jobIndex, newModeId) {
    const job = state.gooseWorkshop[jobIndex];
    if (!job || job.done || !GOOSE_WORKSHOP_MODES[newModeId]) return;
    job.modeId = newModeId;
    job.progress = 0;
    job.waitingSelection = true;
    syncGooseWorkshopJobCard(jobIndex);
    saveState();
  }

  function startGooseWorkshopJob(jobIndex) {
    const job = state.gooseWorkshop[jobIndex];
    if (!job || job.done) return;
    job.modeId = resolveCutForSpecies('goose', job.modeId);
    job.waitingSelection = false;
    job.progress = 0;
    notify(`Découpe oie lancée : ${GOOSE_WORKSHOP_MODES[job.modeId].label}.`, 'info');
    renderStructure();
    saveState();
  }

  function cancelGooseWorkshopJob(jobIndex) {
    const geeseCap = getBuildingCapacity('geese');
    const job = state.gooseWorkshop[jobIndex];
    if (!job || job.done) return;
    if (state.geese.length >= geeseCap) return notify(`L’enclos oies est plein (${geeseCap}/${geeseCap}).`, 'error');
    const birdType = GOOSE_IDS.includes(job.henTypeId) ? job.henTypeId : 'oie';
    state.gooseWorkshop.splice(jobIndex, 1);
    state.geese.push({ id: Date.now() + Math.random(), typeId: birdType, progress: 0, readyEggs: 0, usedBarley: false, usedMealMix: false, usedGrass: false });
    notify('Oie renvoyée dans l’enclos des oies.', 'info');
    renderStructure();
    saveState();
  }

  function collectGooseWorkshopJob(jobIndex) {
    const job = state.gooseWorkshop[jobIndex];
    if (!job || !job.done) return;
    const validModeId = resolveCutForSpecies('goose', job.modeId);
    const mode = GOOSE_WORKSHOP_MODES[validModeId];
    const totalQty = getGooseJobQty(job);
    state.market[mode.id] = (state.market[mode.id] || 0) + totalQty;
    notify(`+${formatPoultryModeQty(mode.id, totalQty)} de ${mode.label} envoyé au marché ! Clique sur « Tout vendre » pour encaisser.`, 'success');
    state.gooseWorkshop.splice(jobIndex, 1);
    renderStructure();
    saveState();
  }

  // --- BOVINS, LAITERIE & ATELIER BOVIN ---

  function startBreeding() {
    const cattleCap = getBuildingCapacity('cattle');
    if (state.breedingJob) return notify('Un accouplement bovin est déjà en cours.', 'info');
    if (!hasAdultCow() || !hasAdultBull()) return notify('Il faut au moins 1 Vache Laitière adulte et 1 Bœuf Charolais adulte dans l’étable.', 'error');
    if (state.cattle.length >= cattleCap) return notify(`L’étable est pleine (${cattleCap}/${cattleCap}).`, 'error');
    const targetId = state.breedTarget === 'taurillon' ? 'taurillon' : 'veau_laitier';
    state.breedingJob = { targetTypeId: targetId, progress: 0, done: false };
    notify(`Accouplement gratuit lancé (${CATTLE_TYPES[targetId].name}) !`, 'success');
    renderStructure();
    saveState();
  }

  function collectBornCattle() {
    const cattleCap = getBuildingCapacity('cattle');
    const job = state.breedingJob;
    if (!job || !job.done) return;
    if (state.cattle.length >= cattleCap) return notify(`L’étable est pleine (${cattleCap}/${cattleCap}).`, 'error');
    const targetDef = CATTLE_TYPES[job.targetTypeId] || CATTLE_TYPES.veau_laitier;
    state.cattle.push({ id: Date.now() + Math.random(), typeId: targetDef.id, growth: 0, progress: 0, readyMilk: 0, fatteningLevel: 0, rationActive: null, fedWithSilage: false, fedWithBarley: false, fedWithMeal: false });
    state.breedingJob = null;
    notify(`🎉 Un(e) ${targetDef.name} vient de naître dans l’étable gratuitement !`, 'success');
    renderStructure();
    saveState();
  }

  function buyCattle(typeId) {
    const cattleCap = getBuildingCapacity('cattle');
    const def = CATTLE_TYPES[typeId];
    if (!def) return;
    if (state.cattle.length >= cattleCap) return notify(`Étable pleine (${cattleCap} bovins max).`, 'error');
    if (state.cash < def.cost) return notify('Fonds insuffisants pour acheter ce bovin.', 'error');
    spendCash(def.cost, `Achat ${def.name}`);
    const isYoung = def.growTime > 0;
    state.cattle.push({ id: Date.now() + Math.random(), typeId, growth: isYoung ? 0 : 100, progress: 0, readyMilk: 0, fatteningLevel: 0, rationActive: null, fedWithSilage: false, fedWithBarley: false, fedWithMeal: false });
    notify(`${def.name} ajouté(e) à l’étable !`, 'success');
    renderStructure();
    saveState();
  }

  function buyHay() {
    if (state.cash < 8) return notify('Il faut 8,00 € pour 10 bottes de foin.', 'error');
    spendCash(8, 'Achat +10 Foin');
    state.hayStock += 10;
    renderStructure();
    saveState();
  }

  function collectMilk() {
    let count = 0;
    state.cattle.forEach((c) => {
      if ((c.readyMilk || 0) > 0) {
        state.barn.bidon_lait = (state.barn.bidon_lait || 0) + c.readyMilk;
        count += c.readyMilk;
        c.readyMilk = 0;
      }
    });
    if (count > 0) {
      notify(`${count} bidon(s) de lait envoyé(s) dans la grange.`, 'success');
      renderStructure();
      saveState();
    } else {
      notify('Aucun bidon de lait prêt pour le moment.', 'info');
    }
  }

  function sendCattleToWorkshop(cattleIndex) {
    const animal = state.cattle[cattleIndex];
    if (!animal) return;
    const def = CATTLE_TYPES[animal.typeId];
    if (def && def.growTime > 0 && (animal.growth || 0) < 100) {
      return notify(`${def.name} est encore jeune (${Math.floor(animal.growth || 0)}%). Attends qu’il soit adulte à 100%.`, 'error');
    }
    if (state.cattleWorkshop.length >= MAX_CATTLE_WORKSHOP_JOBS) return notify(`L’Atelier Bovin est plein (${MAX_CATTLE_WORKSHOP_JOBS} postes max).`, 'error');
    const [removed] = state.cattle.splice(cattleIndex, 1);
    state.cattleWorkshop.push({
      id: Date.now() + Math.random(),
      cattleTypeId: removed.typeId,
      fatteningLevel: removed.fatteningLevel || 0,
      modeId: 'steak_hache',
      progress: 0,
      done: false,
      waitingSelection: true
    });
    notify(`${def.name} envoyé(e) à l’Atelier Bovin : choisis la découpe puis clique sur Lancer.`, 'info');
    renderStructure();
    saveState();
  }

  function startDairyJob(productId) {
    const prod = DAIRY_PRODUCTS[productId];
    if (!prod || !prod.milkCost) return;
    const availMilk = state.barn.bidon_lait || 0;
    if (availMilk < prod.milkCost) return notify(`Il faut ${prod.milkCost} bidon(s) de lait en grange.`, 'error');
    if (state.dairyJobs.length >= MAX_DAIRY_JOBS) return notify(`La laiterie est pleine (${MAX_DAIRY_JOBS} cuves max).`, 'error');
    state.barn.bidon_lait -= prod.milkCost;
    if (state.barn.bidon_lait <= 0) delete state.barn.bidon_lait;
    state.dairyJobs.push({ id: Date.now() + Math.random(), productId, progress: 0, done: false });
    notify(`Fabrication lancée : ${prod.name}.`, 'info');
    renderStructure();
    saveState();
  }

  function collectDairyJob(jobIndex) {
    const job = state.dairyJobs[jobIndex];
    if (!job || !job.done) return;
    const prod = DAIRY_PRODUCTS[job.productId];
    state.barn[prod.id] = (state.barn[prod.id] || 0) + 1;
    notify(`+1 ${prod.name} envoyé en grange !`, 'success');
    state.dairyJobs.splice(jobIndex, 1);
    renderStructure();
    saveState();
  }

  function getCattleJobPortions(job) {
    const def = CATTLE_TYPES[job.cattleTypeId] || CATTLE_TYPES.vache_laitiere;
    const mode = CATTLE_WORKSHOP_MODES[job.modeId] || CATTLE_WORKSHOP_MODES.steak_hache;
    return Math.round(mode.portions500g * def.meatMult) + Math.min(4, job.fatteningLevel || 0);
  }

  function syncCattleWorkshopJobCard(jobIndex) {
    const job = state.cattleWorkshop[jobIndex];
    if (!job) return;
    const def = CATTLE_TYPES[job.cattleTypeId];
    const mode = CATTLE_WORKSHOP_MODES[job.modeId] || CATTLE_WORKSHOP_MODES.steak_hache;
    const totalPortions = getCattleJobPortions(job);

    const titleEl = document.querySelector(`[data-cws-title="${jobIndex}"]`);
    const infoEl = document.querySelector(`[data-cws-info="${jobIndex}"]`);
    const startBtn = document.querySelector(`[data-cws-start="${jobIndex}"]`);

    if (titleEl) {
      titleEl.innerHTML = `${def.emoji} ${def.name} → ${mode.emoji} ${mode.label} ${
        (!job.done && job.waitingSelection) ? '<span class="ml-1.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px]">En attente de lancement</span>' : ''
      }`;
    }
    if (infoEl) infoEl.innerHTML = `Rendement : <strong>${formatWeight500g(totalPortions)}</strong> (${euro(mode.pricePer500g)} / 500 g • ${mode.time} s)`;
    if (startBtn) startBtn.textContent = `▶ Lancer (${mode.label})`;

    document.querySelectorAll(`[data-cws-mode-btn^="${jobIndex}:"]`).forEach((btn) => {
      const btnModeId = btn.dataset.cwsModeBtn.split(':')[1];
      btn.className = btnModeId === job.modeId
        ? 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-rose-700 text-white border-rose-800 cursor-pointer'
        : 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-sky-50/70 hover:bg-sky-100 text-[#2c2118] border-[#e2d2b5] cursor-pointer';
    });
  }

  function selectCattleWorkshopModeButton(jobIndex, newModeId) {
    const job = state.cattleWorkshop[jobIndex];
    if (!job || job.done || !CATTLE_WORKSHOP_MODES[newModeId]) return;
    job.modeId = newModeId;
    job.progress = 0;
    job.waitingSelection = true;
    syncCattleWorkshopJobCard(jobIndex);
    saveState();
  }

  function startCattleWorkshopJob(jobIndex) {
    const job = state.cattleWorkshop[jobIndex];
    if (!job || job.done) return;
    job.waitingSelection = false;
    job.progress = 0;
    notify(`Découpe bovine lancée : ${(CATTLE_WORKSHOP_MODES[job.modeId] || CATTLE_WORKSHOP_MODES.steak_hache).label}.`, 'info');
    renderStructure();
    saveState();
  }

  function cancelCattleWorkshopJob(jobIndex) {
    const cattleCap = getBuildingCapacity('cattle');
    const job = state.cattleWorkshop[jobIndex];
    if (!job || job.done) return;
    if (state.cattle.length >= cattleCap) return notify(`L’étable est pleine (${cattleCap}/${cattleCap}), impossible de renvoyer la bête.`, 'error');
    state.cattleWorkshop.splice(jobIndex, 1);
    state.cattle.push({ id: Date.now() + Math.random(), typeId: job.cattleTypeId, growth: 100, progress: 0, readyMilk: 0, fatteningLevel: job.fatteningLevel || 0, rationActive: null, fedWithSilage: false, fedWithBarley: false, fedWithMeal: false });
    notify('Bovin renvoyé à l’étable.', 'info');
    renderStructure();
    saveState();
  }

  function collectCattleWorkshopJob(jobIndex) {
    const job = state.cattleWorkshop[jobIndex];
    if (!job || !job.done) return;
    const mode = CATTLE_WORKSHOP_MODES[job.modeId];
    const total500g = getCattleJobPortions(job);
    state.market[mode.id] = (state.market[mode.id] || 0) + total500g;
    notify(`+${formatWeight500g(total500g)} de ${mode.label} envoyé au marché ! Clique sur « Tout vendre » pour encaisser.`, 'success');
    state.cattleWorkshop.splice(jobIndex, 1);
    renderStructure();
    saveState();
  }

  // --- COCHONS & ATELIER PORCIN ---

  function startPigBreeding() {
    const pigsCap = getBuildingCapacity('pigs');
    if (state.pigBreedingJob) return notify('Un accouplement porcin est déjà en cours.', 'info');
    if (!hasAdultSow() || !hasAdultBoar()) return notify('Il faut au moins 1 Truie adulte et 1 Verrat adulte dans la porcherie.', 'error');
    if (state.pigs.length >= pigsCap) return notify(`La porcherie est pleine (${pigsCap}/${pigsCap}).`, 'error');
    const targetId = state.pigBreedTarget === 'porcelet_verrat' ? 'porcelet_verrat' : 'porcelet_truie';
    state.pigBreedingJob = { targetTypeId: targetId, progress: 0, done: false };
    notify(`Accouplement gratuit lancé (${PIG_TYPES[targetId].name}) !`, 'success');
    renderStructure();
    saveState();
  }

  function collectBornPig() {
    const pigsCap = getBuildingCapacity('pigs');
    const job = state.pigBreedingJob;
    if (!job || !job.done) return;
    if (state.pigs.length >= pigsCap) return notify(`La porcherie est pleine (${pigsCap}/${pigsCap}).`, 'error');
    const targetDef = PIG_TYPES[job.targetTypeId] || PIG_TYPES.porcelet_truie;
    state.pigs.push({ id: Date.now() + Math.random(), typeId: targetDef.id, growth: 0, progress: 0, fatteningLevel: 0, rationActive: null, fedWithRoots: false, fedWithBarley: false, fedWithMeal: false });
    state.pigBreedingJob = null;
    notify(`🎉 Un ${targetDef.name} vient de naître dans la porcherie gratuitement !`, 'success');
    renderStructure();
    saveState();
  }

  function buyPig(typeId) {
    const pigsCap = getBuildingCapacity('pigs');
    const def = PIG_TYPES[typeId];
    if (!def) return;
    if (state.pigs.length >= pigsCap) return notify(`Porcherie pleine (${pigsCap} cochons max).`, 'error');
    if (state.cash < def.cost) return notify('Fonds insuffisants pour acheter ce cochon.', 'error');
    spendCash(def.cost, `Achat ${def.name}`);
    const isYoung = def.growTime > 0;
    state.pigs.push({ id: Date.now() + Math.random(), typeId, growth: isYoung ? 0 : 100, progress: 0, fatteningLevel: 0, rationActive: null, fedWithRoots: false, fedWithBarley: false, fedWithMeal: false });
    notify(`${def.name} ajouté(e) à la porcherie !`, 'success');
    renderStructure();
    saveState();
  }

  function buySwill() {
    if (state.cash < 6) return notify('Il faut 6,00 € pour 10 provendes.', 'error');
    spendCash(6, 'Achat +10 Provende');
    state.swillStock += 10;
    renderStructure();
    saveState();
  }

  function sendPigToWorkshop(pigIndex) {
    const pig = state.pigs[pigIndex];
    if (!pig) return;
    const def = PIG_TYPES[pig.typeId];
    if (def && def.growTime > 0 && (pig.growth || 0) < 100) {
      return notify(`${def.name} est encore jeune (${Math.floor(pig.growth || 0)}%). Attends qu’il soit adulte à 100%.`, 'error');
    }
    if (state.pigWorkshop.length >= MAX_PIG_WORKSHOP_JOBS) return notify(`L’Atelier Porcin est plein (${MAX_PIG_WORKSHOP_JOBS} postes max).`, 'error');
    const [removed] = state.pigs.splice(pigIndex, 1);
    state.pigWorkshop.push({
      id: Date.now() + Math.random(),
      pigTypeId: removed.typeId,
      fatteningLevel: removed.fatteningLevel || 0,
      modeId: 'cotelettes_porc',
      progress: 0,
      done: false,
      waitingSelection: true
    });
    notify(`${def.name} envoyé(e) à l’Atelier Porcin : choisis la découpe puis clique sur Lancer.`, 'info');
    renderStructure();
    saveState();
  }

  function getPigJobPortions(job) {
    const def = PIG_TYPES[job.pigTypeId] || PIG_TYPES.truie;
    const mode = PIG_WORKSHOP_MODES[job.modeId] || PIG_WORKSHOP_MODES.cotelettes_porc;
    return Math.round(mode.portions500g * def.meatMult) + Math.min(4, job.fatteningLevel || 0);
  }

  function syncPigWorkshopJobCard(jobIndex) {
    const job = state.pigWorkshop[jobIndex];
    if (!job) return;
    const def = PIG_TYPES[job.pigTypeId];
    const mode = PIG_WORKSHOP_MODES[job.modeId] || PIG_WORKSHOP_MODES.cotelettes_porc;
    const totalPortions = getPigJobPortions(job);

    const titleEl = document.querySelector(`[data-pws-title="${jobIndex}"]`);
    const infoEl = document.querySelector(`[data-pws-info="${jobIndex}"]`);
    const startBtn = document.querySelector(`[data-pws-start="${jobIndex}"]`);

    if (titleEl) {
      titleEl.innerHTML = `${def.emoji} ${def.name} → ${mode.emoji} ${mode.label} ${
        (!job.done && job.waitingSelection) ? '<span class="ml-1.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px]">En attente de lancement</span>' : ''
      }`;
    }
    if (infoEl) infoEl.innerHTML = `Rendement : <strong>${formatWeight500g(totalPortions)}</strong> (${euro(mode.pricePer500g)} / 500 g • ${mode.time} s)`;
    if (startBtn) startBtn.textContent = `▶ Lancer (${mode.label})`;

    document.querySelectorAll(`[data-pws-mode-btn^="${jobIndex}:"]`).forEach((btn) => {
      const btnModeId = btn.dataset.pwsModeBtn.split(':')[1];
      btn.className = btnModeId === job.modeId
        ? 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-pink-700 text-white border-pink-800 cursor-pointer'
        : 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-pink-50/70 hover:bg-pink-100 text-[#2c2118] border-[#e2d2b5] cursor-pointer';
    });
  }

  function selectPigWorkshopModeButton(jobIndex, newModeId) {
    const job = state.pigWorkshop[jobIndex];
    if (!job || job.done || !PIG_WORKSHOP_MODES[newModeId]) return;
    job.modeId = newModeId;
    job.progress = 0;
    job.waitingSelection = true;
    syncPigWorkshopJobCard(jobIndex);
    saveState();
  }

  function startPigWorkshopJob(jobIndex) {
    const job = state.pigWorkshop[jobIndex];
    if (!job || job.done) return;
    job.waitingSelection = false;
    job.progress = 0;
    notify(`Préparation porcine lancée : ${(PIG_WORKSHOP_MODES[job.modeId] || PIG_WORKSHOP_MODES.cotelettes_porc).label}.`, 'info');
    renderStructure();
    saveState();
  }

  function cancelPigWorkshopJob(jobIndex) {
    const pigsCap = getBuildingCapacity('pigs');
    const job = state.pigWorkshop[jobIndex];
    if (!job || job.done) return;
    if (state.pigs.length >= pigsCap) return notify(`La porcherie est pleine (${pigsCap}/${pigsCap}), impossible de renvoyer le cochon.`, 'error');
    state.pigWorkshop.splice(jobIndex, 1);
    state.pigs.push({ id: Date.now() + Math.random(), typeId: job.pigTypeId, growth: 100, progress: 0, fatteningLevel: job.fatteningLevel || 0, rationActive: null, fedWithRoots: false, fedWithBarley: false, fedWithMeal: false });
    notify('Cochon renvoyé à la porcherie.', 'info');
    renderStructure();
    saveState();
  }

  function collectPigWorkshopJob(jobIndex) {
    const job = state.pigWorkshop[jobIndex];
    if (!job || !job.done) return;
    const mode = PIG_WORKSHOP_MODES[job.modeId];
    const total500g = getPigJobPortions(job);
    state.market[mode.id] = (state.market[mode.id] || 0) + total500g;
    notify(`+${formatWeight500g(total500g)} de ${mode.label} envoyé au marché ! Clique sur « Tout vendre » pour encaisser.`, 'success');
    state.pigWorkshop.splice(jobIndex, 1);
    renderStructure();
    saveState();
  }

  // --- BOUTIQUE, GRANGE, SILO & MARCHÉ ---

  function buySeed(cropId, qty) {
    if (!CROPS[cropId]) return;
    const total = CROPS[cropId].cost * qty;
    if (state.cash < total) return notify('Fonds insuffisants.', 'error');
    spendCash(total, `Graines ${CROPS[cropId].name} (x${qty})`);
    state.seeds[cropId] = (state.seeds[cropId] || 0) + qty;
    state.selectedSeed = cropId;
    renderStructure();
    saveState();
  }

  function moveToMarket(itemId, qty) {
    const avail = state.barn[itemId] || 0;
    const move = Math.min(avail, qty);
    if (move <= 0) return;
    state.barn[itemId] -= move;
    if (state.barn[itemId] <= 0) delete state.barn[itemId];
    state.market[itemId] = (state.market[itemId] || 0) + move;
    renderStructure();
    saveState();
  }

  function sellMarketItem(itemId) {
    const qty = state.market[itemId] || 0;
    if (qty <= 0) return;
    const info = getItemInfo(itemId);
    const gain = qty * info.sell;
    state.market[itemId] = 0;
    delete state.market[itemId];
    earnCash(gain, `Vente ${info.name}`);
    notify(`Vendu pour ${euro(gain)} !`, 'success');
    renderStructure();
    saveState();
  }

  function sellAllMarket() {
    let total = 0;
    Object.keys(state.market).forEach((id) => {
      const qty = state.market[id] || 0;
      if (qty > 0) {
        total += qty * getItemInfo(id).sell;
        delete state.market[id];
      }
    });
    if (total > 0) {
      earnCash(total, 'Vente tout l’étal');
      notify(`Tout l’étal vendu pour ${euro(total)} !`, 'success');
      renderStructure();
      saveState();
    } else {
      notify('Aucun article sur l’étal du marché à vendre.', 'info');
    }
  }

  function getCattleCardSummary(c) {
    const def = CATTLE_TYPES[c.typeId];
    const tags = [];
    if (c.fedWithSilage) tags.push('🌿+25%');
    if (c.fedWithBarley) tags.push('🌾+15%');
    if (c.fedWithMeal) tags.push('🌼+20%');
    const boostTag = tags.length > 0 ? ` ${tags.join(' ')}` : '';
    if (def.growTime > 0 && (c.growth || 0) < 100) return `Jeune${boostTag} • ${Math.floor(c.growth || 0)}%`;
    return def.producesMilk
      ? ((c.readyMilk || 0) > 0 ? `🥛 x${c.readyMilk}${boostTag}` : `${Math.floor(c.progress)}%${boostTag}`)
      : `Engr. +${c.fatteningLevel || 0} (${Math.floor(c.progress)}%)${boostTag}`;
  }

  function getCattleBarPercent(c) {
    const def = CATTLE_TYPES[c.typeId];
    if (def.growTime > 0 && (c.growth || 0) < 100) return Math.min(100, c.growth || 0);
    return Math.min(100, c.progress || 0);
  }

  function getPigCardSummary(p) {
    const def = PIG_TYPES[p.typeId];
    const tags = [];
    if (p.fedWithRoots) tags.push('🥗+20%');
    if (p.fedWithBarley) tags.push('🌾+15%');
    if (p.fedWithMeal) tags.push('🌼+17,5%');
    const boostTag = tags.length > 0 ? ` ${tags.join(' ')}` : '';
    if (def.growTime > 0 && (p.growth || 0) < 100) return `Porcelet${boostTag} • ${Math.floor(p.growth || 0)}%`;
    return `Engr. +${p.fatteningLevel || 0} (${Math.floor(p.progress)}%)${boostTag}`;
  }

  function getPigBarPercent(p) {
    const def = PIG_TYPES[p.typeId];
    if (def.growTime > 0 && (p.growth || 0) < 100) return Math.min(100, p.growth || 0);
    return Math.min(100, p.progress || 0);
  }

  function formatBirdBoostSuffix(bird, includeGrass = false) {
    const tags = [];
    if (bird.usedBarley) tags.push('🌾+20%');
    if (bird.usedMealMix) tags.push('🌼12,5%');
    if (includeGrass && bird.usedGrass) tags.push('🌿+15%');
    return tags.length > 0 ? ` ${tags.join(' ')}` : '';
  }

  function updateClockDisplay() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');

    const clockEl = document.getElementById('clockDisplay');
    if (clockEl) clockEl.textContent = `${hours} : ${minutes} ${seconds}`;

    const secondsSinceMidnight = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const ratio = secondsSinceMidnight / 86400;

    const dayBarEl = document.getElementById('dayProgressBar');
    if (dayBarEl) dayBarEl.style.width = `${(ratio * 100).toFixed(1)}%`;
  }

  function renderStructure() {
    updateSectionVisibilityUI();

    const coopTier = getBuildingTier('coop');
    const coopCap = getBuildingCapacity('coop');
    const ducksTier = getBuildingTier('ducks');
    const ducksCap = getBuildingCapacity('ducks');
    const geeseTier = getBuildingTier('geese');
    const geeseCap = getBuildingCapacity('geese');
    const cattleTier = getBuildingTier('cattle');
    const cattleCap = getBuildingCapacity('cattle');
    const pigsTier = getBuildingTier('pigs');
    const pigsCap = getBuildingCapacity('pigs');

    const cashEl = document.getElementById('cashDisplay');
    if (cashEl) cashEl.textContent = euro(state.cash);
    const dayEl = document.getElementById('dayDisplay');
    if (dayEl) dayEl.textContent = `Jour ${state.day}`;
    updateClockDisplay();
    const ledgerDayEl = document.getElementById('ledgerDayLabel');
    if (ledgerDayEl) ledgerDayEl.textContent = `Jour ${state.day}`;

    const oilMillBadgeEl = document.getElementById('oilMillBadge');
    if (oilMillBadgeEl) oilMillBadgeEl.textContent = `${state.oilMillJobs.length} / ${MAX_OIL_MILL_JOBS} presses`;
    const coopBadgeEl = document.getElementById('coopBadge');
    if (coopBadgeEl) coopBadgeEl.textContent = `Palier ${coopTier} • ${state.hens.length} / ${coopCap}`;
    const ducksBadgeEl = document.getElementById('ducksBadge');
    if (ducksBadgeEl) ducksBadgeEl.textContent = `Palier ${ducksTier} • ${state.ducks.length} / ${ducksCap}`;
    const geeseBadgeEl = document.getElementById('geeseBadge');
    if (geeseBadgeEl) geeseBadgeEl.textContent = `Palier ${geeseTier} • ${state.geese.length} / ${geeseCap}`;
    const incBadgeEl = document.getElementById('incubatorBadge');
    if (incBadgeEl) incBadgeEl.textContent = `${state.incubator.length} / ${MAX_INCUBATOR_SLOTS}`;
    const duckIncBadgeEl = document.getElementById('duckIncubatorBadge');
    if (duckIncBadgeEl) duckIncBadgeEl.textContent = `${state.duckIncubator.length} / ${MAX_INCUBATOR_SLOTS}`;
    const gooseIncBadgeEl = document.getElementById('gooseIncubatorBadge');
    if (gooseIncBadgeEl) gooseIncBadgeEl.textContent = `${state.gooseIncubator.length} / ${MAX_INCUBATOR_SLOTS}`;
    const wsBadgeEl = document.getElementById('workshopBadge');
    if (wsBadgeEl) wsBadgeEl.textContent = `${state.workshop.length} / ${MAX_WORKSHOP_JOBS} postes`;
    const duckWsBadgeEl = document.getElementById('duckWorkshopBadge');
    if (duckWsBadgeEl) duckWsBadgeEl.textContent = `${state.duckWorkshop.length} / ${MAX_WORKSHOP_JOBS} postes`;
    const gooseWsBadgeEl = document.getElementById('gooseWorkshopBadge');
    if (gooseWsBadgeEl) gooseWsBadgeEl.textContent = `${state.gooseWorkshop.length} / ${MAX_WORKSHOP_JOBS} postes`;
    const cattleBadgeEl = document.getElementById('barnCattleBadge');
    if (cattleBadgeEl) cattleBadgeEl.textContent = `Palier ${cattleTier} • ${state.cattle.length} / ${cattleCap} bovins`;
    const dairyBadgeEl = document.getElementById('dairyBadge');
    if (dairyBadgeEl) dairyBadgeEl.textContent = `${state.dairyJobs.length} / ${MAX_DAIRY_JOBS} cuves`;
    const cwsBadgeEl = document.getElementById('cattleWorkshopBadge');
    if (cwsBadgeEl) cwsBadgeEl.textContent = `${state.cattleWorkshop.length} / ${MAX_CATTLE_WORKSHOP_JOBS} postes`;
    const pigstyBadgeEl = document.getElementById('pigstyBadge');
    if (pigstyBadgeEl) pigstyBadgeEl.textContent = `Palier ${pigsTier} • ${state.pigs.length} / ${pigsCap} cochons`;
    const pwsBadgeEl = document.getElementById('pigWorkshopBadge');
    if (pwsBadgeEl) pwsBadgeEl.textContent = `${state.pigWorkshop.length} / ${MAX_PIG_WORKSHOP_JOBS} postes`;

    // Suivi journalier
    const ledgerBox = document.getElementById('ledgerBox');
    if (ledgerBox) {
      const incomeVal = state.dailyIncome || 0;
      const expenseVal = state.dailyExpense || 0;
      const netVal = incomeVal - expenseVal;
      const entries = Array.isArray(state.ledger) ? state.ledger : [];

      ledgerBox.innerHTML = `
        <div class="grid grid-cols-3 gap-2 text-xs">
          <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
            <div class="text-[10px] uppercase font-bold text-emerald-800">Recettes Jour</div>
            <div id="dailyIncomeVal" class="font-bold font-display text-sm text-emerald-950 mt-0.5">+${euro(incomeVal)}</div>
          </div>
          <div class="bg-rose-50 border border-rose-200 rounded-xl p-2.5">
            <div class="text-[10px] uppercase font-bold text-rose-800">Dépenses Jour</div>
            <div id="dailyExpenseVal" class="font-bold font-display text-sm text-rose-950 mt-0.5">-${euro(expenseVal)}</div>
          </div>
          <div class="bg-amber-50 border border-amber-200 rounded-xl p-2.5">
            <div class="text-[10px] uppercase font-bold text-amber-800">Bilan Net</div>
            <div id="dailyNetVal" class="font-bold font-display text-sm ${netVal >= 0 ? 'text-emerald-800' : 'text-rose-800'} mt-0.5">${netVal >= 0 ? '+' : ''}${euro(netVal)}</div>
          </div>
        </div>

        <div class="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
          ${entries.length === 0
            ? '<p class="text-xs text-[#6c5a49] italic">Aucune opération enregistrée aujourd’hui.</p>'
            : entries.map((item) => {
                const isIncome = item.type === 'income';
                return `
                  <div class="flex items-center justify-between gap-2 border border-[#efe4ce] rounded-xl px-2.5 py-1.5 bg-white text-xs">
                    <div class="truncate">
                      <span class="font-semibold text-[#2c2118]">${item.label}</span>
                      <span class="text-[10px] text-[#8a7663] ml-1.5">${item.time || ''}</span>
                    </div>
                    <span class="font-bold whitespace-nowrap ${isIncome ? 'text-emerald-700' : 'text-rose-700'}">
                      ${isIncome ? '+' : '-'}${euro(item.amount)}
                    </span>
                  </div>
                `;
              }).join('')}
        </div>
      `;
    }

    // Sélecteur de graines
    const seedSel = document.getElementById('seedSelector');
    if (seedSel) {
      seedSel.innerHTML = Object.values(CROPS).map((c) => {
        const active = state.selectedSeed === c.id;
        return `<button type="button" data-pick-seed="${c.id}" class="px-2.5 py-1 rounded-xl text-xs font-bold border ${active ? 'bg-emerald-700 text-white border-emerald-800' : 'bg-white text-stone-800 border-stone-300'}">${c.emoji} ${c.name} (${state.seeds[c.id] || 0})</button>`;
      }).join('');
      seedSel.querySelectorAll('[data-pick-seed]').forEach((b) => {
        b.addEventListener('click', () => {
          state.selectedSeed = b.dataset.pickSeed;
          renderStructure();
          saveState();
        });
      });
    }

    // Parcelles classiques
    const plotsGrid = document.getElementById('plotsGrid');
    if (plotsGrid) {
      plotsGrid.innerHTML = state.plots.map((p, i) => {
        if (!p.unlocked) {
          return `<button type="button" data-plot="${i}" class="rounded-2xl border-2 border-dashed border-stone-300 bg-stone-100 p-3 min-h-[100px] flex flex-col items-center justify-center text-xs font-bold text-stone-600">🔒 #${i + 1} (${euro(p.unlockCost)})</button>`;
        }
        if (!p.cropId) {
          const c = CROPS[state.selectedSeed] || CROPS.radis;
          return `<button type="button" data-plot="${i}" class="rounded-2xl border-2 border-amber-800/40 bg-amber-900/15 hover:bg-amber-900/25 p-3 min-h-[100px] flex flex-col items-center justify-center text-xs font-bold text-amber-950">➕ Semer ${c.name}</button>`;
        }
        const c = CROPS[p.cropId];
        const ready = p.progress >= 100;
        const harvestLabel = c.id === 'Maïs'
          ? `✨ Récolter (+${HARVEST_QTY} L)`
          : c.id === 'Orge'
          ? `✨ Récolter (+${HARVEST_QTY} Orge)`
          : `✨ Récolter (+${HARVEST_QTY})`;
        return `
          <button type="button" data-plot="${i}" class="rounded-2xl border-2 ${ready ? 'border-amber-500 bg-amber-50' : 'border-emerald-700/40 bg-emerald-50/70'} p-3 min-h-[100px] flex flex-col justify-between text-left">
            <div class="flex justify-between text-xs font-bold"><span>${ready ? c.emoji : c.sprout} ${c.name}</span><span data-plot-pct="${i}">${Math.floor(p.progress)}%</span></div>
            <div class="w-full h-2 bg-stone-200 rounded-full overflow-hidden"><div data-plot-bar="${i}" class="h-full ${ready ? 'bg-amber-500' : 'bg-emerald-600'}" style="width:${Math.min(100, p.progress)}%"></div></div>
            <div class="text-[11px] font-bold ${ready ? 'text-amber-800' : 'text-emerald-800'}">${ready ? harvestLabel : 'En pousse...'}</div>
          </button>
        `;
      }).join('');
      plotsGrid.querySelectorAll('[data-plot]').forEach((b) => b.addEventListener('click', () => onPlotClick(Number(b.dataset.plot))));
    }

    // Parcelles foin
    const hayPlotsGrid = document.getElementById('hayPlotsGrid');
    if (hayPlotsGrid) {
      hayPlotsGrid.innerHTML = state.hayPlots.map((hp, i) => {
        const ready = hp.progress >= 100;
        return `
          <button type="button" data-hay-plot="${i}"
            class="rounded-2xl border-2 ${ready ? 'border-lime-600 bg-lime-100/90 hover:bg-lime-200/80' : 'border-lime-700/30 bg-lime-50/60'} p-2.5 min-h-[98px] flex flex-col justify-between text-left transition-colors">
            <div class="flex justify-between items-center text-[11px] font-bold gap-1">
              <span>${ready ? '🌾' : '🌿'} Foin #${i + 1}</span>
              <span data-hay-plot-pct="${i}">${Math.floor(hp.progress)}%</span>
            </div>
            <div class="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
              <div data-hay-plot-bar="${i}" class="h-full ${ready ? 'bg-lime-600' : 'bg-emerald-500'}" style="width:${Math.min(100, hp.progress)}%"></div>
            </div>
            <div data-hay-plot-status="${i}" class="text-[10px] font-bold ${ready ? 'text-lime-900' : 'text-emerald-800'}">
              ${ready ? `✨ Faucher (+${HAY_HARVEST_QTY})` : '♻️ Repousse auto'}
            </div>
          </button>
        `;
      }).join('');
      hayPlotsGrid.querySelectorAll('[data-hay-plot]').forEach((b) => b.addEventListener('click', () => onHayPlotClick(Number(b.dataset.hayPlot))));
    }
    const btnHarvestAllHay = document.getElementById('btnHarvestAllHay');
    if (btnHarvestAllHay) btnHarvestAllHay.onclick = harvestAllReadyHayPlots;

    // Huilerie
    const oilMillBox = document.getElementById('oilMillBox');
    if (oilMillBox) {
      const colzaInBarn = state.barn.Colza || 0;
      const tournesolInBarn = state.barn.Tournesol || 0;
      const mealStock = state.rapeseedMealStock || 0;
      const barleyCount = state.barleyStock || 0;
      const canPressColza = colzaInBarn >= OIL_RECIPES.colza.cropCost && state.oilMillJobs.length < MAX_OIL_MILL_JOBS;
      const canPressTournesol = tournesolInBarn >= OIL_RECIPES.tournesol.cropCost && state.oilMillJobs.length < MAX_OIL_MILL_JOBS;

      oilMillBox.innerHTML = `
        <div class="bg-yellow-50/80 border border-yellow-200 rounded-2xl p-3 space-y-2 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-3">
              <span>🌼 Colza grange : <strong>${colzaInBarn}</strong></span>
              <span>🌻 Tournesol grange : <strong>${tournesolInBarn}</strong></span>
              <span>🌾🌼 Tourteau de Colza : <strong id="rapeseedMealVal" class="text-amber-950">${mealStock}</strong></span>
              <span>🌾 Orge énergie : <strong id="oilMillBarleyVal" class="text-emerald-900">${barleyCount}</strong></span>
            </div>
            <span class="text-[11px] font-semibold text-yellow-900">
              Orge = base énergie polyvalente • Colza = Huile + Tourteau
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-3 pt-1.5 border-t border-yellow-200/80">
            <span class="text-[11px] font-bold text-yellow-950">Tourteau :</span>
            <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkMealCattle" type="checkbox" ${state.useMealForCattle ? 'checked' : ''} /><span>🐄 Bovins (+20%)</span></label>
            <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkMealPoultry" type="checkbox" ${state.useMealForPoultry ? 'checked' : ''} /><span>🐔🦆🪿 Volailles (12,5%)</span></label>
            <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkMealPigs" type="checkbox" ${state.useMealForPigs ? 'checked' : ''} /><span>🐷 Porcs (17,5%)</span></label>
          </div>

          <div class="flex flex-wrap items-center gap-3 pt-1.5 border-t border-yellow-200/80">
            <span class="text-[11px] font-bold text-emerald-950">Orge (Énergie) :</span>
            <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkBarleyPoultry" type="checkbox" ${state.useBarleyForPoultry ? 'checked' : ''} /><span>🐔🦆🪿 Volailles (+20%)</span></label>
            <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkBarleyCattle" type="checkbox" ${state.useBarleyForCattle ? 'checked' : ''} /><span>🐄 Ruminants (+15%)</span></label>
            <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkBarleyPigs" type="checkbox" ${state.useBarleyForPigs ? 'checked' : ''} /><span>🐷 Porcs (+15%)</span></label>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <button type="button" id="btnPressColza" ${canPressColza ? '' : 'disabled'} class="btn-farm px-3.5 py-2.5 rounded-2xl bg-yellow-600 text-white font-bold text-left space-y-1">
            <div class="flex justify-between items-center"><span>🌼 Presser Colza (${OIL_RECIPES.colza.cropCost} colza)</span><span>${OIL_RECIPES.colza.time} s</span></div>
            <div class="text-[11px] font-medium text-yellow-50">→ +${OIL_RECIPES.colza.oilYield} Huile de Colza + ${OIL_RECIPES.colza.mealYield} Tourteau de Colza</div>
          </button>

          <button type="button" id="btnPressTournesol" ${canPressTournesol ? '' : 'disabled'} class="btn-farm px-3.5 py-2.5 rounded-2xl bg-amber-600 text-white font-bold text-left space-y-1">
            <div class="flex justify-between items-center"><span>🌻 Presser Tournesol (${OIL_RECIPES.tournesol.cropCost} tournesol)</span><span>${OIL_RECIPES.tournesol.time} s</span></div>
            <div class="text-[11px] font-medium text-amber-50">→ +${OIL_RECIPES.tournesol.oilYield} Huile de Tournesol</div>
          </button>
        </div>

        <div class="space-y-2">
          ${state.oilMillJobs.length === 0
            ? '<p class="text-xs text-[#6c5a49] italic">Aucune presse en cours à l’Huilerie.</p>'
            : state.oilMillJobs.map((job, i) => {
                const recipe = OIL_RECIPES[job.recipeId] || OIL_RECIPES.colza;
                const yieldSummary = job.mealYield > 0 ? `+${job.oilYield} ${recipe.oilName} & +${job.mealYield} Tourteau de Colza` : `+${job.oilYield} ${recipe.oilName}`;
                return `
                  <div class="border border-yellow-200 rounded-xl p-2.5 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div class="flex-1 min-w-[180px]">
                      <div class="font-bold">${job.done ? '✅ Pressage prêt :' : '⚙️ Pressage en cours :'} ${recipe.name} (<span data-oil-pct="${i}">${Math.floor(job.progress)}</span>%)</div>
                      <div class="text-[11px] text-[#6c5a49]">Production : ${yieldSummary}</div>
                      <div class="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden mt-1"><div data-oil-bar="${i}" class="h-full ${job.done ? 'bg-emerald-600' : 'bg-yellow-500'}" style="width:${Math.min(100, job.progress)}%"></div></div>
                    </div>
                    ${job.done ? `<button type="button" data-oil-collect="${i}" class="btn-farm px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-bold">🏚️ Récolter (${yieldSummary})</button>` : ''}
                  </div>
                `;
              }).join('')}
        </div>
      `;

      document.getElementById('btnPressColza')?.addEventListener('click', () => startOilPressing('colza'));
      document.getElementById('btnPressTournesol')?.addEventListener('click', () => startOilPressing('tournesol'));
      document.getElementById('chkMealCattle')?.addEventListener('change', (e) => { state.useMealForCattle = e.target.checked; saveState(); });
      document.getElementById('chkMealPoultry')?.addEventListener('change', (e) => { state.useMealForPoultry = e.target.checked; saveState(); });
      document.getElementById('chkMealPigs')?.addEventListener('change', (e) => { state.useMealForPigs = e.target.checked; saveState(); });
      document.getElementById('chkBarleyPoultry')?.addEventListener('change', (e) => { state.useBarleyForPoultry = e.target.checked; saveState(); });
      document.getElementById('chkBarleyCattle')?.addEventListener('change', (e) => { state.useBarleyForCattle = e.target.checked; saveState(); });
      document.getElementById('chkBarleyPigs')?.addEventListener('change', (e) => { state.useBarleyForPigs = e.target.checked; saveState(); });
      oilMillBox.querySelectorAll('[data-oil-collect]').forEach((b) => b.addEventListener('click', () => collectOilMillJob(Number(b.dataset.oilCollect))));
    }

    // Poulailler
    const coopReadyEggs = getCoopReadyEggs();
    const hasRooster = hasCoopRooster();
    const currentCoopTarget = CHICKEN_IDS.includes(state.poultryBreedTarget) ? state.poultryBreedTarget : 'rousse';
    const coopBreedJob = state.poultryBreedingJob;

    const coopBox = document.getElementById('coopBox');
    if (coopBox) {
      coopBox.innerHTML = `
        ${renderBuildingUpgradePanel('coop', state.hens.length)}

        <div class="flex flex-wrap items-center justify-between gap-2 bg-amber-50/80 border border-amber-200 rounded-2xl p-3 text-xs">
          <div class="flex flex-wrap items-center gap-3">
            <span>🌾 Grain poulailler : <strong id="feedStockVal">${state.feedStock}</strong></span>
            <span>🌾 Orge énergie : <strong id="coopBarleyStockVal" class="text-emerald-900">${state.barleyStock || 0}</strong> <span class="text-emerald-800 font-semibold">(+20% ponte)</span></span>
            <span>🌼 Tourteau colza : <strong id="coopMealStockVal">${state.rapeseedMealStock || 0}</strong> <span class="text-amber-900 font-semibold">(12,5% mélange)</span></span>
            <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkAutoFeed" type="checkbox" ${state.autoFeed ? 'checked' : ''} /><span>Mangeoire auto</span></label>
            <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkCoopUseBarley" type="checkbox" ${state.useBarleyForPoultry ? 'checked' : ''} /><span>Base Orge</span></label>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button id="btnBuyFeed" type="button" class="btn-farm px-2.5 py-1.5 rounded-xl font-bold bg-white border border-amber-300">+10 Grain (4,00 €)</button>
            <button id="btnBuyCoopBarley" type="button" class="btn-farm px-2.5 py-1.5 rounded-xl font-bold bg-emerald-50 border border-emerald-300 text-emerald-950">+10 Orge (8,00 €)</button>
            <button id="btnCollectCoopEggs" type="button" ${coopReadyEggs > 0 ? '' : 'disabled'} class="btn-farm px-3 py-1.5 rounded-xl font-bold bg-emerald-700 text-white">🧺 Ramasser (<span id="readyCoopEggsCountVal">${coopReadyEggs}</span>)</button>
          </div>
        </div>

        <div class="border-2 border-emerald-300/80 bg-emerald-50/50 rounded-2xl p-3 space-y-2.5 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="font-bold text-emerald-950">💑 Accouplement Poule + Coq GRATUIT (${POULTRY_BREEDING_SECONDS}s)</div>
            <span class="text-[11px] font-semibold ${hasRooster ? 'text-emerald-800' : 'text-amber-800'}">${hasRooster ? '✅ Coq Fermier présent' : '⚠️ Besoin 1 Coq Fermier au poulailler'}</span>
          </div>
          ${!coopBreedJob ? `
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">
                ${CHICKEN_IDS.map((id) => `<button type="button" data-coop-breed-target="${HENS[id].id}" class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${currentCoopTarget === HENS[id].id ? 'bg-emerald-700 text-white border-emerald-800' : 'bg-white text-stone-800 border-stone-300'}">${HENS[id].emoji} ${HENS[id].name}</button>`).join('')}
              </div>
              <button id="btnStartCoopBreeding" type="button" ${hasRooster && state.hens.length < coopCap ? '' : 'disabled'} class="btn-farm px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold">💕 Accoupler (Gratuit)</button>
            </div>
          ` : `
            <div class="bg-white border border-emerald-200 rounded-xl p-2.5 space-y-2">
              <div class="flex items-center justify-between font-bold"><span>${coopBreedJob.done ? '🎉 Naissance prête :' : '💕 Accouplement en cours :'} ${HENS[coopBreedJob.targetTypeId].name}</span><span><span id="coopBreedPctVal">${Math.floor(coopBreedJob.progress)}</span>%</span></div>
              <div class="w-full h-2 bg-stone-200 rounded-full overflow-hidden"><div id="coopBreedBarVal" class="h-full ${coopBreedJob.done ? 'bg-emerald-600' : 'bg-amber-500'}" style="width:${Math.min(100, coopBreedJob.progress)}%"></div></div>
              ${coopBreedJob.done ? `<div class="flex justify-end"><button id="btnCollectBornCoopBird" type="button" class="btn-farm px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold">🐔 Accueillir au poulailler</button></div>` : ''}
            </div>
          `}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${CHICKEN_IDS.map((id) => `<button type="button" data-buy-coop-bird="${HENS[id].id}" ${state.hens.length < coopCap ? '' : 'disabled'} class="btn-farm px-3 py-2 rounded-xl text-xs font-bold ${HENS[id].role === 'rooster' ? 'bg-orange-700' : 'bg-amber-600'} text-white text-left flex justify-between"><span>${HENS[id].emoji} ${HENS[id].name}</span><span>${euro(HENS[id].cost)}</span></button>`).join('')}
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
          ${state.hens.length === 0
            ? '<p class="col-span-full text-xs text-[#6c5a49] italic">Aucune poule ni coq dans le poulailler.</p>'
            : state.hens.map((h, i) => {
                const def = HENS[h.typeId];
                const isRooster = def.role === 'rooster';
                const count = h.readyEggs || 0;
                const boostSuffix = formatBirdBoostSuffix(h, false);
                const statusText = isRooster ? '🦚 Coq (fertilise)' : (count > 0 ? `🥚 x${count} (${Math.floor(h.progress)}%)${boostSuffix}` : `${Math.floor(h.progress)}%${boostSuffix}`);
                return `
                  <button type="button" data-coop-to-workshop="${i}" title="Cliquer pour envoyer cet animal à l’Atelier Poules" class="border border-[#e2d2b5] hover:border-rose-500 hover:bg-rose-50/50 rounded-xl p-2 text-xs bg-white text-left transition-colors">
                    <div class="flex justify-between font-bold gap-1"><span>${def.emoji} ${def.name}</span><span data-hen-pct="${i}">${statusText}</span></div>
                    <div class="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden mt-1.5"><div data-hen-bar="${i}" class="h-full ${isRooster ? 'bg-orange-600' : ((h.usedBarley || h.usedMealMix) ? 'bg-amber-500' : 'bg-emerald-600')}" style="width:${isRooster ? 100 : Math.min(100, h.progress)}%"></div></div>
                    <div class="text-[10px] text-rose-800 font-semibold mt-1">🔪 Cliquer → Atelier Poules</div>
                  </button>
                `;
              }).join('')}
        </div>
      `;
      coopBox.querySelector('[data-upgrade-building="coop"]')?.addEventListener('click', () => startBuildingUpgrade('coop'));
      document.getElementById('chkAutoFeed')?.addEventListener('change', (e) => { state.autoFeed = e.target.checked; saveState(); });
      document.getElementById('chkCoopUseBarley')?.addEventListener('change', (e) => { state.useBarleyForPoultry = e.target.checked; renderStructure(); saveState(); });
      document.getElementById('btnBuyFeed')?.addEventListener('click', buyFeed);
      document.getElementById('btnBuyCoopBarley')?.addEventListener('click', buyBarleyBatch);
      document.getElementById('btnCollectCoopEggs')?.addEventListener('click', collectCoopEggs);
      coopBox.querySelectorAll('[data-coop-breed-target]').forEach((b) => b.addEventListener('click', () => { state.poultryBreedTarget = b.dataset.coopBreedTarget; renderStructure(); saveState(); }));
      document.getElementById('btnStartCoopBreeding')?.addEventListener('click', startCoopBreeding);
      document.getElementById('btnCollectBornCoopBird')?.addEventListener('click', collectBornCoopBird);
      coopBox.querySelectorAll('[data-buy-coop-bird]').forEach((b) => b.addEventListener('click', () => buyCoopBird(b.dataset.buyCoopBird)));
      coopBox.querySelectorAll('[data-coop-to-workshop]').forEach((b) => b.addEventListener('click', () => sendCoopBirdToWorkshop(Number(b.dataset.coopToWorkshop))));
    }

    // Couveuse Poules
    const chickenEggCount = state.barn.oeuf_fermier || 0;
    const incBox = document.getElementById('incubatorBox');
    if (incBox) {
      incBox.innerHTML = `
        <div class="flex flex-wrap items-center gap-2">
          <button id="btnPutChickenEgg" type="button" ${chickenEggCount > 0 ? '' : 'disabled'} class="btn-farm px-3 py-2 rounded-xl text-xs font-bold bg-amber-100 border border-amber-300 text-amber-950">➕ Mettre 🥚 Œuf Fermier (${chickenEggCount} en grange)</button>
        </div>
        <div class="space-y-2">
          ${state.incubator.length === 0
            ? '<p class="text-xs text-[#6c5a49] italic">Aucun œuf fermier dans la Couveuse Poules.</p>'
            : state.incubator.map((slot, i) => {
                const henDef = HENS[slot.henTypeId] || HENS.rousse;
                return `
                  <div class="border border-[#e2d2b5] rounded-xl p-2.5 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div class="flex-1 min-w-[160px]">
                      <div class="font-bold">${slot.hatched ? '🐣 Éclos !' : '🥚 Incubation'} — ${henDef.name} (<span data-inc-pct="${i}">${Math.floor(slot.progress)}</span>%)</div>
                      <div class="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden mt-1"><div data-inc-bar="${i}" class="h-full ${slot.hatched ? 'bg-emerald-600' : 'bg-amber-500'}" style="width:${Math.min(100, slot.progress)}%"></div></div>
                    </div>
                    ${slot.hatched ? `<div class="flex items-center gap-1.5"><button type="button" data-inc-idx="${i}" data-inc-act="coop" class="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-bold">🐔 Poulailler</button><button type="button" data-inc-idx="${i}" data-inc-act="sell" class="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold">💶 Vendre (${euro(henDef.resale)})</button></div>` : ''}
                  </div>
                `;
              }).join('')}
        </div>
      `;
      document.getElementById('btnPutChickenEgg')?.addEventListener('click', putChickenEggInIncubator);
      incBox.querySelectorAll('[data-inc-idx]').forEach((b) => b.addEventListener('click', () => handleChickenHatchAction(Number(b.dataset.incIdx), b.dataset.incAct)));
    }

    // Atelier Poules
    const wsBox = document.getElementById('workshopBox');
    if (wsBox) {
      wsBox.innerHTML = state.workshop.length === 0
        ? '<p class="text-xs text-[#6c5a49] italic">Aucun animal dans l’Atelier Poules. Clique sur une poule ou un coq du poulailler pour l’amener ici.</p>'
        : state.workshop.map((job, i) => {
            const henDef = HENS[job.henTypeId] || HENS.rousse;
            const validModeId = resolveCutForSpecies('chicken', job.modeId);
            job.modeId = validModeId;
            const mode = CHICKEN_WORKSHOP_MODES[validModeId];
            const totalQty = getChickenJobQty(job);
            const isWaiting = !job.done && Boolean(job.waitingSelection);
            return `
              <div class="border border-[#e2d2b5] rounded-2xl p-3 bg-white space-y-2.5 text-xs">
                <div data-ws-title="${i}" class="font-bold text-[#2c2118]">${henDef.emoji} ${henDef.name} → ${mode.emoji} ${mode.label} ${isWaiting ? '<span class="ml-1.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px]">En attente de lancement</span>' : ''}</div>
                ${!job.done ? `<div class="flex flex-wrap gap-1.5">${Object.values(CHICKEN_WORKSHOP_MODES).map((m) => `<button type="button" data-ws-mode-btn="${i}:${m.id}" class="${job.modeId === m.id ? 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-rose-700 text-white border-rose-800 cursor-pointer' : 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-amber-50/70 hover:bg-amber-100 text-[#2c2118] border-[#e2d2b5] cursor-pointer'}">${m.emoji} ${m.label} (${formatPoultryUnitPrice(m)})</button>`).join('')}</div>` : ''}
                <div class="flex items-center justify-between text-[11px] text-[#6c5a49]"><span data-ws-info="${i}">Rendement : <strong>${formatPoultryModeQty(mode.id, totalQty)}</strong> (${formatPoultryUnitPrice(mode)} • ${mode.time} s)</span><span class="font-bold text-[#2c2118]"><span data-ws-pct="${i}">${Math.floor(job.progress)}</span>%</span></div>
                <div class="w-full h-2 bg-stone-200 rounded-full overflow-hidden"><div data-ws-bar="${i}" class="h-full ${job.done ? 'bg-emerald-600' : (isWaiting ? 'bg-amber-400' : 'bg-rose-600')}" style="width:${Math.min(100, job.progress)}%"></div></div>
                <div class="pt-1 flex flex-wrap justify-end gap-2">
                  ${isWaiting ? `<button type="button" data-ws-cancel="${i}" class="btn-farm px-2.5 py-1.5 rounded-xl bg-stone-100 border border-stone-300 text-stone-800 font-bold">↩️ Retour poulailler</button><button type="button" data-ws-start="${i}" class="btn-farm px-3 py-1.5 rounded-xl bg-rose-700 text-white font-bold">▶ Lancer (${mode.label})</button>` : ''}
                  ${job.done ? `<button type="button" data-ws-collect="${i}" class="btn-farm px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold">🛒 Envoyer au marché (${formatPoultryModeQty(mode.id, totalQty)})</button>` : ''}
                </div>
              </div>
            `;
          }).join('');
      wsBox.querySelectorAll('[data-ws-mode-btn]').forEach((btn) => btn.addEventListener('click', () => { const [idxStr, modeId] = btn.dataset.wsModeBtn.split(':'); selectChickenWorkshopModeButton(Number(idxStr), modeId); }));
      wsBox.querySelectorAll('[data-ws-start]').forEach((btn) => btn.addEventListener('click', () => startChickenWorkshopJob(Number(btn.dataset.wsStart))));
      wsBox.querySelectorAll('[data-ws-cancel]').forEach((btn) => btn.addEventListener('click', () => cancelChickenWorkshopJob(Number(btn.dataset.wsCancel))));
      wsBox.querySelectorAll('[data-ws-collect]').forEach((btn) => btn.addEventListener('click', () => collectChickenWorkshopJob(Number(btn.dataset.wsCollect))));
    }

    // Enclos Canards
    const duckReadyEggs = getDuckReadyEggs();
    const hasDrake = hasDuckMale();
    const currentDuckTarget = DUCK_IDS.includes(state.duckBreedTarget) ? state.duckBreedTarget : 'cane';
    const duckBreedJob = state.duckBreedingJob;

    const ducksBox = document.getElementById('ducksBox');
    if (ducksBox) {
      ducksBox.innerHTML = `
        ${renderBuildingUpgradePanel('ducks', state.ducks.length)}

        <div class="flex flex-wrap items-center justify-between gap-2 bg-cyan-50/80 border border-cyan-200 rounded-2xl p-3 text-xs">
          <div class="flex flex-wrap items-center gap-3">
            <span>🌾 Grain canards : <strong id="duckFeedStockVal">${state.duckFeedStock || 0}</strong></span>
            <span>🌾 Orge énergie : <strong id="duckBarleyStockVal" class="text-emerald-900">${state.barleyStock || 0}</strong> <span class="text-emerald-800 font-semibold">(+20% ponte)</span></span>
            <span>🌼 Tourteau colza : <strong id="duckMealStockVal">${state.rapeseedMealStock || 0}</strong> <span class="text-teal-800 font-semibold">(12,5% mélange)</span></span>
            <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkAutoDuckFeed" type="checkbox" ${state.autoDuckFeed ? 'checked' : ''} /><span>Mangeoire auto</span></label>
            <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkDuckUseBarley" type="checkbox" ${state.useBarleyForPoultry ? 'checked' : ''} /><span>Base Orge</span></label>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button id="btnBuyDuckFeed" type="button" class="btn-farm px-2.5 py-1.5 rounded-xl font-bold bg-white border border-cyan-300">+10 Grain (5,00 €)</button>
            <button id="btnBuyDuckBarley" type="button" class="btn-farm px-2.5 py-1.5 rounded-xl font-bold bg-emerald-50 border border-emerald-300 text-emerald-950">+10 Orge (8,00 €)</button>
            <button id="btnCollectDuckEggs" type="button" ${duckReadyEggs > 0 ? '' : 'disabled'} class="btn-farm px-3 py-1.5 rounded-xl font-bold bg-cyan-700 text-white">🧺 Ramasser (<span id="readyDuckEggsCountVal">${duckReadyEggs}</span>)</button>
          </div>
        </div>

        <div class="border-2 border-teal-300/80 bg-teal-50/50 rounded-2xl p-3 space-y-2.5 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="font-bold text-teal-950">💑 Accouplement Cane + Canard Mâle GRATUIT (${POULTRY_BREEDING_SECONDS}s)</div>
            <span class="text-[11px] font-semibold ${hasDrake ? 'text-teal-800' : 'text-amber-800'}">${hasDrake ? '✅ Canard Mâle présent' : '⚠️ Besoin 1 Canard Mâle dans l’enclos'}</span>
          </div>
          ${!duckBreedJob ? `
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">${DUCK_IDS.map((id) => `<button type="button" data-duck-breed-target="${HENS[id].id}" class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${currentDuckTarget === HENS[id].id ? 'bg-teal-700 text-white border-teal-800' : 'bg-white text-stone-800 border-stone-300'}">${HENS[id].emoji} ${HENS[id].name}</button>`).join('')}</div>
              <button id="btnStartDuckBreeding" type="button" ${hasDrake && state.ducks.length < ducksCap ? '' : 'disabled'} class="btn-farm px-3 py-1.5 rounded-xl bg-teal-700 text-white font-bold">💕 Accoupler (Gratuit)</button>
            </div>
          ` : `
            <div class="bg-white border border-teal-200 rounded-xl p-2.5 space-y-2">
              <div class="flex items-center justify-between font-bold"><span>${duckBreedJob.done ? '🎉 Caneton prêt :' : '💕 Accouplement en cours :'} ${HENS[duckBreedJob.targetTypeId].name}</span><span><span id="duckBreedPctVal">${Math.floor(duckBreedJob.progress)}</span>%</span></div>
              <div class="w-full h-2 bg-stone-200 rounded-full overflow-hidden"><div id="duckBreedBarVal" class="h-full ${duckBreedJob.done ? 'bg-emerald-600' : 'bg-cyan-500'}" style="width:${Math.min(100, duckBreedJob.progress)}%"></div></div>
              ${duckBreedJob.done ? `<div class="flex justify-end"><button id="btnCollectBornDuck" type="button" class="btn-farm px-3 py-1.5 rounded-xl bg-teal-700 text-white font-bold">🦆 Accueillir dans l’enclos canards</button></div>` : ''}
            </div>
          `}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${DUCK_IDS.map((id) => `<button type="button" data-buy-duck-bird="${HENS[id].id}" ${state.ducks.length < ducksCap ? '' : 'disabled'} class="btn-farm px-3 py-2 rounded-xl text-xs font-bold ${HENS[id].role === 'rooster' ? 'bg-teal-700' : 'bg-cyan-700'} text-white text-left flex justify-between"><span>${HENS[id].emoji} ${HENS[id].name}</span><span>${euro(HENS[id].cost)}</span></button>`).join('')}
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
          ${state.ducks.length === 0
            ? '<p class="col-span-full text-xs text-[#6c5a49] italic">Aucun canard dans l’enclos des canards.</p>'
            : state.ducks.map((d, i) => {
                const def = HENS[d.typeId];
                const isMale = def.role === 'rooster';
                const count = d.readyEggs || 0;
                const boostSuffix = formatBirdBoostSuffix(d, false);
                const statusText = isMale ? '🦢 Canard Mâle (fertilise)' : (count > 0 ? `🪺 x${count} (${Math.floor(d.progress)}%)${boostSuffix}` : `${Math.floor(d.progress)}%${boostSuffix}`);
                return `
                  <button type="button" data-duck-to-workshop="${i}" title="Cliquer pour envoyer ce canard à l’Atelier Canards" class="border border-cyan-200 hover:border-teal-600 hover:bg-cyan-50/50 rounded-xl p-2 text-xs bg-white text-left transition-colors">
                    <div class="flex justify-between font-bold gap-1"><span>${def.emoji} ${def.name}</span><span data-duck-pct="${i}">${statusText}</span></div>
                    <div class="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden mt-1.5"><div data-duck-bar="${i}" class="h-full ${isMale ? 'bg-teal-600' : ((d.usedBarley || d.usedMealMix) ? 'bg-cyan-500' : 'bg-cyan-700')}" style="width:${isMale ? 100 : Math.min(100, d.progress)}%"></div></div>
                    <div class="text-[10px] text-teal-900 font-semibold mt-1">🔪 Cliquer → Atelier Canards</div>
                  </button>
                `;
              }).join('')}
        </div>
      `;
      ducksBox.querySelector('[data-upgrade-building="ducks"]')?.addEventListener('click', () => startBuildingUpgrade('ducks'));
      document.getElementById('chkAutoDuckFeed')?.addEventListener('change', (e) => { state.autoDuckFeed = e.target.checked; saveState(); });
      document.getElementById('chkDuckUseBarley')?.addEventListener('change', (e) => { state.useBarleyForPoultry = e.target.checked; renderStructure(); saveState(); });
      document.getElementById('btnBuyDuckFeed')?.addEventListener('click', buyDuckFeed);
      document.getElementById('btnBuyDuckBarley')?.addEventListener('click', buyBarleyBatch);
      document.getElementById('btnCollectDuckEggs')?.addEventListener('click', collectDuckEggs);
      ducksBox.querySelectorAll('[data-duck-breed-target]').forEach((b) => b.addEventListener('click', () => { state.duckBreedTarget = b.dataset.duckBreedTarget; renderStructure(); saveState(); }));
      document.getElementById('btnStartDuckBreeding')?.addEventListener('click', startDuckBreeding);
      document.getElementById('btnCollectBornDuck')?.addEventListener('click', collectBornDuck);
      ducksBox.querySelectorAll('[data-buy-duck-bird]').forEach((b) => b.addEventListener('click', () => buyDuckBird(b.dataset.buyDuckBird)));
      ducksBox.querySelectorAll('[data-duck-to-workshop]').forEach((b) => b.addEventListener('click', () => sendDuckToWorkshop(Number(b.dataset.duckToWorkshop))));
    }

    // Couveuse Canards
    const duckEggCount = state.barn.oeuf_cane || 0;
    const duckIncBox = document.getElementById('duckIncubatorBox');
    if (duckIncBox) {
      duckIncBox.innerHTML = `
        <div class="flex flex-wrap items-center gap-2"><button id="btnPutDuckEgg" type="button" ${duckEggCount > 0 ? '' : 'disabled'} class="btn-farm px-3 py-2 rounded-xl text-xs font-bold bg-cyan-100 border border-cyan-300 text-cyan-950">➕ Mettre 🪺 Œuf de Cane (${duckEggCount} en grange)</button></div>
        <div class="space-y-2">
          ${state.duckIncubator.length === 0
            ? '<p class="text-xs text-[#6c5a49] italic">Aucun œuf de cane dans la Couveuse Canards.</p>'
            : state.duckIncubator.map((slot, i) => {
                const duckDef = HENS[slot.henTypeId] || HENS.cane;
                return `
                  <div class="border border-cyan-200 rounded-xl p-2.5 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div class="flex-1 min-w-[160px]">
                      <div class="font-bold">${slot.hatched ? '🐣 Caneton éclos !' : '🪺 Incubation cane'} — ${duckDef.name} (<span data-dinc-pct="${i}">${Math.floor(slot.progress)}</span>%)</div>
                      <div class="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden mt-1"><div data-dinc-bar="${i}" class="h-full ${slot.hatched ? 'bg-emerald-600' : 'bg-cyan-500'}" style="width:${Math.min(100, slot.progress)}%"></div></div>
                    </div>
                    ${slot.hatched ? `<div class="flex items-center gap-1.5"><button type="button" data-dinc-idx="${i}" data-dinc-act="pen" class="px-2.5 py-1 rounded-lg bg-teal-700 text-white font-bold">🦆 Enclos Canards</button><button type="button" data-dinc-idx="${i}" data-dinc-act="sell" class="px-2.5 py-1 rounded-lg bg-cyan-600 text-white font-bold">💶 Vendre (${euro(duckDef.resale)})</button></div>` : ''}
                  </div>
                `;
              }).join('')}
        </div>
      `;
      document.getElementById('btnPutDuckEgg')?.addEventListener('click', putDuckEggInIncubator);
      duckIncBox.querySelectorAll('[data-dinc-idx]').forEach((b) => b.addEventListener('click', () => handleDuckHatchAction(Number(b.dataset.dincIdx), b.dataset.dincAct)));
    }

    // Atelier Canards
    const dwsBox = document.getElementById('duckWorkshopBox');
    if (dwsBox) {
      dwsBox.innerHTML = state.duckWorkshop.length === 0
        ? '<p class="text-xs text-[#6c5a49] italic">Aucun canard dans l’Atelier Canards. Clique sur une cane ou un canard mâle pour l’amener ici.</p>'
        : state.duckWorkshop.map((job, i) => {
            const duckDef = HENS[job.henTypeId] || HENS.cane;
            const validModeId = resolveCutForSpecies('duck', job.modeId);
            job.modeId = validModeId;
            const mode = DUCK_WORKSHOP_MODES[validModeId];
            const totalQty = getDuckJobQty(job);
            const isWaiting = !job.done && Boolean(job.waitingSelection);
            return `
              <div class="border border-cyan-200 rounded-2xl p-3 bg-white space-y-2.5 text-xs">
                <div data-dws-title="${i}" class="font-bold text-[#2c2118]">${duckDef.emoji} ${duckDef.name} → ${mode.emoji} ${mode.label} ${isWaiting ? '<span class="ml-1.5 px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-950 text-[10px]">En attente de lancement</span>' : ''}</div>
                ${!job.done ? `<div class="flex flex-wrap gap-1.5">${Object.values(DUCK_WORKSHOP_MODES).map((m) => `<button type="button" data-dws-mode-btn="${i}:${m.id}" class="${job.modeId === m.id ? 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-cyan-700 text-white border-cyan-800 cursor-pointer' : 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-cyan-50/70 hover:bg-cyan-100 text-[#2c2118] border-cyan-200 cursor-pointer'}">${m.emoji} ${m.label} (${formatPoultryUnitPrice(m)})</button>`).join('')}</div>` : ''}
                <div class="flex items-center justify-between text-[11px] text-[#6c5a49]"><span data-dws-info="${i}">Rendement : <strong>${formatPoultryModeQty(mode.id, totalQty)}</strong> (${formatPoultryUnitPrice(mode)} • ${mode.time} s)</span><span class="font-bold text-[#2c2118]"><span data-dws-pct="${i}">${Math.floor(job.progress)}</span>%</span></div>
                <div class="w-full h-2 bg-stone-200 rounded-full overflow-hidden"><div data-dws-bar="${i}" class="h-full ${job.done ? 'bg-emerald-600' : (isWaiting ? 'bg-cyan-400' : 'bg-teal-600')}" style="width:${Math.min(100, job.progress)}%"></div></div>
                <div class="pt-1 flex flex-wrap justify-end gap-2">
                  ${isWaiting ? `<button type="button" data-dws-cancel="${i}" class="btn-farm px-2.5 py-1.5 rounded-xl bg-stone-100 border border-stone-300 text-stone-800 font-bold">↩️ Retour canards</button><button type="button" data-dws-start="${i}" class="btn-farm px-3 py-1.5 rounded-xl bg-teal-700 text-white font-bold">▶ Lancer (${mode.label})</button>` : ''}
                  ${job.done ? `<button type="button" data-dws-collect="${i}" class="btn-farm px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold">🛒 Envoyer au marché (${formatPoultryModeQty(mode.id, totalQty)})</button>` : ''}
                </div>
              </div>
            `;
          }).join('');
      dwsBox.querySelectorAll('[data-dws-mode-btn]').forEach((btn) => btn.addEventListener('click', () => { const [idxStr, modeId] = btn.dataset.dwsModeBtn.split(':'); selectDuckWorkshopModeButton(Number(idxStr), modeId); }));
      dwsBox.querySelectorAll('[data-dws-start]').forEach((btn) => btn.addEventListener('click', () => startDuckWorkshopJob(Number(btn.dataset.dwsStart))));
      dwsBox.querySelectorAll('[data-dws-cancel]').forEach((btn) => btn.addEventListener('click', () => cancelDuckWorkshopJob(Number(btn.dataset.dwsCancel))));
      dwsBox.querySelectorAll('[data-dws-collect]').forEach((btn) => btn.addEventListener('click', () => collectDuckWorkshopJob(Number(btn.dataset.dwsCollect))));
    }

    // Enclos Oies + Sacs de graminés 25 kg (50 €)
    const gooseReadyEggs = getGooseReadyEggs();
    const hasGander = hasGooseMale();
    const currentGooseTarget = GOOSE_IDS.includes(state.gooseBreedTarget) ? state.gooseBreedTarget : 'oie';
    const gooseBreedJob = state.gooseBreedingJob;
    const grassKg = Math.max(0, Number(state.gooseGrassStockKg || 0));
    const grassBags = Number(state.gooseGrassBagsBought || 0);

    const geeseBox = document.getElementById('geeseBox');
    if (geeseBox) {
      geeseBox.innerHTML = `
        ${renderBuildingUpgradePanel('geese', state.geese.length)}

        <div class="flex flex-wrap items-center justify-between gap-2 bg-violet-50/80 border border-violet-200 rounded-2xl p-3 text-xs">
          <div class="flex flex-wrap items-center gap-3">
            <span>🌾 Grain oies : <strong id="gooseFeedStockVal">${state.gooseFeedStock || 0}</strong></span>
            <span>🌿 Graminés oies : <strong id="gooseGrassStockVal" class="text-lime-950">${(Math.round(grassKg * 10) / 10).toString().replace('.', ',')} kg</strong> <span class="text-lime-900 font-semibold">(+15% • <span id="gooseGrassBagsVal">${grassBags}</span> sac(s) de 25 kg)</span></span>
            <span>🌾 Orge énergie : <strong id="gooseBarleyStockVal" class="text-emerald-900">${state.barleyStock || 0}</strong> <span class="text-emerald-800 font-semibold">(+20% ponte)</span></span>
            <span>🌼 Tourteau colza : <strong id="gooseMealStockVal">${state.rapeseedMealStock || 0}</strong> <span class="text-violet-900 font-semibold">(12,5% mélange)</span></span>
            <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkAutoGooseFeed" type="checkbox" ${state.autoGooseFeed ? 'checked' : ''} /><span>Mangeoire auto</span></label>
            <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkGooseUseBarley" type="checkbox" ${state.useBarleyForPoultry ? 'checked' : ''} /><span>Base Orge</span></label>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button id="btnBuyGooseGrassBag" type="button" ${state.cash >= GOOSE_GRASS_BAG_PRICE ? '' : 'disabled'} class="btn-farm px-2.5 py-1.5 rounded-xl font-bold bg-lime-100 hover:bg-lime-200 border border-lime-400 text-lime-950">🌿 +1 Sac graminés 25 kg (${euro(GOOSE_GRASS_BAG_PRICE)})</button>
            <button id="btnBuyGooseFeed" type="button" class="btn-farm px-2.5 py-1.5 rounded-xl font-bold bg-white border border-violet-300">+10 Grain (6,00 €)</button>
            <button id="btnBuyGooseBarley" type="button" class="btn-farm px-2.5 py-1.5 rounded-xl font-bold bg-emerald-50 border border-emerald-300 text-emerald-950">+10 Orge (8,00 €)</button>
            <button id="btnCollectGooseEggs" type="button" ${gooseReadyEggs > 0 ? '' : 'disabled'} class="btn-farm px-3 py-1.5 rounded-xl font-bold bg-violet-700 text-white">🧺 Ramasser (<span id="readyGooseEggsCountVal">${gooseReadyEggs}</span>)</button>
          </div>
        </div>

        <div class="border-2 border-purple-300/80 bg-purple-50/50 rounded-2xl p-3 space-y-2.5 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="font-bold text-purple-950">💑 Accouplement Oie + Jars GRATUIT (${POULTRY_BREEDING_SECONDS}s)</div>
            <span class="text-[11px] font-semibold ${hasGander ? 'text-purple-800' : 'text-amber-800'}">${hasGander ? '✅ Jars présent' : '⚠️ Besoin 1 Jars dans l’enclos'}</span>
          </div>
          ${!gooseBreedJob ? `
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">${GOOSE_IDS.map((id) => `<button type="button" data-goose-breed-target="${HENS[id].id}" class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${currentGooseTarget === HENS[id].id ? 'bg-purple-700 text-white border-purple-800' : 'bg-white text-stone-800 border-stone-300'}">${HENS[id].emoji} ${HENS[id].name}</button>`).join('')}</div>
              <button id="btnStartGooseBreeding" type="button" ${hasGander && state.geese.length < geeseCap ? '' : 'disabled'} class="btn-farm px-3 py-1.5 rounded-xl bg-purple-700 text-white font-bold">💕 Accoupler (Gratuit)</button>
            </div>
          ` : `
            <div class="bg-white border border-purple-200 rounded-xl p-2.5 space-y-2">
              <div class="flex items-center justify-between font-bold"><span>${gooseBreedJob.done ? '🎉 Oison prêt :' : '💕 Accouplement en cours :'} ${HENS[gooseBreedJob.targetTypeId].name}</span><span><span id="gooseBreedPctVal">${Math.floor(gooseBreedJob.progress)}</span>%</span></div>
              <div class="w-full h-2 bg-stone-200 rounded-full overflow-hidden"><div id="gooseBreedBarVal" class="h-full ${gooseBreedJob.done ? 'bg-emerald-600' : 'bg-violet-500'}" style="width:${Math.min(100, gooseBreedJob.progress)}%"></div></div>
              ${gooseBreedJob.done ? `<div class="flex justify-end"><button id="btnCollectBornGoose" type="button" class="btn-farm px-3 py-1.5 rounded-xl bg-purple-700 text-white font-bold">🪿 Accueillir dans l’enclos oies</button></div>` : ''}
            </div>
          `}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${GOOSE_IDS.map((id) => `<button type="button" data-buy-goose-bird="${HENS[id].id}" ${state.geese.length < geeseCap ? '' : 'disabled'} class="btn-farm px-3 py-2 rounded-xl text-xs font-bold ${HENS[id].role === 'rooster' ? 'bg-purple-700' : 'bg-violet-700'} text-white text-left flex justify-between"><span>${HENS[id].emoji} ${HENS[id].name}</span><span>${euro(HENS[id].cost)}</span></button>`).join('')}
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
          ${state.geese.length === 0
            ? '<p class="col-span-full text-xs text-[#6c5a49] italic">Aucune oie ni jars dans l’enclos des oies.</p>'
            : state.geese.map((g, i) => {
                const def = HENS[g.typeId];
                const isMale = def.role === 'rooster';
                const count = g.readyEggs || 0;
                const boostSuffix = formatBirdBoostSuffix(g, true);
                const statusText = isMale ? '🦢 Jars (fertilise)' : (count > 0 ? `🥚 x${count} (${Math.floor(g.progress)}%)${boostSuffix}` : `${Math.floor(g.progress)}%${boostSuffix}`);
                return `
                  <button type="button" data-goose-to-workshop="${i}" title="Cliquer pour envoyer cette oie à l’Atelier Oies" class="border border-violet-200 hover:border-purple-600 hover:bg-violet-50/50 rounded-xl p-2 text-xs bg-white text-left transition-colors">
                    <div class="flex justify-between font-bold gap-1"><span>${def.emoji} ${def.name}</span><span data-goose-pct="${i}">${statusText}</span></div>
                    <div class="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden mt-1.5"><div data-goose-bar="${i}" class="h-full ${isMale ? 'bg-purple-600' : ((g.usedBarley || g.usedMealMix || g.usedGrass) ? 'bg-violet-500' : 'bg-violet-700')}" style="width:${isMale ? 100 : Math.min(100, g.progress)}%"></div></div>
                    <div class="text-[10px] text-purple-900 font-semibold mt-1">🔪 Cliquer → Atelier Oies</div>
                  </button>
                `;
              }).join('')}
        </div>
      `;

      geeseBox.querySelector('[data-upgrade-building="geese"]')?.addEventListener('click', () => startBuildingUpgrade('geese'));
      document.getElementById('chkAutoGooseFeed')?.addEventListener('change', (e) => { state.autoGooseFeed = e.target.checked; saveState(); });
      document.getElementById('chkGooseUseBarley')?.addEventListener('change', (e) => { state.useBarleyForPoultry = e.target.checked; renderStructure(); saveState(); });
      document.getElementById('btnBuyGooseGrassBag')?.addEventListener('click', buyGooseGrassBag);
      document.getElementById('btnBuyGooseFeed')?.addEventListener('click', buyGooseFeed);
      document.getElementById('btnBuyGooseBarley')?.addEventListener('click', buyBarleyBatch);
      document.getElementById('btnCollectGooseEggs')?.addEventListener('click', collectGooseEggs);
      geeseBox.querySelectorAll('[data-goose-breed-target]').forEach((b) => b.addEventListener('click', () => { state.gooseBreedTarget = b.dataset.gooseBreedTarget; renderStructure(); saveState(); }));
      document.getElementById('btnStartGooseBreeding')?.addEventListener('click', startGooseBreeding);
      document.getElementById('btnCollectBornGoose')?.addEventListener('click', collectBornGoose);
      geeseBox.querySelectorAll('[data-buy-goose-bird]').forEach((b) => b.addEventListener('click', () => buyGooseBird(b.dataset.buyGooseBird)));
      geeseBox.querySelectorAll('[data-goose-to-workshop]').forEach((b) => b.addEventListener('click', () => sendGooseToWorkshop(Number(b.dataset.gooseToWorkshop))));
    }

    // Couveuse Oies
    const gooseEggCount = state.barn.oeuf_oie || 0;
    const gooseIncBox = document.getElementById('gooseIncubatorBox');
    if (gooseIncBox) {
      gooseIncBox.innerHTML = `
        <div class="flex flex-wrap items-center gap-2"><button id="btnPutGooseEgg" type="button" ${gooseEggCount > 0 ? '' : 'disabled'} class="btn-farm px-3 py-2 rounded-xl text-xs font-bold bg-violet-100 border border-violet-300 text-violet-950">➕ Mettre 🥚 Œuf d’Oie (${gooseEggCount} en grange)</button></div>
        <div class="space-y-2">
          ${state.gooseIncubator.length === 0
            ? '<p class="text-xs text-[#6c5a49] italic">Aucun œuf d’oie dans la Couveuse Oies.</p>'
            : state.gooseIncubator.map((slot, i) => {
                const gooseDef = HENS[slot.henTypeId] || HENS.oie;
                return `
                  <div class="border border-violet-200 rounded-xl p-2.5 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div class="flex-1 min-w-[160px]">
                      <div class="font-bold">${slot.hatched ? '🐣 Oison éclos !' : '🥚 Incubation oie'} — ${gooseDef.name} (<span data-ginc-pct="${i}">${Math.floor(slot.progress)}</span>%)</div>
                      <div class="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden mt-1"><div data-ginc-bar="${i}" class="h-full ${slot.hatched ? 'bg-emerald-600' : 'bg-violet-500'}" style="width:${Math.min(100, slot.progress)}%"></div></div>
                    </div>
                    ${slot.hatched ? `<div class="flex items-center gap-1.5"><button type="button" data-ginc-idx="${i}" data-ginc-act="pen" class="px-2.5 py-1 rounded-lg bg-purple-700 text-white font-bold">🪿 Enclos Oies</button><button type="button" data-ginc-idx="${i}" data-ginc-act="sell" class="px-2.5 py-1 rounded-lg bg-violet-600 text-white font-bold">💶 Vendre (${euro(gooseDef.resale)})</button></div>` : ''}
                  </div>
                `;
              }).join('')}
        </div>
      `;
      document.getElementById('btnPutGooseEgg')?.addEventListener('click', putGooseEggInIncubator);
      gooseIncBox.querySelectorAll('[data-ginc-idx]').forEach((b) => b.addEventListener('click', () => handleGooseHatchAction(Number(b.dataset.gincIdx), b.dataset.gincAct)));
    }

    // Atelier Oies
    const gwsBox = document.getElementById('gooseWorkshopBox');
    if (gwsBox) {
      gwsBox.innerHTML = state.gooseWorkshop.length === 0
        ? '<p class="text-xs text-[#6c5a49] italic">Aucune oie dans l’Atelier Oies. Clique sur une oie ou un jars pour l’amener ici.</p>'
        : state.gooseWorkshop.map((job, i) => {
            const gooseDef = HENS[job.henTypeId] || HENS.oie;
            const validModeId = resolveCutForSpecies('goose', job.modeId);
            job.modeId = validModeId;
            const mode = GOOSE_WORKSHOP_MODES[validModeId];
            const totalQty = getGooseJobQty(job);
            const isWaiting = !job.done && Boolean(job.waitingSelection);
            return `
              <div class="border border-violet-200 rounded-2xl p-3 bg-white space-y-2.5 text-xs">
                <div data-gws-title="${i}" class="font-bold text-[#2c2118]">${gooseDef.emoji} ${gooseDef.name} → ${mode.emoji} ${mode.label} ${isWaiting ? '<span class="ml-1.5 px-2 py-0.5 rounded-full bg-violet-100 text-violet-950 text-[10px]">En attente de lancement</span>' : ''}</div>
                ${!job.done ? `<div class="flex flex-wrap gap-1.5">${Object.values(GOOSE_WORKSHOP_MODES).map((m) => `<button type="button" data-gws-mode-btn="${i}:${m.id}" class="${job.modeId === m.id ? 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-violet-700 text-white border-violet-800 cursor-pointer' : 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-violet-50/70 hover:bg-violet-100 text-[#2c2118] border-violet-200 cursor-pointer'}">${m.emoji} ${m.label} (${formatPoultryUnitPrice(m)})</button>`).join('')}</div>` : ''}
                <div class="flex items-center justify-between text-[11px] text-[#6c5a49]"><span data-gws-info="${i}">Rendement : <strong>${formatPoultryModeQty(mode.id, totalQty)}</strong> (${formatPoultryUnitPrice(mode)} • ${mode.time} s)</span><span class="font-bold text-[#2c2118]"><span data-gws-pct="${i}">${Math.floor(job.progress)}</span>%</span></div>
                <div class="w-full h-2 bg-stone-200 rounded-full overflow-hidden"><div data-gws-bar="${i}" class="h-full ${job.done ? 'bg-emerald-600' : (isWaiting ? 'bg-violet-400' : 'bg-purple-600')}" style="width:${Math.min(100, job.progress)}%"></div></div>
                <div class="pt-1 flex flex-wrap justify-end gap-2">
                  ${isWaiting ? `<button type="button" data-gws-cancel="${i}" class="btn-farm px-2.5 py-1.5 rounded-xl bg-stone-100 border border-stone-300 text-stone-800 font-bold">↩️ Retour oies</button><button type="button" data-gws-start="${i}" class="btn-farm px-3 py-1.5 rounded-xl bg-purple-700 text-white font-bold">▶ Lancer (${mode.label})</button>` : ''}
                  ${job.done ? `<button type="button" data-gws-collect="${i}" class="btn-farm px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold">🛒 Envoyer au marché (${formatPoultryModeQty(mode.id, totalQty)})</button>` : ''}
                </div>
              </div>
            `;
          }).join('');
      gwsBox.querySelectorAll('[data-gws-mode-btn]').forEach((btn) => btn.addEventListener('click', () => { const [idxStr, modeId] = btn.dataset.gwsModeBtn.split(':'); selectGooseWorkshopModeButton(Number(idxStr), modeId); }));
      gwsBox.querySelectorAll('[data-gws-start]').forEach((btn) => btn.addEventListener('click', () => startGooseWorkshopJob(Number(btn.dataset.gwsStart))));
      gwsBox.querySelectorAll('[data-gws-cancel]').forEach((btn) => btn.addEventListener('click', () => cancelGooseWorkshopJob(Number(btn.dataset.gwsCancel))));
      gwsBox.querySelectorAll('[data-gws-collect]').forEach((btn) => btn.addEventListener('click', () => collectGooseWorkshopJob(Number(btn.dataset.gwsCollect))));
    }

    // Étable
    const readyMilk = state.cattle.reduce((sum, c) => sum + (c.readyMilk || 0), 0);
    const canBreedPair = hasAdultCow() && hasAdultBull();
    const breedJob = state.breedingJob;
    const cattleBox = document.getElementById('cattleStableBox');
    if (cattleBox) {
      cattleBox.innerHTML = `
        ${renderBuildingUpgradePanel('cattle', state.cattle.length)}
        <div class="bg-sky-50/80 border border-sky-200 rounded-2xl p-3 space-y-2.5 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-3">
              <span>🌿🌽 Ensilage : <strong id="silageStockVal">${state.silageReadyLiters || 0} L</strong> <span class="text-emerald-800 font-semibold">(+25%)</span></span>
              <span>🌾 Orge énergie : <strong id="cattleBarleyStockVal" class="text-emerald-900">${state.barleyStock || 0}</strong> <span class="text-emerald-800 font-semibold">(+15% ruminants)</span></span>
              <span>🌼 Tourteau : <strong id="cattleMealStockVal">${state.rapeseedMealStock || 0}</strong> <span class="text-amber-900 font-semibold">(+20% lait/croissance)</span></span>
              <span>🌾 Foin : <strong id="hayStockVal">${state.hayStock}</strong> <span class="text-stone-600">(1 botte / cycle)</span></span>
              <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkAutoHay" type="checkbox" ${state.autoHay ? 'checked' : ''} /><span>Râtelier foin auto</span></label>
              <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkCattleUseBarley" type="checkbox" ${state.useBarleyForCattle ? 'checked' : ''} /><span>Base Orge</span></label>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button id="btnBuyHay" type="button" class="btn-farm px-2.5 py-1.5 rounded-xl font-bold bg-white border border-sky-300">+10 Foin (8,00 €)</button>
              <button id="btnBuyCattleBarley" type="button" class="btn-farm px-2.5 py-1.5 rounded-xl font-bold bg-emerald-50 border border-emerald-300 text-emerald-950">+10 Orge (8,00 €)</button>
              <button id="btnCollectMilk" type="button" ${readyMilk > 0 ? '' : 'disabled'} class="btn-farm px-3 py-1.5 rounded-xl font-bold bg-sky-700 text-white">🥛 Traire (<span id="readyMilkCountVal">${readyMilk}</span>)</button>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-sky-200/80">
            <span class="text-[11px] font-bold text-sky-950 mr-1">Ration :</span>
            <button type="button" data-diet-mode="auto" class="px-2.5 py-1 rounded-xl text-[11px] font-bold border ${state.cattleDietMode === 'auto' ? 'bg-sky-700 text-white border-sky-800' : 'bg-white text-stone-800 border-stone-300'}">⚡ Auto (Ensilage puis Foin)</button>
            <button type="button" data-diet-mode="silage" class="px-2.5 py-1 rounded-xl text-[11px] font-bold border ${state.cattleDietMode === 'silage' ? 'bg-emerald-700 text-white border-emerald-800' : 'bg-white text-stone-800 border-stone-300'}">🌿🌽 Ensilage uniquement</button>
            <button type="button" data-diet-mode="hay" class="px-2.5 py-1 rounded-xl text-[11px] font-bold border ${state.cattleDietMode === 'hay' ? 'bg-amber-700 text-white border-amber-800' : 'bg-white text-stone-800 border-stone-300'}">🌾 Foin uniquement</button>
          </div>
        </div>
        <div class="border-2 border-emerald-300/80 bg-emerald-50/50 rounded-2xl p-3 space-y-2.5 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="font-bold text-emerald-950">💑 Accouplement Vache + Bœuf GRATUIT (${BREEDING_SECONDS}s)</div>
            <span class="text-[11px] font-semibold ${canBreedPair ? 'text-emerald-800' : 'text-amber-800'}">${canBreedPair ? '✅ Couple adulte prêt' : '⚠️ Besoin 1 Vache + 1 Bœuf adultes'}</span>
          </div>
          ${!breedJob ? `
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">
                <button type="button" data-breed-target="veau_laitier" class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${state.breedTarget === 'veau_laitier' ? 'bg-emerald-700 text-white border-emerald-800' : 'bg-white text-stone-800 border-stone-300'}">🐮 Petit Veau Laitier</button>
                <button type="button" data-breed-target="taurillon" class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${state.breedTarget === 'taurillon' ? 'bg-emerald-700 text-white border-emerald-800' : 'bg-white text-stone-800 border-stone-300'}">🐃 Petit Taurillon / Bœuf</button>
              </div>
              <button id="btnStartBreeding" type="button" ${canBreedPair && state.cattle.length < cattleCap ? '' : 'disabled'} class="btn-farm px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold">💕 Accoupler (Gratuit)</button>
            </div>
          ` : `
            <div class="bg-white border border-emerald-200 rounded-xl p-2.5 space-y-2">
              <div class="flex items-center justify-between font-bold"><span>${breedJob.done ? '🎉 Naissance prête :' : '💕 Gestation en cours :'} ${CATTLE_TYPES[breedJob.targetTypeId].name}</span><span><span id="breedPctVal">${Math.floor(breedJob.progress)}</span>%</span></div>
              <div class="w-full h-2 bg-stone-200 rounded-full overflow-hidden"><div id="breedBarVal" class="h-full ${breedJob.done ? 'bg-emerald-600' : 'bg-teal-500'}" style="width:${Math.min(100, breedJob.progress)}%"></div></div>
              ${breedJob.done ? `<div class="flex justify-end"><button id="btnCollectBorn" type="button" class="btn-farm px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold">🐮 Accueillir le petit à l’étable</button></div>` : ''}
            </div>
          `}
        </div>
        <div class="space-y-1.5">
          <div class="text-[11px] font-bold text-[#6c5a49] uppercase">Achat direct (si tu veux agrandir vite)</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${Object.values(CATTLE_TYPES).map((ct) => `<button type="button" data-buy-cattle="${ct.id}" ${state.cattle.length < cattleCap ? '' : 'disabled'} class="btn-farm px-3 py-2 rounded-xl text-xs font-bold ${ct.growTime > 0 ? 'bg-teal-700' : 'bg-sky-700'} text-white text-left flex justify-between"><span>${ct.emoji} ${ct.name}</span><span>${euro(ct.cost)}</span></button>`).join('')}</div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${state.cattle.length === 0
            ? '<p class="col-span-full text-xs text-[#6c5a49] italic">Aucun bovin dans l’étable.</p>'
            : state.cattle.map((c, i) => {
                const def = CATTLE_TYPES[c.typeId];
                const isYoung = def.growTime > 0 && (c.growth || 0) < 100;
                const hasAnyBoost = c.fedWithSilage || c.fedWithBarley || c.fedWithMeal;
                return `
                  <button type="button" data-cattle-to-workshop="${i}" ${isYoung ? 'disabled' : ''} class="border border-[#e2d2b5] ${isYoung ? 'opacity-90 cursor-not-allowed' : 'hover:border-rose-500 hover:bg-rose-50/50 cursor-pointer'} rounded-xl p-2 text-xs bg-white text-left transition-colors">
                    <div class="flex justify-between font-bold gap-1"><span>${def.emoji} ${def.name}</span><span data-cattle-pct="${i}">${getCattleCardSummary(c)}</span></div>
                    <div class="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden mt-1.5"><div data-cattle-bar="${i}" class="h-full ${isYoung ? 'bg-teal-500' : (hasAnyBoost ? 'bg-emerald-500' : 'bg-sky-600')}" style="width:${getCattleBarPercent(c)}%"></div></div>
                    <div class="text-[10px] font-semibold mt-1 ${isYoung ? 'text-teal-800' : 'text-rose-800'}">${isYoung ? `🌱 Grandit vers ${CATTLE_TYPES[def.growsInto].name} (${def.growTime}s)` : '🔪 Cliquer → Atelier Bovin'}</div>
                  </button>
                `;
              }).join('')}
        </div>
      `;
      cattleBox.querySelector('[data-upgrade-building="cattle"]')?.addEventListener('click', () => startBuildingUpgrade('cattle'));
      document.getElementById('chkAutoHay')?.addEventListener('change', (e) => { state.autoHay = e.target.checked; saveState(); });
      document.getElementById('chkCattleUseBarley')?.addEventListener('change', (e) => { state.useBarleyForCattle = e.target.checked; renderStructure(); saveState(); });
      document.getElementById('btnBuyHay')?.addEventListener('click', buyHay);
      document.getElementById('btnBuyCattleBarley')?.addEventListener('click', buyBarleyBatch);
      document.getElementById('btnCollectMilk')?.addEventListener('click', collectMilk);
      cattleBox.querySelectorAll('[data-diet-mode]').forEach((b) => b.addEventListener('click', () => { state.cattleDietMode = b.dataset.dietMode; renderStructure(); saveState(); }));
      cattleBox.querySelectorAll('[data-breed-target]').forEach((b) => b.addEventListener('click', () => { state.breedTarget = b.dataset.breedTarget; renderStructure(); saveState(); }));
      document.getElementById('btnStartBreeding')?.addEventListener('click', startBreeding);
      document.getElementById('btnCollectBorn')?.addEventListener('click', collectBornCattle);
      cattleBox.querySelectorAll('[data-buy-cattle]').forEach((b) => b.addEventListener('click', () => buyCattle(b.dataset.buyCattle)));
      cattleBox.querySelectorAll('[data-cattle-to-workshop]').forEach((b) => { if (!b.disabled) b.addEventListener('click', () => sendCattleToWorkshop(Number(b.dataset.cattleToWorkshop))); });
    }

    // Laiterie
    const milkInBarn = state.barn.bidon_lait || 0;
    const dairyBox = document.getElementById('dairyBox');
    if (dairyBox) {
      dairyBox.innerHTML = `
        <div class="text-xs text-[#6c5a49]">Lait disponible en grange : <strong id="dairyMilkStockVal">${milkInBarn}</strong> bidon(s)</div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">${Object.values(DAIRY_PRODUCTS).filter((p) => p.milkCost).map((p) => `<button type="button" data-dairy-craft="${p.id}" ${milkInBarn >= p.milkCost && state.dairyJobs.length < MAX_DAIRY_JOBS ? '' : 'disabled'} class="btn-farm px-3 py-2 rounded-xl text-xs font-bold bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-left"><div>${p.emoji} ${p.name}</div><div class="text-[11px] font-semibold text-amber-900">${p.milkCost} lait • ${p.time}s • Vente ${euro(p.sell)}</div></button>`).join('')}</div>
        <div class="space-y-2">${state.dairyJobs.length === 0 ? '<p class="text-xs text-[#6c5a49] italic">Aucune transformation laitière en cours.</p>' : state.dairyJobs.map((job, i) => `<div class="border border-[#e2d2b5] rounded-xl p-2.5 bg-white flex flex-wrap items-center justify-between gap-2 text-xs"><div class="flex-1 min-w-[160px]"><div class="font-bold">${job.done ? '✅ Prêt :' : '⏳ En cours :'} ${DAIRY_PRODUCTS[job.productId].emoji} ${DAIRY_PRODUCTS[job.productId].name} (<span data-dairy-pct="${i}">${Math.floor(job.progress)}</span>%)</div><div class="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden mt-1"><div data-dairy-bar="${i}" class="h-full ${job.done ? 'bg-emerald-600' : 'bg-amber-500'}" style="width:${Math.min(100, job.progress)}%"></div></div></div>${job.done ? `<button type="button" data-dairy-collect="${i}" class="btn-farm px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-bold">🏚️ Mettre en grange</button>` : ''}</div>`).join('')}</div>
      `;
      dairyBox.querySelectorAll('[data-dairy-craft]').forEach((b) => b.addEventListener('click', () => startDairyJob(b.dataset.dairyCraft)));
      dairyBox.querySelectorAll('[data-dairy-collect]').forEach((b) => b.addEventListener('click', () => collectDairyJob(Number(b.dataset.dairyCollect))));
    }

    // Atelier Bovin
    const cwsBox = document.getElementById('cattleWorkshopBox');
    if (cwsBox) {
      cwsBox.innerHTML = state.cattleWorkshop.length === 0
        ? '<p class="text-xs text-[#6c5a49] italic">Aucun bovin dans l’Atelier Bovin. Clique sur un bovin adulte de l’étable pour l’amener ici.</p>'
        : state.cattleWorkshop.map((job, i) => {
            const def = CATTLE_TYPES[job.cattleTypeId] || CATTLE_TYPES.vache_laitiere;
            const mode = CATTLE_WORKSHOP_MODES[job.modeId] || CATTLE_WORKSHOP_MODES.steak_hache;
            const totalPortions = getCattleJobPortions(job);
            const isWaiting = !job.done && Boolean(job.waitingSelection);
            return `
              <div class="border border-[#e2d2b5] rounded-2xl p-3 bg-white space-y-2.5 text-xs">
                <div data-cws-title="${i}" class="font-bold text-[#2c2118]">${def.emoji} ${def.name} → ${mode.emoji} ${mode.label} ${isWaiting ? '<span class="ml-1.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px]">En attente de lancement</span>' : ''}</div>
                ${!job.done ? `<div class="flex flex-wrap gap-1.5">${Object.values(CATTLE_WORKSHOP_MODES).map((m) => `<button type="button" data-cws-mode-btn="${i}:${m.id}" class="${job.modeId === m.id ? 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-rose-700 text-white border-rose-800 cursor-pointer' : 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-sky-50/70 hover:bg-sky-100 text-[#2c2118] border-[#e2d2b5] cursor-pointer'}">${m.emoji} ${m.label} (${euro(m.pricePer500g)}/500g)</button>`).join('')}</div>` : ''}
                <div class="flex items-center justify-between text-[11px] text-[#6c5a49]"><span data-cws-info="${i}">Rendement : <strong>${formatWeight500g(totalPortions)}</strong> (${euro(mode.pricePer500g)} / 500 g • ${mode.time} s)</span><span class="font-bold text-[#2c2118]"><span data-cws-pct="${i}">${Math.floor(job.progress)}</span>%</span></div>
                <div class="w-full h-2 bg-stone-200 rounded-full overflow-hidden"><div data-cws-bar="${i}" class="h-full ${job.done ? 'bg-emerald-600' : (isWaiting ? 'bg-amber-400' : 'bg-rose-600')}" style="width:${Math.min(100, job.progress)}%"></div></div>
                <div class="pt-1 flex flex-wrap justify-end gap-2">
                  ${isWaiting ? `<button type="button" data-cws-cancel="${i}" class="btn-farm px-2.5 py-1.5 rounded-xl bg-stone-100 border border-stone-300 text-stone-800 font-bold">↩️ Retour étable</button><button type="button" data-cws-start="${i}" class="btn-farm px-3 py-1.5 rounded-xl bg-rose-700 text-white font-bold">▶ Lancer (${mode.label})</button>` : ''}
                  ${job.done ? `<button type="button" data-cws-collect="${i}" class="btn-farm px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold">🛒 Envoyer au marché (${formatWeight500g(totalPortions)})</button>` : ''}
                </div>
              </div>
            `;
          }).join('');
      cwsBox.querySelectorAll('[data-cws-mode-btn]').forEach((btn) => btn.addEventListener('click', () => { const [idxStr, modeId] = btn.dataset.cwsModeBtn.split(':'); selectCattleWorkshopModeButton(Number(idxStr), modeId); }));
      cwsBox.querySelectorAll('[data-cws-start]').forEach((btn) => btn.addEventListener('click', () => startCattleWorkshopJob(Number(btn.dataset.cwsStart))));
      cwsBox.querySelectorAll('[data-cws-cancel]').forEach((btn) => btn.addEventListener('click', () => cancelCattleWorkshopJob(Number(btn.dataset.cwsCancel))));
      cwsBox.querySelectorAll('[data-cws-collect]').forEach((btn) => btn.addEventListener('click', () => collectCattleWorkshopJob(Number(btn.dataset.cwsCollect))));
    }

    // Porcherie
    const canBreedPigPair = hasAdultSow() && hasAdultBoar();
    const pigBreedJob = state.pigBreedingJob;
    const carrotsBarn = state.barn.carotte || 0;
    const beetsBarn = state.barn.Betterave || 0;
    const potatoesBarn = state.barn.pomme_de_terre || 0;
    const canCraftRoots = carrotsBarn >= ROOT_MIX_VEG_COST && beetsBarn >= ROOT_MIX_VEG_COST && potatoesBarn >= ROOT_MIX_VEG_COST;

    const pigstyBox = document.getElementById('pigstyBox');
    if (pigstyBox) {
      pigstyBox.innerHTML = `
        ${renderBuildingUpgradePanel('pigs', state.pigs.length)}
        <div class="bg-pink-50/80 border border-pink-200 rounded-2xl p-3 space-y-2.5 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-3">
              <span>🥗 Légumes-Racines : <strong id="rootMixStockVal" class="text-emerald-900">${state.rootMixStock || 0}</strong> <span class="text-emerald-800 font-semibold">(+20%)</span></span>
              <span>🌾 Orge énergie : <strong id="pigBarleyStockVal" class="text-emerald-900">${state.barleyStock || 0}</strong> <span class="text-emerald-800 font-semibold">(+15% porcs)</span></span>
              <span>🌼 Tourteau : <strong id="pigMealStockVal">${state.rapeseedMealStock || 0}</strong> <span class="text-amber-900 font-semibold">(17,5% ration)</span></span>
              <span>🥣 Provende : <strong id="swillStockVal">${state.swillStock}</strong></span>
              <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkAutoSwill" type="checkbox" ${state.autoSwill ? 'checked' : ''} /><span>Distribution auto</span></label>
              <label class="inline-flex items-center gap-1.5 font-bold cursor-pointer"><input id="chkPigUseBarley" type="checkbox" ${state.useBarleyForPigs ? 'checked' : ''} /><span>Base Orge</span></label>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button id="btnCraftRootMix" type="button" ${canCraftRoots ? '' : 'disabled'} class="btn-farm px-2.5 py-1.5 rounded-xl font-bold bg-emerald-700 text-white">🥗 Préparer Mélange Racines (+${ROOT_MIX_YIELD})</button>
              <button id="btnBuySwill" type="button" class="btn-farm px-2.5 py-1.5 rounded-xl font-bold bg-white border border-pink-300">+10 Provende (6,00 €)</button>
              <button id="btnBuyPigBarley" type="button" class="btn-farm px-2.5 py-1.5 rounded-xl font-bold bg-emerald-50 border border-emerald-300 text-emerald-950">+10 Orge (8,00 €)</button>
            </div>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6c5a49] bg-white/80 border border-pink-100 rounded-xl px-2.5 py-1.5">
            <span>Recette Mélange Racines : <strong>${ROOT_MIX_VEG_COST} Carottes</strong> (stock: ${carrotsBarn}) + <strong>${ROOT_MIX_VEG_COST} Betteraves</strong> (stock: ${beetsBarn}) + <strong>${ROOT_MIX_VEG_COST} Pommes de terre</strong> (stock: ${potatoesBarn}) → <strong>+${ROOT_MIX_YIELD} rations</strong></span>
            <div class="flex flex-wrap items-center gap-1">
              <button type="button" data-pig-diet="auto" class="px-2 py-0.5 rounded-lg font-bold border ${state.pigDietMode === 'auto' ? 'bg-pink-700 text-white border-pink-800' : 'bg-white text-stone-800 border-stone-300'}">Auto</button>
              <button type="button" data-pig-diet="roots" class="px-2 py-0.5 rounded-lg font-bold border ${state.pigDietMode === 'roots' ? 'bg-emerald-700 text-white border-emerald-800' : 'bg-white text-stone-800 border-stone-300'}">🥗 Racines</button>
              <button type="button" data-pig-diet="swill" class="px-2 py-0.5 rounded-lg font-bold border ${state.pigDietMode === 'swill' ? 'bg-amber-700 text-white border-amber-800' : 'bg-white text-stone-800 border-stone-300'}">🥣 Provende</button>
            </div>
          </div>
        </div>
        <div class="border-2 border-emerald-300/80 bg-emerald-50/50 rounded-2xl p-3 space-y-2.5 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="font-bold text-emerald-950">💑 Accouplement Truie + Verrat GRATUIT (${PIG_BREEDING_SECONDS}s)</div>
            <span class="text-[11px] font-semibold ${canBreedPigPair ? 'text-emerald-800' : 'text-amber-800'}">${canBreedPigPair ? '✅ Couple porcin adulte prêt' : '⚠️ Besoin 1 Truie + 1 Verrat adultes'}</span>
          </div>
          ${!pigBreedJob ? `
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">
                <button type="button" data-pig-breed-target="porcelet_truie" class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${state.pigBreedTarget === 'porcelet_truie' ? 'bg-emerald-700 text-white border-emerald-800' : 'bg-white text-stone-800 border-stone-300'}">🐽 Porcelet (future Truie)</button>
                <button type="button" data-pig-breed-target="porcelet_verrat" class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold border ${state.pigBreedTarget === 'porcelet_verrat' ? 'bg-emerald-700 text-white border-emerald-800' : 'bg-white text-stone-800 border-stone-300'}">🐗 Porcelet (futur Verrat)</button>
              </div>
              <button id="btnStartPigBreeding" type="button" ${canBreedPigPair && state.pigs.length < pigsCap ? '' : 'disabled'} class="btn-farm px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold">💕 Accoupler (Gratuit)</button>
            </div>
          ` : `
            <div class="bg-white border border-emerald-200 rounded-xl p-2.5 space-y-2">
              <div class="flex items-center justify-between font-bold"><span>${pigBreedJob.done ? '🎉 Porcelet prêt :' : '💕 Gestation porcine en cours :'} ${PIG_TYPES[pigBreedJob.targetTypeId].name}</span><span><span id="pigBreedPctVal">${Math.floor(pigBreedJob.progress)}</span>%</span></div>
              <div class="w-full h-2 bg-stone-200 rounded-full overflow-hidden"><div id="pigBreedBarVal" class="h-full ${pigBreedJob.done ? 'bg-emerald-600' : 'bg-pink-500'}" style="width:${Math.min(100, pigBreedJob.progress)}%"></div></div>
              ${pigBreedJob.done ? `<div class="flex justify-end"><button id="btnCollectBornPig" type="button" class="btn-farm px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold">🐷 Accueillir le porcelet</button></div>` : ''}
            </div>
          `}
        </div>
        <div class="space-y-1.5">
          <div class="text-[11px] font-bold text-[#6c5a49] uppercase">Achat direct (porcelets & adultes)</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${Object.values(PIG_TYPES).map((pt) => `<button type="button" data-buy-pig="${pt.id}" ${state.pigs.length < pigsCap ? '' : 'disabled'} class="btn-farm px-3 py-2 rounded-xl text-xs font-bold ${pt.growTime > 0 ? 'bg-fuchsia-700' : 'bg-pink-700'} text-white text-left flex justify-between"><span>${pt.emoji} ${pt.name}</span><span>${euro(pt.cost)}</span></button>`).join('')}</div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${state.pigs.length === 0
            ? '<p class="col-span-full text-xs text-[#6c5a49] italic">Aucun cochon dans la porcherie.</p>'
            : state.pigs.map((p, i) => {
                const def = PIG_TYPES[p.typeId];
                const isYoung = def.growTime > 0 && (p.growth || 0) < 100;
                const hasAnyBoost = p.fedWithRoots || p.fedWithBarley || p.fedWithMeal;
                return `
                  <button type="button" data-pig-to-workshop="${i}" ${isYoung ? 'disabled' : ''} class="border border-[#e2d2b5] ${isYoung ? 'opacity-90 cursor-not-allowed' : 'hover:border-pink-600 hover:bg-pink-50/50 cursor-pointer'} rounded-xl p-2 text-xs bg-white text-left transition-colors">
                    <div class="flex justify-between font-bold gap-1"><span>${def.emoji} ${def.name}</span><span data-pig-pct="${i}">${getPigCardSummary(p)}</span></div>
                    <div class="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden mt-1.5"><div data-pig-bar="${i}" class="h-full ${isYoung ? 'bg-fuchsia-500' : (hasAnyBoost ? 'bg-emerald-500' : 'bg-pink-600')}" style="width:${getPigBarPercent(p)}%"></div></div>
                    <div class="text-[10px] font-semibold mt-1 ${isYoung ? 'text-fuchsia-800' : 'text-pink-800'}">${isYoung ? `🌱 Grandit vers ${PIG_TYPES[def.growsInto].name} (${def.growTime}s)` : '🔪 Cliquer → Atelier Porcin'}</div>
                  </button>
                `;
              }).join('')}
        </div>
      `;
      pigstyBox.querySelector('[data-upgrade-building="pigs"]')?.addEventListener('click', () => startBuildingUpgrade('pigs'));
      document.getElementById('chkAutoSwill')?.addEventListener('change', (e) => { state.autoSwill = e.target.checked; saveState(); });
      document.getElementById('chkPigUseBarley')?.addEventListener('change', (e) => { state.useBarleyForPigs = e.target.checked; renderStructure(); saveState(); });
      document.getElementById('btnCraftRootMix')?.addEventListener('click', craftPigRootMix);
      document.getElementById('btnBuySwill')?.addEventListener('click', buySwill);
      document.getElementById('btnBuyPigBarley')?.addEventListener('click', buyBarleyBatch);
      pigstyBox.querySelectorAll('[data-pig-diet]').forEach((b) => b.addEventListener('click', () => { state.pigDietMode = b.dataset.pigDiet; renderStructure(); saveState(); }));
      pigstyBox.querySelectorAll('[data-pig-breed-target]').forEach((b) => b.addEventListener('click', () => { state.pigBreedTarget = b.dataset.pigBreedTarget; renderStructure(); saveState(); }));
      document.getElementById('btnStartPigBreeding')?.addEventListener('click', startPigBreeding);
      document.getElementById('btnCollectBornPig')?.addEventListener('click', collectBornPig);
      pigstyBox.querySelectorAll('[data-buy-pig]').forEach((b) => b.addEventListener('click', () => buyPig(b.dataset.buyPig)));
      pigstyBox.querySelectorAll('[data-pig-to-workshop]').forEach((b) => { if (!b.disabled) b.addEventListener('click', () => sendPigToWorkshop(Number(b.dataset.pigToWorkshop))); });
    }

    // Atelier Porcin
    const pwsBox = document.getElementById('pigWorkshopBox');
    if (pwsBox) {
      pwsBox.innerHTML = state.pigWorkshop.length === 0
        ? '<p class="text-xs text-[#6c5a49] italic">Aucun cochon dans l’Atelier Porcin. Clique sur un cochon adulte de la porcherie pour l’amener ici.</p>'
        : state.pigWorkshop.map((job, i) => {
            const def = PIG_TYPES[job.pigTypeId] || PIG_TYPES.truie;
            const mode = PIG_WORKSHOP_MODES[job.modeId] || PIG_WORKSHOP_MODES.cotelettes_porc;
            const totalPortions = getPigJobPortions(job);
            const isWaiting = !job.done && Boolean(job.waitingSelection);
            return `
              <div class="border border-[#e2d2b5] rounded-2xl p-3 bg-white space-y-2.5 text-xs">
                <div data-pws-title="${i}" class="font-bold text-[#2c2118]">${def.emoji} ${def.name} → ${mode.emoji} ${mode.label} ${isWaiting ? '<span class="ml-1.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px]">En attente de lancement</span>' : ''}</div>
                ${!job.done ? `<div class="flex flex-wrap gap-1.5">${Object.values(PIG_WORKSHOP_MODES).map((m) => `<button type="button" data-pws-mode-btn="${i}:${m.id}" class="${job.modeId === m.id ? 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-pink-700 text-white border-pink-800 cursor-pointer' : 'px-2.5 py-1.5 rounded-xl text-[11px] font-bold border bg-pink-50/70 hover:bg-pink-100 text-[#2c2118] border-[#e2d2b5] cursor-pointer'}">${m.emoji} ${m.label} (${euro(m.pricePer500g)}/500g)</button>`).join('')}</div>` : ''}
                <div class="flex items-center justify-between text-[11px] text-[#6c5a49]"><span data-pws-info="${i}">Rendement : <strong>${formatWeight500g(totalPortions)}</strong> (${euro(mode.pricePer500g)} / 500 g • ${mode.time} s)</span><span class="font-bold text-[#2c2118]"><span data-pws-pct="${i}">${Math.floor(job.progress)}</span>%</span></div>
                <div class="w-full h-2 bg-stone-200 rounded-full overflow-hidden"><div data-pws-bar="${i}" class="h-full ${job.done ? 'bg-emerald-600' : (isWaiting ? 'bg-amber-400' : 'bg-pink-600')}" style="width:${Math.min(100, job.progress)}%"></div></div>
                <div class="pt-1 flex flex-wrap justify-end gap-2">
                  ${isWaiting ? `<button type="button" data-pws-cancel="${i}" class="btn-farm px-2.5 py-1.5 rounded-xl bg-stone-100 border border-stone-300 text-stone-800 font-bold">↩️ Retour porcherie</button><button type="button" data-pws-start="${i}" class="btn-farm px-3 py-1.5 rounded-xl bg-pink-700 text-white font-bold">▶ Lancer (${mode.label})</button>` : ''}
                  ${job.done ? `<button type="button" data-pws-collect="${i}" class="btn-farm px-3 py-1.5 rounded-xl bg-emerald-700 text-white font-bold">🛒 Envoyer au marché (${formatWeight500g(totalPortions)})</button>` : ''}
                </div>
              </div>
            `;
          }).join('');
      pwsBox.querySelectorAll('[data-pws-mode-btn]').forEach((btn) => btn.addEventListener('click', () => { const [idxStr, modeId] = btn.dataset.pwsModeBtn.split(':'); selectPigWorkshopModeButton(Number(idxStr), modeId); }));
      pwsBox.querySelectorAll('[data-pws-start]').forEach((btn) => btn.addEventListener('click', () => startPigWorkshopJob(Number(btn.dataset.pwsStart))));
      pwsBox.querySelectorAll('[data-pws-cancel]').forEach((btn) => btn.addEventListener('click', () => cancelPigWorkshopJob(Number(btn.dataset.pwsCancel))));
      pwsBox.querySelectorAll('[data-pws-collect]').forEach((btn) => btn.addEventListener('click', () => collectPigWorkshopJob(Number(btn.dataset.pwsCollect))));
    }

    // Boutique
    const shopBox = document.getElementById('shopBox');
    if (shopBox) {
      shopBox.innerHTML = Object.values(CROPS).map((c) => `
        <div class="border border-[#e2d2b5] rounded-2xl p-3 bg-amber-50/40 flex items-center justify-between gap-2 text-xs">
          <div><div class="font-bold">${c.emoji} ${c.name}</div><div class="text-[#6c5a49]">Graine ${euro(c.cost)} • Vente ${euro(c.sell)} • ${c.time}s</div></div>
          <div class="flex gap-1.5"><button type="button" data-buy-seed="${c.id}" data-qty="1" class="btn-farm px-2.5 py-1.5 rounded-xl bg-emerald-700 text-white font-bold">+1</button><button type="button" data-buy-seed="${c.id}" data-qty="5" class="btn-farm px-2.5 py-1.5 rounded-xl bg-amber-700 text-white font-bold">+5</button></div>
        </div>
      `).join('');
      shopBox.querySelectorAll('[data-buy-seed]').forEach((b) => b.addEventListener('click', () => buySeed(b.dataset.buySeed, Number(b.dataset.qty))));
    }

    // Silo Maïs
    const siloBox = document.getElementById('cornSiloBox');
    if (siloBox) {
      const rawCornL = Math.floor(state.cornSiloLiters || 0);
      const readySilageL = Math.floor(state.silageReadyLiters || 0);
      const fermentJob = state.ensilageJob;
      const fermentingL = fermentJob ? (fermentJob.liters || ENSILAGE_BATCH_L) : 0;
      const totalUsedL = Math.min(CORN_SILO_CAPACITY_L, rawCornL + readySilageL + fermentingL);
      const fillPct = Math.min(100, (totalUsedL / CORN_SILO_CAPACITY_L) * 100);
      const canStartFerment = !fermentJob && rawCornL >= ENSILAGE_BATCH_L;
      const canCollectFerment = Boolean(fermentJob && fermentJob.done);

      siloBox.innerHTML = `
        <div class="space-y-1.5 text-xs">
          <div class="flex justify-between font-bold"><span>Capacité Silo Maïs</span><span>${totalUsedL} / ${CORN_SILO_CAPACITY_L} L (${fillPct.toFixed(1)}%)</span></div>
          <div class="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden flex">
            <div class="h-full bg-amber-500" style="width:${Math.min(100, (rawCornL / CORN_SILO_CAPACITY_L) * 100)}%"></div>
            <div class="h-full bg-emerald-600" style="width:${Math.min(100, (readySilageL / CORN_SILO_CAPACITY_L) * 100)}%"></div>
          </div>
          <div class="flex flex-wrap justify-between gap-2 text-[11px] text-[#6c5a49]">
            <span>🌽 Maïs brut : <strong id="cornSiloRawVal" class="text-amber-900">${rawCornL} L</strong></span>
            <span>🌿🌽 Ensilage prêt : <strong id="cornSiloSilageVal" class="text-emerald-900">${readySilageL} L</strong></span>
          </div>
        </div>
        <div class="border border-emerald-200 bg-emerald-50/50 rounded-xl p-2.5 space-y-2 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-bold text-emerald-950">🧪 Ensilage (${ENSILAGE_BATCH_L} L → ${ENSILAGE_FERMENT_SECONDS}s • +25% bovins)</span>
            ${!fermentJob ? `<button id="btnStartEnsilage" type="button" ${canStartFerment ? '' : 'disabled'} class="btn-farm px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-bold text-[11px]">🌿 Lancer (${ENSILAGE_BATCH_L} L)</button>` : ''}
          </div>
          ${fermentJob ? `
            <div class="space-y-1.5">
              <div class="flex justify-between text-[11px] font-bold"><span>${fermentJob.done ? '✅ Ensilage prêt !' : '⏳ Fermentation...'} (${fermentingL} L)</span><span><span id="ensilagePctVal">${Math.floor(fermentJob.progress)}</span>%</span></div>
              <div class="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden"><div id="ensilageBarVal" class="h-full ${fermentJob.done ? 'bg-emerald-600' : 'bg-lime-500'}" style="width:${Math.min(100, fermentJob.progress)}%"></div></div>
              ${canCollectFerment ? `<div class="flex justify-end"><button id="btnCollectEnsilage" type="button" class="btn-farm px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-bold text-[11px]">📦 Stocker (+${fermentingL} L)</button></div>` : ''}
            </div>
          ` : ''}
        </div>
      `;
      document.getElementById('btnStartEnsilage')?.addEventListener('click', startEnsilageFermentation);
      document.getElementById('btnCollectEnsilage')?.addEventListener('click', collectFermentedEnsilage);
    }

    // Grange
    const barnBox = document.getElementById('barnBox');
    if (barnBox) {
      const entries = Object.entries(state.barn).filter(([, q]) => q > 0);
      barnBox.innerHTML = entries.length === 0
        ? '<p class="text-xs text-[#6c5a49] italic">La grange est vide.</p>'
        : entries.map(([id, qty]) => {
            const info = getItemInfo(id);
            const qtyText = info.is500g ? formatWeight500g(qty) : `x${qty}`;
            return `<div class="flex items-center justify-between gap-2 border border-[#efe4ce] rounded-xl px-2.5 py-2 bg-amber-50/30 text-xs"><div><span class="font-bold">${info.emoji} ${info.name}</span> <span class="text-[#6c5a49]">(${qtyText})</span></div><div class="flex gap-1"><button type="button" data-to-mkt="${id}" data-q="1" class="px-2 py-1 rounded-lg bg-amber-700 text-white font-bold">→ Marché</button><button type="button" data-to-mkt="${id}" data-q="9999" class="px-2 py-1 rounded-lg bg-stone-700 text-white font-bold">Tout</button></div></div>`;
          }).join('');
      barnBox.querySelectorAll('[data-to-mkt]').forEach((b) => b.addEventListener('click', () => moveToMarket(b.dataset.toMkt, Number(b.dataset.q))));
    }

    // Marché
    const mktBox = document.getElementById('marketBox');
    if (mktBox) {
      const entries = Object.entries(state.market).filter(([, q]) => q > 0);
      mktBox.innerHTML = entries.length === 0
        ? '<p class="text-xs text-[#6c5a49] italic">Aucun article sur l’étal.</p>'
        : entries.map(([id, qty]) => {
            const info = getItemInfo(id);
            const qtyText = info.is500g ? formatWeight500g(qty) : `x${qty}`;
            return `<div class="flex items-center justify-between gap-2 border border-[#efe4ce] rounded-xl px-2.5 py-2 bg-emerald-50/40 text-xs"><div><div class="font-bold">${info.emoji} ${info.name} (${qtyText})</div><div class="text-[#6c5a49]">Total : ${euro(qty * info.sell)}</div></div><button type="button" data-sell-mkt="${id}" class="btn-farm px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white font-bold">Vendre</button></div>`;
          }).join('');
      mktBox.querySelectorAll('[data-sell-mkt]').forEach((b) => b.addEventListener('click', () => sellMarketItem(b.dataset.sellMkt)));
    }

    updateToggleBadges();
  }

  function stepSimulation(dt) {
    const effDt = dt * state.speed;
    state.dayElapsed += effDt;
    if (state.dayElapsed >= DAY_SECONDS) {
      state.dayElapsed %= DAY_SECONDS;
      state.day += 1;
      resetDailyLedgerForNewDay();
      renderStructure();
    }

    // Chantiers d'agrandissement de bâtiments
    Object.keys(BUILDING_TIERS).forEach((bKey) => {
      const upg = state.buildingUpgrades[bKey];
      if (!upg) return;
      upg.progress += (effDt / upg.buildTime) * 100;
      if (upg.progress >= 100) {
        upg.progress = 100;
        const tiers = BUILDING_TIERS[bKey];
        const meta = BUILDING_META[bKey];
        const validTier = tiers.find((t) => t.tier === upg.targetTier);
        if (validTier) {
          state.buildingTiers[bKey] = validTier.tier;
        }
        state.buildingUpgrades[bKey] = null;
        notify(`🎉 Chantier terminé ! ${meta.name} passe au Palier ${upg.targetTier} (${upg.targetCapacity} places) !`, 'success');
        renderStructure();
        saveState();
      } else {
        const pctEl = document.querySelector(`[data-bldg-upg-pct="${bKey}"]`);
        const barEl = document.querySelector(`[data-bldg-upg-bar="${bKey}"]`);
        if (pctEl) pctEl.textContent = String(Math.floor(upg.progress));
        if (barEl) barEl.style.width = `${Math.min(100, upg.progress)}%`;
      }
    });

    // Parcelles classiques
    state.plots.forEach((p, i) => {
      if (!p.unlocked || !p.cropId || p.progress >= 100) return;
      const crop = CROPS[p.cropId];
      const mult = p.watered ? 1.25 : 1.0;
      p.progress = Math.min(100, p.progress + ((effDt * mult) / crop.time) * 100);
      const pctEl = document.querySelector(`[data-plot-pct="${i}"]`);
      const barEl = document.querySelector(`[data-plot-bar="${i}"]`);
      if (pctEl) pctEl.textContent = `${Math.floor(p.progress)}%`;
      if (barEl) barEl.style.width = `${Math.min(100, p.progress)}%`;
      if (p.progress >= 100) renderStructure();
    });

    // Parcelles foin (repousse automatique)
    let hayChanged = false;
    state.hayPlots.forEach((hp, i) => {
      if (hp.progress < 100) {
        hp.progress = Math.min(100, hp.progress + (effDt / HAY_REGROW_SECONDS) * 100);
        if (hp.progress >= 100) hayChanged = true;
      }
      const pctEl = document.querySelector(`[data-hay-plot-pct="${i}"]`);
      const barEl = document.querySelector(`[data-hay-plot-bar="${i}"]`);
      if (pctEl) pctEl.textContent = `${Math.floor(hp.progress)}%`;
      if (barEl) barEl.style.width = `${Math.min(100, hp.progress)}%`;
    });
    if (hayChanged) renderStructure();

    // Huilerie
    let oilChanged = false;
    state.oilMillJobs.forEach((job, i) => {
      if (job.done) return;
      const recipe = OIL_RECIPES[job.recipeId] || OIL_RECIPES.colza;
      job.progress = Math.min(100, job.progress + (effDt / recipe.time) * 100);
      if (job.progress >= 100) {
        job.done = true;
        oilChanged = true;
      }
      const pctEl = document.querySelector(`[data-oil-pct="${i}"]`);
      const barEl = document.querySelector(`[data-oil-bar="${i}"]`);
      if (pctEl) pctEl.textContent = String(Math.floor(job.progress));
      if (barEl) barEl.style.width = `${Math.min(100, job.progress)}%`;
    });
    if (oilChanged) renderStructure();

    // Fermentation ensilage
    if (state.ensilageJob && !state.ensilageJob.done) {
      state.ensilageJob.progress = Math.min(100, state.ensilageJob.progress + (effDt / ENSILAGE_FERMENT_SECONDS) * 100);
      if (state.ensilageJob.progress >= 100) {
        state.ensilageJob.done = true;
        renderStructure();
      } else {
        const pctEl = document.getElementById('ensilagePctVal');
        const barEl = document.getElementById('ensilageBarVal');
        if (pctEl) pctEl.textContent = String(Math.floor(state.ensilageJob.progress));
        if (barEl) barEl.style.width = `${Math.min(100, state.ensilageJob.progress)}%`;
      }
    }

    // Accouplement poulailler
    if (state.poultryBreedingJob && !state.poultryBreedingJob.done) {
      state.poultryBreedingJob.progress = Math.min(100, state.poultryBreedingJob.progress + (effDt / POULTRY_BREEDING_SECONDS) * 100);
      if (state.poultryBreedingJob.progress >= 100) {
        state.poultryBreedingJob.done = true;
        renderStructure();
      } else {
        const pctEl = document.getElementById('coopBreedPctVal');
        const barEl = document.getElementById('coopBreedBarVal');
        if (pctEl) pctEl.textContent = String(Math.floor(state.poultryBreedingJob.progress));
        if (barEl) barEl.style.width = `${Math.min(100, state.poultryBreedingJob.progress)}%`;
      }
    }

    // Accouplement canards
    if (state.duckBreedingJob && !state.duckBreedingJob.done) {
      state.duckBreedingJob.progress = Math.min(100, state.duckBreedingJob.progress + (effDt / POULTRY_BREEDING_SECONDS) * 100);
      if (state.duckBreedingJob.progress >= 100) {
        state.duckBreedingJob.done = true;
        renderStructure();
      } else {
        const pctEl = document.getElementById('duckBreedPctVal');
        const barEl = document.getElementById('duckBreedBarVal');
        if (pctEl) pctEl.textContent = String(Math.floor(state.duckBreedingJob.progress));
        if (barEl) barEl.style.width = `${Math.min(100, state.duckBreedingJob.progress)}%`;
      }
    }

    // Accouplement oies
    if (state.gooseBreedingJob && !state.gooseBreedingJob.done) {
      state.gooseBreedingJob.progress = Math.min(100, state.gooseBreedingJob.progress + (effDt / POULTRY_BREEDING_SECONDS) * 100);
      if (state.gooseBreedingJob.progress >= 100) {
        state.gooseBreedingJob.done = true;
        renderStructure();
      } else {
        const pctEl = document.getElementById('gooseBreedPctVal');
        const barEl = document.getElementById('gooseBreedBarVal');
        if (pctEl) pctEl.textContent = String(Math.floor(state.gooseBreedingJob.progress));
        if (barEl) barEl.style.width = `${Math.min(100, state.gooseBreedingJob.progress)}%`;
      }
    }

    // Ponte poules
    state.hens.forEach((h, i) => {
      const def = HENS[h.typeId];
      if (!def || def.role === 'rooster') return;
      if (h.progress === 0 && !h.usedBarley && !h.usedMealMix) {
        h.usedBarley = tryConsumeBarley('poultry');
        h.usedMealMix = tryConsumeRapeseedMeal('poultry');
      }
      let mult = def.mult;
      if (h.usedBarley) mult *= BARLEY_POULTRY_SPEED_MULT;
      if (h.usedMealMix) mult *= POULTRY_MEAL_SPEED_MULT;
      if (state.autoFeed && state.feedStock > 0) {
        state.feedStock = Math.max(0, state.feedStock - effDt * 0.05);
        mult *= 1.2;
      }
      h.progress += ((effDt * mult) / def.layTime) * 100;
      while (h.progress >= 100) {
        h.progress -= 100;
        h.readyEggs = (h.readyEggs || 0) + 1;
        h.usedBarley = tryConsumeBarley('poultry');
        h.usedMealMix = tryConsumeRapeseedMeal('poultry');
      }
      const pctEl = document.querySelector(`[data-hen-pct="${i}"]`);
      const barEl = document.querySelector(`[data-hen-bar="${i}"]`);
      const boostSuffix = formatBirdBoostSuffix(h, false);
      if (pctEl) pctEl.textContent = (h.readyEggs || 0) > 0 ? `🥚 x${h.readyEggs} (${Math.floor(h.progress)}%)${boostSuffix}` : `${Math.floor(h.progress)}%${boostSuffix}`;
      if (barEl) barEl.style.width = `${Math.min(100, h.progress)}%`;
    });

    // Ponte canes
    state.ducks.forEach((d, i) => {
      const def = HENS[d.typeId];
      if (!def || def.role === 'rooster') return;
      if (d.progress === 0 && !d.usedBarley && !d.usedMealMix) {
        d.usedBarley = tryConsumeBarley('poultry');
        d.usedMealMix = tryConsumeRapeseedMeal('poultry');
      }
      let mult = def.mult;
      if (d.usedBarley) mult *= BARLEY_POULTRY_SPEED_MULT;
      if (d.usedMealMix) mult *= POULTRY_MEAL_SPEED_MULT;
      if (state.autoDuckFeed && (state.duckFeedStock || 0) > 0) {
        state.duckFeedStock = Math.max(0, (state.duckFeedStock || 0) - effDt * 0.05);
        mult *= 1.2;
      }
      d.progress += ((effDt * mult) / def.layTime) * 100;
      while (d.progress >= 100) {
        d.progress -= 100;
        d.readyEggs = (d.readyEggs || 0) + 1;
        d.usedBarley = tryConsumeBarley('poultry');
        d.usedMealMix = tryConsumeRapeseedMeal('poultry');
      }
      const pctEl = document.querySelector(`[data-duck-pct="${i}"]`);
      const barEl = document.querySelector(`[data-duck-bar="${i}"]`);
      const boostSuffix = formatBirdBoostSuffix(d, false);
      if (pctEl) pctEl.textContent = (d.readyEggs || 0) > 0 ? `🪺 x${d.readyEggs} (${Math.floor(d.progress)}%)${boostSuffix}` : `${Math.floor(d.progress)}%${boostSuffix}`;
      if (barEl) barEl.style.width = `${Math.min(100, d.progress)}%`;
    });

    // Ponte oies (avec graminés 25 kg)
    state.geese.forEach((g, i) => {
      const def = HENS[g.typeId];
      if (!def || def.role === 'rooster') return;
      if (g.progress === 0 && !g.usedBarley && !g.usedMealMix && !g.usedGrass) {
        g.usedBarley = tryConsumeBarley('poultry');
        g.usedMealMix = tryConsumeRapeseedMeal('poultry');
        if ((state.gooseGrassStockKg || 0) >= 0.25) {
          state.gooseGrassStockKg = Math.max(0, (state.gooseGrassStockKg || 0) - 0.25);
          g.usedGrass = true;
        }
      }
      let mult = def.mult;
      if (g.usedBarley) mult *= BARLEY_POULTRY_SPEED_MULT;
      if (g.usedMealMix) mult *= POULTRY_MEAL_SPEED_MULT;
      if (g.usedGrass) mult *= GOOSE_GRASS_SPEED_MULT;
      if (state.autoGooseFeed && (state.gooseFeedStock || 0) > 0) {
        state.gooseFeedStock = Math.max(0, (state.gooseFeedStock || 0) - effDt * 0.05);
        mult *= 1.2;
      }
      g.progress += ((effDt * mult) / def.layTime) * 100;
      while (g.progress >= 100) {
        g.progress -= 100;
        g.readyEggs = (g.readyEggs || 0) + 1;
        g.usedBarley = tryConsumeBarley('poultry');
        g.usedMealMix = tryConsumeRapeseedMeal('poultry');
        if ((state.gooseGrassStockKg || 0) >= 0.25) {
          state.gooseGrassStockKg = Math.max(0, (state.gooseGrassStockKg || 0) - 0.25);
          g.usedGrass = true;
        } else {
          g.usedGrass = false;
        }
      }
      const pctEl = document.querySelector(`[data-goose-pct="${i}"]`);
      const barEl = document.querySelector(`[data-goose-bar="${i}"]`);
      const boostSuffix = formatBirdBoostSuffix(g, true);
      if (pctEl) pctEl.textContent = (g.readyEggs || 0) > 0 ? `🥚 x${g.readyEggs} (${Math.floor(g.progress)}%)${boostSuffix}` : `${Math.floor(g.progress)}%${boostSuffix}`;
      if (barEl) barEl.style.width = `${Math.min(100, g.progress)}%`;
    });

    // Couveuses
    let incChanged = false;
    state.incubator.forEach((slot, i) => {
      if (slot.hatched) return;
      slot.progress = Math.min(100, slot.progress + (effDt / HATCH_SECONDS) * 100);
      if (slot.progress >= 100) { slot.hatched = true; incChanged = true; }
      const pctEl = document.querySelector(`[data-inc-pct="${i}"]`);
      const barEl = document.querySelector(`[data-inc-bar="${i}"]`);
      if (pctEl) pctEl.textContent = String(Math.floor(slot.progress));
      if (barEl) barEl.style.width = `${Math.min(100, slot.progress)}%`;
    });

    state.duckIncubator.forEach((slot, i) => {
      if (slot.hatched) return;
      slot.progress = Math.min(100, slot.progress + (effDt / HATCH_SECONDS) * 100);
      if (slot.progress >= 100) { slot.hatched = true; incChanged = true; }
      const pctEl = document.querySelector(`[data-dinc-pct="${i}"]`);
      const barEl = document.querySelector(`[data-dinc-bar="${i}"]`);
      if (pctEl) pctEl.textContent = String(Math.floor(slot.progress));
      if (barEl) barEl.style.width = `${Math.min(100, slot.progress)}%`;
    });

    state.gooseIncubator.forEach((slot, i) => {
      if (slot.hatched) return;
      slot.progress = Math.min(100, slot.progress + (effDt / HATCH_SECONDS) * 100);
      if (slot.progress >= 100) { slot.hatched = true; incChanged = true; }
      const pctEl = document.querySelector(`[data-ginc-pct="${i}"]`);
      const barEl = document.querySelector(`[data-ginc-bar="${i}"]`);
      if (pctEl) pctEl.textContent = String(Math.floor(slot.progress));
      if (barEl) barEl.style.width = `${Math.min(100, slot.progress)}%`;
    });

    // Ateliers volailles
    state.workshop.forEach((job, i) => {
      if (job.done || job.waitingSelection) return;
      const mode = CHICKEN_WORKSHOP_MODES[resolveCutForSpecies('chicken', job.modeId)];
      job.progress = Math.min(100, job.progress + (effDt / mode.time) * 100);
      if (job.progress >= 100) { job.done = true; incChanged = true; }
      const pctEl = document.querySelector(`[data-ws-pct="${i}"]`);
      const barEl = document.querySelector(`[data-ws-bar="${i}"]`);
      if (pctEl) pctEl.textContent = String(Math.floor(job.progress));
      if (barEl) barEl.style.width = `${Math.min(100, job.progress)}%`;
    });

    state.duckWorkshop.forEach((job, i) => {
      if (job.done || job.waitingSelection) return;
      const mode = DUCK_WORKSHOP_MODES[resolveCutForSpecies('duck', job.modeId)];
      job.progress = Math.min(100, job.progress + (effDt / mode.time) * 100);
      if (job.progress >= 100) { job.done = true; incChanged = true; }
      const pctEl = document.querySelector(`[data-dws-pct="${i}"]`);
      const barEl = document.querySelector(`[data-dws-bar="${i}"]`);
      if (pctEl) pctEl.textContent = String(Math.floor(job.progress));
      if (barEl) barEl.style.width = `${Math.min(100, job.progress)}%`;
    });

    state.gooseWorkshop.forEach((job, i) => {
      if (job.done || job.waitingSelection) return;
      const mode = GOOSE_WORKSHOP_MODES[resolveCutForSpecies('goose', job.modeId)];
      job.progress = Math.min(100, job.progress + (effDt / mode.time) * 100);
      if (job.progress >= 100) { job.done = true; incChanged = true; }
      const pctEl = document.querySelector(`[data-gws-pct="${i}"]`);
      const barEl = document.querySelector(`[data-gws-bar="${i}"]`);
      if (pctEl) pctEl.textContent = String(Math.floor(job.progress));
      if (barEl) barEl.style.width = `${Math.min(100, job.progress)}%`;
    });

    // Gestation bovine
    if (state.breedingJob && !state.breedingJob.done) {
      state.breedingJob.progress = Math.min(100, state.breedingJob.progress + (effDt / BREEDING_SECONDS) * 100);
      if (state.breedingJob.progress >= 100) { state.breedingJob.done = true; incChanged = true; }
      const pctEl = document.getElementById('breedPctVal');
      const barEl = document.getElementById('breedBarVal');
      if (pctEl) pctEl.textContent = String(Math.floor(state.breedingJob.progress));
      if (barEl) barEl.style.width = `${Math.min(100, state.breedingJob.progress)}%`;
    }

    // Croissance & production bovins
    state.cattle.forEach((c, i) => {
      const def = CATTLE_TYPES[c.typeId];
      if (!def) return;
      const isYoung = def.growTime > 0 && (c.growth || 0) < 100;
      if (isYoung) {
        if ((c.growth || 0) === 0 && !c.rationActive && !c.fedWithBarley && !c.fedWithMeal) engageCattleRation(c);
        let growMult = 1.0;
        if (c.fedWithSilage) growMult *= ENSILAGE_SPEED_MULT;
        if (c.fedWithBarley) growMult *= BARLEY_CATTLE_SPEED_MULT;
        if (c.fedWithMeal) growMult *= RAPESEED_CATTLE_SPEED_MULT;
        if (state.autoHay && state.hayStock > 0) { state.hayStock = Math.max(0, state.hayStock - effDt * 0.04); growMult *= 1.15; }
        c.growth = Math.min(100, (c.growth || 0) + ((effDt * growMult) / def.growTime) * 100);
        if (c.growth >= 100 && def.growsInto) {
          c.typeId = def.growsInto;
          c.growth = 100;
          c.progress = 0;
          c.rationActive = null;
          c.fedWithSilage = false;
          c.fedWithBarley = false;
          c.fedWithMeal = false;
          incChanged = true;
        }
      } else {
        if (c.progress === 0 && !c.rationActive && !c.fedWithBarley && !c.fedWithMeal) engageCattleRation(c);
        let mult = 1.0;
        if (c.fedWithSilage) mult *= ENSILAGE_SPEED_MULT;
        if (c.fedWithBarley) mult *= BARLEY_CATTLE_SPEED_MULT;
        if (c.fedWithMeal) mult *= RAPESEED_CATTLE_SPEED_MULT;
        if (state.autoHay && state.hayStock > 0) { state.hayStock = Math.max(0, state.hayStock - effDt * 0.04); mult *= 1.15; }
        c.progress += ((effDt * mult) / def.cycleTime) * 100;
        while (c.progress >= 100) {
          c.progress -= 100;
          if (def.producesMilk) c.readyMilk = (c.readyMilk || 0) + 1;
          else c.fatteningLevel = (c.fatteningLevel || 0) + 1;
          c.rationActive = null;
          c.fedWithSilage = false;
          c.fedWithBarley = false;
          c.fedWithMeal = false;
          engageCattleRation(c);
        }
      }
      const pctEl = document.querySelector(`[data-cattle-pct="${i}"]`);
      const barEl = document.querySelector(`[data-cattle-bar="${i}"]`);
      if (pctEl) pctEl.textContent = getCattleCardSummary(c);
      if (barEl) barEl.style.width = `${getCattleBarPercent(c)}%`;
    });

    // Laiterie & Atelier Bovin
    state.dairyJobs.forEach((job, i) => {
      if (job.done) return;
      const prod = DAIRY_PRODUCTS[job.productId];
      job.progress = Math.min(100, job.progress + (effDt / prod.time) * 100);
      if (job.progress >= 100) { job.done = true; incChanged = true; }
      const pctEl = document.querySelector(`[data-dairy-pct="${i}"]`);
      const barEl = document.querySelector(`[data-dairy-bar="${i}"]`);
      if (pctEl) pctEl.textContent = String(Math.floor(job.progress));
      if (barEl) barEl.style.width = `${Math.min(100, job.progress)}%`;
    });

    state.cattleWorkshop.forEach((job, i) => {
      if (job.done || job.waitingSelection) return;
      const mode = CATTLE_WORKSHOP_MODES[job.modeId] || CATTLE_WORKSHOP_MODES.steak_hache;
      job.progress = Math.min(100, job.progress + (effDt / mode.time) * 100);
      if (job.progress >= 100) { job.done = true; incChanged = true; }
      const pctEl = document.querySelector(`[data-cws-pct="${i}"]`);
      const barEl = document.querySelector(`[data-cws-bar="${i}"]`);
      if (pctEl) pctEl.textContent = String(Math.floor(job.progress));
      if (barEl) barEl.style.width = `${Math.min(100, job.progress)}%`;
    });

    // Gestation porcine
    if (state.pigBreedingJob && !state.pigBreedingJob.done) {
      state.pigBreedingJob.progress = Math.min(100, state.pigBreedingJob.progress + (effDt / PIG_BREEDING_SECONDS) * 100);
      if (state.pigBreedingJob.progress >= 100) { state.pigBreedingJob.done = true; incChanged = true; }
      const pctEl = document.getElementById('pigBreedPctVal');
      const barEl = document.getElementById('pigBreedBarVal');
      if (pctEl) pctEl.textContent = String(Math.floor(state.pigBreedingJob.progress));
      if (barEl) barEl.style.width = `${Math.min(100, state.pigBreedingJob.progress)}%`;
    }

    // Croissance & engraissement porcs
    state.pigs.forEach((p, i) => {
      const def = PIG_TYPES[p.typeId];
      if (!def) return;
      const isYoung = def.growTime > 0 && (p.growth || 0) < 100;
      if (isYoung) {
        if ((p.growth || 0) === 0 && !p.rationActive && !p.fedWithBarley && !p.fedWithMeal) engagePigRation(p);
        let growMult = 1.0;
        if (p.fedWithRoots) growMult *= ROOT_MIX_SPEED_MULT;
        if (p.fedWithBarley) growMult *= BARLEY_PIG_SPEED_MULT;
        if (p.fedWithMeal) growMult *= PIG_MEAL_SPEED_MULT;
        if (state.autoSwill && state.swillStock > 0) { state.swillStock = Math.max(0, state.swillStock - effDt * 0.04); growMult *= 1.15; }
        p.growth = Math.min(100, (p.growth || 0) + ((effDt * growMult) / def.growTime) * 100);
        if (p.growth >= 100 && def.growsInto) {
          p.typeId = def.growsInto;
          p.growth = 100;
          p.progress = 0;
          p.rationActive = null;
          p.fedWithRoots = false;
          p.fedWithBarley = false;
          p.fedWithMeal = false;
          incChanged = true;
        }
      } else {
        if (p.progress === 0 && !p.rationActive && !p.fedWithBarley && !p.fedWithMeal) engagePigRation(p);
        let mult = 1.0;
        if (p.fedWithRoots) mult *= ROOT_MIX_SPEED_MULT;
        if (p.fedWithBarley) mult *= BARLEY_PIG_SPEED_MULT;
        if (p.fedWithMeal) mult *= PIG_MEAL_SPEED_MULT;
        if (state.autoSwill && state.swillStock > 0) { state.swillStock = Math.max(0, state.swillStock - effDt * 0.04); mult *= 1.15; }
        p.progress += ((effDt * mult) / def.cycleTime) * 100;
        while (p.progress >= 100) {
          p.progress -= 100;
          p.fatteningLevel = (p.fatteningLevel || 0) + 1;
          p.rationActive = null;
          p.fedWithRoots = false;
          p.fedWithBarley = false;
          p.fedWithMeal = false;
          engagePigRation(p);
        }
      }
      const pctEl = document.querySelector(`[data-pig-pct="${i}"]`);
      const barEl = document.querySelector(`[data-pig-bar="${i}"]`);
      if (pctEl) pctEl.textContent = getPigCardSummary(p);
      if (barEl) barEl.style.width = `${getPigBarPercent(p)}%`;
    });

    // Atelier Porcin
    state.pigWorkshop.forEach((job, i) => {
      if (job.done || job.waitingSelection) return;
      const mode = PIG_WORKSHOP_MODES[job.modeId] || PIG_WORKSHOP_MODES.cotelettes_porc;
      job.progress = Math.min(100, job.progress + (effDt / mode.time) * 100);
      if (job.progress >= 100) { job.done = true; incChanged = true; }
      const pctEl = document.querySelector(`[data-pws-pct="${i}"]`);
      const barEl = document.querySelector(`[data-pws-bar="${i}"]`);
      if (pctEl) pctEl.textContent = String(Math.floor(job.progress));
      if (barEl) barEl.style.width = `${Math.min(100, job.progress)}%`;
    });

    if (incChanged) renderStructure();

    const feedVal = document.getElementById('feedStockVal');
    if (feedVal) feedVal.textContent = String(Math.floor(state.feedStock));
    const duckFeedVal = document.getElementById('duckFeedStockVal');
    if (duckFeedVal) duckFeedVal.textContent = String(Math.floor(state.duckFeedStock || 0));
    const gooseFeedVal = document.getElementById('gooseFeedStockVal');
    if (gooseFeedVal) gooseFeedVal.textContent = String(Math.floor(state.gooseFeedStock || 0));
    const gooseGrassVal = document.getElementById('gooseGrassStockVal');
    if (gooseGrassVal) gooseGrassVal.textContent = `${(Math.round((state.gooseGrassStockKg || 0) * 10) / 10).toString().replace('.', ',')} kg`;
    const gooseGrassBagsVal = document.getElementById('gooseGrassBagsVal');
    if (gooseGrassBagsVal) gooseGrassBagsVal.textContent = String(Number(state.gooseGrassBagsBought || 0));
    const hayVal = document.getElementById('hayStockVal');
    if (hayVal) hayVal.textContent = String(Math.floor(state.hayStock));
    const hayInlineStock = document.getElementById('hayPlotsStockInline');
    if (hayInlineStock) hayInlineStock.textContent = String(Math.floor(state.hayStock));
    const swillVal = document.getElementById('swillStockVal');
    if (swillVal) swillVal.textContent = String(Math.floor(state.swillStock));
    const rootMixVal = document.getElementById('rootMixStockVal');
    if (rootMixVal) rootMixVal.textContent = String(Math.floor(state.rootMixStock || 0));
    const cornRawEl = document.getElementById('cornSiloRawVal');
    if (cornRawEl) cornRawEl.textContent = `${Math.floor(state.cornSiloLiters || 0)} L`;
    const cornSilageEl = document.getElementById('cornSiloSilageVal');
    if (cornSilageEl) cornSilageEl.textContent = `${Math.floor(state.silageReadyLiters || 0)} L`;
    const silageStockEl = document.getElementById('silageStockVal');
    if (silageStockEl) silageStockEl.textContent = `${Math.floor(state.silageReadyLiters || 0)} L`;
    const mealVal = document.getElementById('rapeseedMealVal');
    if (mealVal) mealVal.textContent = String(state.rapeseedMealStock || 0);
    const cattleMealVal = document.getElementById('cattleMealStockVal');
    if (cattleMealVal) cattleMealVal.textContent = String(state.rapeseedMealStock || 0);
    const coopMealVal = document.getElementById('coopMealStockVal');
    if (coopMealVal) coopMealVal.textContent = String(state.rapeseedMealStock || 0);
    const duckMealVal = document.getElementById('duckMealStockVal');
    if (duckMealVal) duckMealVal.textContent = String(state.rapeseedMealStock || 0);
    const gooseMealVal = document.getElementById('gooseMealStockVal');
    if (gooseMealVal) gooseMealVal.textContent = String(state.rapeseedMealStock || 0);
    const pigMealVal = document.getElementById('pigMealStockVal');
    if (pigMealVal) pigMealVal.textContent = String(state.rapeseedMealStock || 0);

    const barleyVal = String(state.barleyStock || 0);
    const oilBarleyEl = document.getElementById('oilMillBarleyVal');
    if (oilBarleyEl) oilBarleyEl.textContent = barleyVal;
    const coopBarleyEl = document.getElementById('coopBarleyStockVal');
    if (coopBarleyEl) coopBarleyEl.textContent = barleyVal;
    const duckBarleyEl = document.getElementById('duckBarleyStockVal');
    if (duckBarleyEl) duckBarleyEl.textContent = barleyVal;
    const gooseBarleyEl = document.getElementById('gooseBarleyStockVal');
    if (gooseBarleyEl) gooseBarleyEl.textContent = barleyVal;
    const cattleBarleyEl = document.getElementById('cattleBarleyStockVal');
    if (cattleBarleyEl) cattleBarleyEl.textContent = barleyVal;
    const pigBarleyEl = document.getElementById('pigBarleyStockVal');
    if (pigBarleyEl) pigBarleyEl.textContent = barleyVal;

    updateClockDisplay();
    updateToggleBadges();
  }

  function bindGlobalControls() {
    document.getElementById('btnTogglePlots')?.addEventListener('click', () => { state.showPlots = !state.showPlots; updateSectionVisibilityUI(); saveState(); });
    document.getElementById('btnToggleHayPlots')?.addEventListener('click', () => { state.showHayPlots = !state.showHayPlots; updateSectionVisibilityUI(); saveState(); });
    document.getElementById('btnToggleOilMillPole')?.addEventListener('click', () => { state.showOilMillPole = !state.showOilMillPole; updateSectionVisibilityUI(); saveState(); });
    document.getElementById('btnTogglePoultryPole')?.addEventListener('click', () => { state.showPoultryPole = !state.showPoultryPole; updateSectionVisibilityUI(); saveState(); });
    document.getElementById('btnToggleDucksPole')?.addEventListener('click', () => { state.showDucksPole = !state.showDucksPole; updateSectionVisibilityUI(); saveState(); });
    document.getElementById('btnToggleGeesePole')?.addEventListener('click', () => { state.showGeesePole = !state.showGeesePole; updateSectionVisibilityUI(); saveState(); });
    document.getElementById('btnToggleCattlePole')?.addEventListener('click', () => { state.showCattlePole = !state.showCattlePole; updateSectionVisibilityUI(); saveState(); });
    document.getElementById('btnTogglePigPole')?.addEventListener('click', () => { state.showPigPole = !state.showPigPole; updateSectionVisibilityUI(); saveState(); });
    document.getElementById('btnToggleShop')?.addEventListener('click', () => { state.showShop = !state.showShop; updateSectionVisibilityUI(); saveState(); });

    document.querySelectorAll('[data-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.speed = Number(btn.dataset.speed) || 1;
        document.querySelectorAll('[data-speed]').forEach((b) => {
          b.className = b === btn
            ? 'px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-700 text-white'
            : 'px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 text-amber-950';
        });
        saveState();
      });
    });

    document.getElementById('btnSellAll')?.addEventListener('click', sellAllMarket);

    document.getElementById('btnReset')?.addEventListener('click', () => {
      if (!confirm('Réinitialiser toute la partie ?')) return;
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      localStorage.removeItem(LEGACY_V32_KEY);
      state = createInitialState();
      renderStructure();
      saveState();
    });
  }

  let lastTs = performance.now();
  function loop(now) {
    const dt = Math.min(1, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;
    stepSimulation(dt);
    requestAnimationFrame(loop);
  }

  bindGlobalControls();
  renderStructure();
  updateClockDisplay();
  setInterval(updateClockDisplay, 1000);
  setInterval(saveState, 5000);
  requestAnimationFrame(loop);
})();