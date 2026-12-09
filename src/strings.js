export const strings = {
  common: {
    backToList: "Takaisin resepteihin",
  },
  list: {
    title: "Reseptit",
    empty: "Ei reseptejä",
    newRecipe: "Lisää resepti",
  },
  detail: {
    ingredients: "Ainekset",
    modifiedIngredients: "Muunnelmat",
    notFound: "Reseptiä ei löytynyt",
    openSource: "Avaa lähde",
    createdAt: "Resepti lisätty:",
    edit: "Muokkaa",
    delete: "Poista resepti",
    confirmDelete: (title) =>
      `Poistetaanko resepti "${title}"? Tätä ei voi perua.`,
  },
  meals: {
    mealsQuantity: "Annoksia:",
    lastCookedAt: "Tehty viimeksi:",
  },
  form: {
    newTitle: "Uusi resepti",
    title: "Nimi",
    save: "Tallenna",
    mealsQty: "Annosten määrä",
    sourceName: "Lähde",
    sourceURL: "Lähteen osoite",
    tags: "Tagit",
    ingredients: "Ainekset",
    modifiedIngredients: "Muunnelmat",
    addIngredient: "Lisää ainesosa",
    addModifiedIngredient: "Lisää muunnelma",
    noUnit: "–",
    remove: "Poista",
    ingredientRow: {
      quantity: (n) => `Ainesosa ${n}, määrä`,
      unit: (n) => `Ainesosa ${n}, yksikkö`,
      name: (n) => `Ainesosa ${n}, nimi`,
      remove: (n) => `Poista ainesosa ${n}`,
    },
    modifiedRow: {
      quantity: (n) => `Muunnelma ${n}, määrä`,
      unit: (n) => `Muunnelma ${n}, yksikkö`,
      name: (n) => `Muunnelma ${n}, nimi`,
      note: (n) => `Muunnelma ${n}, huomautus`,
      remove: (n) => `Poista muunnelma ${n}`,
    },
    hints: {
      tags: "Erota pilkulla, esim. pasta, uuni",
    },
    editTitle: "Muokkaa reseptiä",
    cancel: "Peruuta",
  },
  errors: {
    required: "Tämä kenttä on pakollinen",
    invalid: "Tarkista arvo",
    fields: {
      mealsQty: { invalid: "Anna kokonaisluku, vähintään 1" },
      sourceURL: { invalid: "Anna koko osoite, esim. https://esimerkki.fi" },
      name: { required: "Anna aineen nimi" },
      quantity: { invalid: "Anna määrä numerona, esim. 0,5" },
    },
  },
};
