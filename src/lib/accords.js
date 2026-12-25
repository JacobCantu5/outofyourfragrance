// How the 18 sun notes relate to everything else a fragrance can list.
// accords: community accord names that mean "this note's character is a main part of the scent".
// close:   other notes that smell alike. They give a small pull, never a match.
export const RELATED = {
  Bergamot: { accords: ["citrus"], close: ["Citrus", "Lemon", "Neroli", "Mandarin", "Grapefruit", "Orange", "Bitter Orange", "Lime", "Tangerine", "Yuzu", "Lemon Verbena", "Petitgrain"] },
  Vanilla: { accords: ["vanilla", "gourmand", "caramel"], close: ["Tonka Bean", "Benzoin", "Caramel", "Praline", "Coumarin", "Cotton Candy", "Whipped Cream", "Brown Sugar", "Heliotrope", "Tolu Balsam"] },
  Oud: { accords: ["oud"], close: ["Guaiac Wood", "Nagarmotha", "Papyrus", "Incense", "Olibanum", "Leather"] },
  Rose: { accords: ["rose", "floral"], close: ["Geranium", "Peony", "Pelargonium", "Freesia", "Litchi", "Magnolia"] },
  Amber: { accords: ["amber", "balsamic"], close: ["Labdanum", "Ambergris", "Ambroxan", "Amberwood", "Benzoin", "Opoponax", "Styrax", "Ambermax", "Cetalox"] },
  Vetiver: { accords: ["earthy"], close: ["Oakmoss", "Nagarmotha", "Papyrus", "Cypress", "Patchouli"] },
  Sandalwood: { accords: ["woody", "lactonic"], close: ["Cashmere Wood", "Cashmeran", "Rosewood", "Guaiac Wood", "Woody Notes", "Cedar"] },
  Jasmine: { accords: ["white floral"], close: ["Orange Blossom", "Tuberose", "Ylang-Ylang", "Gardenia", "Hedione", "Lily of the Valley", "Frangipani", "Honeysuckle", "Jasmine Tea"] },
  Musk: { accords: ["musky", "soapy"], close: ["Ambrette", "Helvetolide", "Ambrettolide", "Cashmeran", "Ambroxan", "Iso E Super"] },
  Cedar: { accords: ["woody"], close: ["Cypress", "Juniper", "Iso E Super", "Woody Notes", "Guaiac Wood", "Pine Needle", "Sandalwood"] },
  Tobacco: { accords: ["tobacco"], close: ["Honey", "Coumarin", "Rum", "Dried Fruits", "Tonka Bean"] },
  Lavender: { accords: ["lavender", "aromatic", "fresh spicy"], close: ["Clary Sage", "Sage", "Rosemary", "Thyme", "Artemisia", "Mint", "Basil"] },
  Patchouli: { accords: ["patchouli", "earthy", "mossy"], close: ["Oakmoss", "Vetiver", "Dark Chocolate", "Cacao"] },
  "Tonka Bean": { accords: ["vanilla", "almond", "nutty"], close: ["Vanilla", "Coumarin", "Almond", "Benzoin", "Praline", "Caramel"] },
  Saffron: { accords: ["warm spicy", "metallic"], close: ["Cumin", "Cardamom", "Cinnamon", "Nutmeg", "Leather"] },
  Iris: { accords: ["iris", "powdery", "violet"], close: ["Violet", "Violet Leaf", "Powdery Notes", "Carrot Seeds", "Heliotrope", "Mimosa"] },
  Leather: { accords: ["leather", "animalic", "smoky"], close: ["Suede", "Birch", "Labdanum", "Styrax", "Saffron", "Civet"] },
  Neroli: { accords: ["citrus", "white floral"], close: ["Orange Blossom", "Bergamot", "Orange Leaf", "Petitgrain", "Bitter Orange", "Orange"] },
};
